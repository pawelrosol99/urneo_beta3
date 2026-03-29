'use server';

import { supabase, supabaseAdmin } from '@/lib/supabase';
import { requireAuth } from '@/modules/auth/auth.service';
import { revalidatePath } from 'next/cache';

export async function getCremationsAction(params: {
  branchId: string;
  startDateIso: string;
  endDateIso: string;
}) {
  await requireAuth();

  const { data, error } = await supabase
    .from('cremations')
    .select('*, funeral:funerals(*), oven:cremation_ovens(*)')
    .eq('branch_id', params.branchId)
    .gte('scheduled_at', params.startDateIso)
    .lte('scheduled_at', params.endDateIso)
    .order('scheduled_at', { ascending: true });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function getCrematoriumConfigAction(branchId: string) {
  await requireAuth();

  const [ovens, groups, options] = await Promise.all([
    supabase.from('cremation_ovens').select('*').eq('branch_id', branchId).eq('is_active', true),
    supabase.from('cremation_option_groups').select('*').eq('branch_id', branchId),
    supabase.from('cremation_options').select('*')
  ]);

  return {
    ovens: ovens.data || [],
    groups: groups.data || [],
    options: options.data || []
  };
}

export async function addCremationAction(data: any) {
  const authUser = await requireAuth();

  const { data: inserted, error } = await supabase
    .from('cremations')
    .insert({
      ...data,
      created_by_user_id: authUser.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  
  // If there are selected options, save them
  if (data.selected_options && data.selected_options.length > 0) {
    const optionInserts = data.selected_options.map((optId: string) => ({
      cremation_id: inserted.id,
      option_id: optId
    }));
    await supabase.from('cremation_selected_options').insert(optionInserts);
  }

  revalidatePath(`/cremations`);
  return inserted;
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

/* ── Group Management ── */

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
