'use server';

import { supabaseAdmin, supabaseAdmin as supabase } from '@/lib/supabase';
import { requireAuth } from '@/modules/auth/auth.service';
import { revalidatePath } from 'next/cache';

export interface Cremation {
  id: string;
  branch_id: string;
  company_id: string;
  cremation_number: string;
  deceased_first_name: string | null;
  deceased_last_name: string | null;
  deceased_street?: string | null;
  deceased_postal_code?: string | null;
  deceased_city?: string | null;
  deceased_date_of_death?: string | null;
  deceased_date_of_birth?: string | null;
  deceased_place_of_birth?: string | null;
  death_certificate_number?: string | null;
  registry_office?: string | null;
  commissioning_first_name?: string | null;
  commissioning_last_name?: string | null;
  commissioning_phone?: string | null;
  commissioning_street?: string | null;
  commissioning_postal_code?: string | null;
  commissioning_city?: string | null;
  commissioning_id_number?: string | null;
  commissioning_id_series?: string | null;
  commissioning_email?: string | null;
  payment_method?: string | null;
  payment_status?: string | null;
  assigned_user_id?: string | null;
  scheduled_at: string;
  duration_minutes: number;
  cremation_oven_id: string | null;
  status: string;
  notes: string | null;
  family_present: boolean | null;
  created_by_user_id: string | null;
  created_at: string;
  updated_at: string;
  funeral_id: string | null;
  partner_company_id: string | null;
  assigned_user?: { first_name: string; last_name: string; photo_url?: string } | null;
  partner_company?: { name: string; city?: string; nip?: string } | null;
  oven?: { name: string; color?: string } | null;
  selected_options?: { option: { id: string; name: string; price: number; color?: string } }[];
}

export async function getCremationsAction(params: {
  branchId: string;
  startDateIso: string;
  endDateIso: string;
}) {
  await requireAuth();

  const { data, error } = await supabase
    .from('cremations')
    .select(`
      *, 
      funeral:funerals(*), 
      oven:cremation_ovens(*), 
      partner_company:partner_companies(*),
      assigned_user:users!assigned_user_id(first_name, last_name, photo_url),
      selected_options:cremation_selected_options(
        option:cremation_options(*)
      )
    `)
    .eq('branch_id', params.branchId)
    .gte('scheduled_at', params.startDateIso)
    .lte('scheduled_at', params.endDateIso)
    .order('scheduled_at', { ascending: true });

  if (error) throw new Error(error.message);
  
  const cremations = (data || []) as Cremation[];

  // Enrichment: Urneo App indicator
  const partnerNips = cremations
    .map(c => c.partner_company?.nip?.replace(/[^0-9]/g, ''))
    .filter(Boolean) as string[];

  if (partnerNips.length > 0) {
    const [{ data: compNips }, { data: shopNips }] = await Promise.all([
      supabase.from('companies').select('nip').in('nip', partnerNips),
      supabase.from('shops').select('nip').in('nip', partnerNips)
    ]);
    const urneoNips = [
      ...(compNips?.map((c: any) => c.nip) || []),
      ...(shopNips?.map((s: any) => s.nip) || [])
    ];
    
    cremations.forEach(c => {
      if (c.partner_company?.nip) {
        const cleanNip = c.partner_company.nip.replace(/[^0-9]/g, '');
        (c.partner_company as any).is_urneo_user = urneoNips.includes(cleanNip);
      }
    });
  }

  return cremations;
}

export async function getCrematoriumConfigAction(branchId: string) {
  await requireAuth();

  const [ovens, groups, options, employees] = await Promise.all([
    supabase.from('cremation_ovens').select('*').eq('branch_id', branchId).eq('is_active', true).order('name'),
    supabase.from('cremation_option_groups').select('*').eq('branch_id', branchId).order('name'),
    supabase.from('cremation_options').select('*').order('name'),
    supabase.from('users').select('id, first_name, last_name, photo_url').eq('branch_id', branchId)
  ]);

  return {
    ovens: ovens.data || [],
    groups: groups.data || [],
    options: options.data || [],
    employees: employees.data || []
  };
}

export async function addCremationAction(data: any) {
  const authUser = await requireAuth();

  const { data: branch } = await supabase
    .from('branches')
    .select('company_id')
    .eq('id', data.branch_id)
    .single();

  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');

  const { selected_options, ...cremationData } = data;

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(10000 + Math.random() * 90000);
  const cremationNumber = `KRE-${random}/${month}/${year}`;

  const { data: inserted, error } = await supabase
    .from('cremations')
    .insert({
      ...cremationData,
      company_id: branch.company_id,
      cremation_number: cremationNumber,
      created_by_user_id: authUser.id,
      created_at: now.toISOString(),
      updated_at: now.toISOString()
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  
  if (selected_options && selected_options.length > 0) {
    const optionInserts = selected_options.map((optId: string) => ({
      cremation_id: inserted.id,
      option_id: optId
    }));
    await supabase.from('cremation_selected_options').insert(optionInserts);
  }

  revalidatePath(`/cremations`);
  return inserted;
}

export async function updateCremationFullAction(id: string, data: any) {
  await requireAuth();
  
  const { selected_options, ...rest } = data;
  
  const { error } = await supabase
    .from('cremations')
    .update({ ...rest, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw new Error(error.message);

  if (selected_options !== undefined) {
    await supabase.from('cremation_selected_options').delete().eq('cremation_id', id);
    if (selected_options.length > 0) {
      const optionInserts = selected_options.map((optId: string) => ({
        cremation_id: id,
        option_id: optId
      }));
      await supabase.from('cremation_selected_options').insert(optionInserts);
    }
  }
  
  revalidatePath(`/cremations`);
  return { ok: true };
}

export async function checkUrneoAppUsageAction(nip: string) {
  if (!nip) return false;
  const cleanNip = nip.replace(/[^0-9]/g, '');
  if (!cleanNip) return false;

  const [comp, shop] = await Promise.all([
    supabase.from('companies').select('id').eq('nip', cleanNip).maybeSingle(),
    supabase.from('shops').select('id').eq('nip', cleanNip).maybeSingle()
  ]);

  return !!(comp.data || shop.data);
}

export async function updateCremationStatusAction(id: string, status: string) {
  await requireAuth();

  const { error } = await supabase
    .from('cremations')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw new Error(error.message);
  
  revalidatePath(`/cremations`);
  return { ok: true };
}

export async function addOvenAction(data: { name: string; color?: string; branch_id: string }) {
  await requireAuth();
  const { data: inserted, error } = await supabase
    .from('cremation_ovens')
    .insert({ ...data, is_active: true, created_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/cremations');
  return inserted;
}

export async function updateOvenAction(id: string, data: { name: string; color?: string; is_active?: boolean }) {
  await requireAuth();
  const { error } = await supabase
    .from('cremation_ovens')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/cremations');
  return { ok: true };
}

export async function deleteOvenAction(id: string) {
  await requireAuth();
  const { error } = await supabase.from('cremation_ovens').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/cremations');
  return { ok: true };
}

export async function addOptionAction(data: { name: string; group_id: string; price: number; color?: string; is_default?: boolean }) {
  await requireAuth();

  // If setting as default, unset others in the same group first
  if (data.is_default) {
    await supabase
      .from('cremation_options')
      .update({ is_default: false })
      .eq('group_id', data.group_id);
  }

  const { data: inserted, error } = await supabase
    .from('cremation_options')
    .insert({ ...data, created_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/cremations');
  return inserted;
}

export async function updateOptionAction(id: string, data: { name: string; group_id: string; price: number; color?: string; is_default?: boolean }) {
  await requireAuth();

  // If setting as default, unset others in the same group first
  if (data.is_default) {
    await supabase
      .from('cremation_options')
      .update({ is_default: false })
      .eq('group_id', data.group_id);
  }

  const { error } = await supabase
    .from('cremation_options')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/cremations');
  return { ok: true };
}

export async function deleteOptionAction(id: string) {
  await requireAuth();
  const { error } = await supabase.from('cremation_options').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/cremations');
  return { ok: true };
}

/* â”€â”€ Group Management â”€â”€ */

export async function addGroupAction(data: { name: string; branch_id: string; is_multiple_choice?: boolean }) {
  await requireAuth();
  const { data: inserted, error } = await supabase
    .from('cremation_option_groups')
    .insert({ ...data, created_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw new Error(error.message);
  revalidatePath('/cremations');
  return inserted;
}

export async function updateGroupAction(id: string, data: { name: string; is_multiple_choice?: boolean }) {
  await requireAuth();
  const { error } = await supabase
    .from('cremation_option_groups')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/cremations');
  return { ok: true };
}

export async function deleteGroupAction(id: string) {
  await requireAuth();
  // Supabase RLS or Cascade should handle deletion of options, but let's be safe
  await supabase.from('cremation_options').delete().eq('group_id', id);
  const { error } = await supabase.from('cremation_option_groups').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/cremations');
  return { ok: true };
}
