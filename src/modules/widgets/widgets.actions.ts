'use server';

import { supabaseAdmin, supabaseAdmin as supabase } from '@/lib/supabase';
import { requireAuth } from '@/modules/auth/auth.service';
import { revalidatePath } from 'next/cache';

export async function getWidgetsAction() {
  const { data, error } = await supabaseAdmin
    .from('widgets')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function toggleWidgetAction(id: string, isEnabled: boolean) {
  const user = await requireAuth();
  if (user.global_role !== 'SUPERADMIN') throw new Error('Brak uprawnieĹ„');

  const { error } = await supabaseAdmin
    .from('widgets')
    .update({ is_enabled: isEnabled })
    .eq('id', id);

  if (error) throw new Error(error.message);
  revalidatePath('/superadmin/widgets');
  return { ok: true };
}

export async function deleteWidgetAction(id: string) {
  const user = await requireAuth();
  if (user.global_role !== 'SUPERADMIN') throw new Error('Brak uprawnieĹ„');

  const { error } = await supabaseAdmin.from('widgets').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/superadmin/widgets');
  return { ok: true };
}

// Dashboard Specific Actions
export async function getDashboardWidgetsAction(params: { branchId?: string; shopId?: string }) {
  const user = await requireAuth();
  
  let q = supabaseAdmin
    .from('dashboard_widgets')
    .select('*, widget:widgets(*)')
    .eq('user_id', user.id);

  if (params.branchId) q = q.eq('branch_id', params.branchId);
  if (params.shopId) q = q.eq('shop_id', params.shopId);

  const { data, error } = await q;
  if (error) throw new Error(error.message);
  
  return (data || []).filter((dw: any) => dw.widget?.is_enabled);
}

export async function saveDashboardLayoutAction(widgets: any[]) {
  const user = await requireAuth();
  
  // Custom validation and data cleaning for multitenancy
  const toUpsert = widgets.map((w: any) => {
    // We strip 'id' to let the unique constraint (user_id, branch_id, widget_id) handle the upsert.
    // This avoids "null value in column id" errors in bulk PostgREST requests.
    const { id, widget, ...rest } = w;

    const clean: any = {
      ...rest,
      user_id: user.id
    };

    // If branch_id is provided, verify user has access (unless SUPERADMIN)
    if (clean.branch_id && user.global_role !== 'SUPERADMIN') {
      const hasAccess = user.companyRoles.some((r: any) => r.branch_id === clean.branch_id);
      if (!hasAccess) throw new Error('Forbidden: Branch mismatch');
    }

    return clean;
  });

  const { error } = await supabaseAdmin
    .from('dashboard_widgets')
    .upsert(toUpsert, { onConflict: 'user_id, branch_id, widget_id' });

  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function removeDashboardWidgetAction(id: string) {
  const user = await requireAuth();
  
  // Verify ownership before deleting via admin
  const { data: existing } = await supabaseAdmin
    .from('dashboard_widgets')
    .select('user_id')
    .eq('id', id)
    .single();

  if (existing && existing.user_id !== user.id && user.global_role !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }

  const { error } = await supabaseAdmin
    .from('dashboard_widgets')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
  return { ok: true };
}

// Notepad Actions
export async function getBranchNotesAction(branchId: string) {
  const { data, error } = await supabaseAdmin
    .from('branch_notes')
    .select('*')
    .eq('branch_id', branchId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function addBranchNoteAction(branchId: string, content: string, isImportant: boolean) {
  const user = await requireAuth();
  
  // Multitenancy Check
  if (user.global_role !== 'SUPERADMIN') {
    const hasAccess = user.companyRoles.some((r: any) => r.branch_id === branchId);
    if (!hasAccess) throw new Error('Forbidden');
  }

  const { error } = await supabaseAdmin.from('branch_notes').insert({
    branch_id: branchId,
    content,
    is_important: isImportant,
    created_by: user.id
  });

  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteBranchNoteAction(id: string) {
  const user = await requireAuth();
  
  const { data: existing } = await supabaseAdmin
    .from('branch_notes')
    .select('branch_id')
    .eq('id', id)
    .single();

  if (existing && user.global_role !== 'SUPERADMIN') {
    const hasAccess = user.companyRoles.some((r: any) => r.branch_id === existing.branch_id);
    if (!hasAccess) throw new Error('Forbidden');
  }

  const { error } = await supabaseAdmin.from('branch_notes').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

// Job Applications Actions
export async function getJobApplicationsAction(branchId: string) {
  const { data, error } = await supabaseAdmin
    .from('job_applications')
    .select('*')
    .eq('branch_id', branchId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function updateJobApplicationStatusAction(id: string, status: string) {
  const user = await requireAuth();
  
  const { data: existing } = await supabaseAdmin
    .from('job_applications')
    .select('branch_id')
    .eq('id', id)
    .single();

  if (existing && user.global_role !== 'SUPERADMIN') {
    const hasAccess = user.companyRoles.some((r: any) => r.branch_id === existing.branch_id);
    if (!hasAccess) throw new Error('Forbidden');
  }

  const { error } = await supabaseAdmin
    .from('job_applications')
    .update({ status })
    .eq('id', id);

  if (error) throw new Error(error.message);
  return { ok: true };
}
