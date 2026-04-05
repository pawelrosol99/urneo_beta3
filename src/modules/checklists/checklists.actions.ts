'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

// Typy
export interface ChecklistItem {
  id: string;
  content: string;
  sort_order: number;
  created_at: string;
}

export interface Checklist {
  id: string;
  checklist_number: string;
  name: string;
  created_at: string;
  items: ChecklistItem[];
}

// Funkcje pomocnicze
function canAccessBranch(
  authUser: { global_role?: string; company_id?: string | null; companyRoles?: { branch_id: string | null; company_id: string; role: string }[] },
  branchId: string,
  companyId?: string
) {
  if (authUser.global_role === 'SUPERADMIN') return true;
  if (companyId && authUser.company_id === companyId) return true;
  return authUser.companyRoles?.some(
    (r) => r.branch_id === branchId || (r.company_id === companyId && r.branch_id === null && r.role === 'ADMIN')
  );
}

async function verifyChecklistAccess(
  authUser: { global_role?: string; company_id?: string | null; companyRoles?: { branch_id: string | null; company_id: string; role: string }[] },
  checklistId: string
) {
  const { data: checklist } = await supabase.from('branch_checklists').select('branch_id').eq('id', checklistId).single();
  if (!checklist) return false;
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', checklist.branch_id).single();
  
  return canAccessBranch(authUser, checklist.branch_id, branch?.company_id);
}

async function verifyItemAccess(
  authUser: { global_role?: string; company_id?: string | null; companyRoles?: { branch_id: string | null; company_id: string; role: string }[] },
  itemId: string
) {
  const { data: item } = await supabase.from('branch_checklist_items').select('checklist_id').eq('id', itemId).single();
  if (!item) return false;
  return verifyChecklistAccess(authUser, item.checklist_id);
}

// Akcje

export async function getBranchChecklistsAction(branchId: string): Promise<Checklist[]> {
  const authUser = await requireAuth();

  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const { data, error } = await supabase
    .from('branch_checklists')
    .select('*, items:branch_checklist_items(id, content, sort_order, created_at)')
    .eq('branch_id', branchId)
    .order('checklist_number');

  if (error) throw new Error(error.message);
  
  return (data ?? []).map((c: any) => ({
    ...c,
    items: (c.items ?? []).sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order),
  }));
}

export async function createChecklistAction(branchId: string, name: string) {
  const authUser = await requireAuth();
  
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const cleanName = name.trim();
  if (!cleanName) throw new Error('Nazwa jest wymagana');

  const { data: existing } = await supabase
    .from('branch_checklists')
    .select('checklist_number')
    .eq('branch_id', branchId)
    .like('checklist_number', 'CL-%')
    .order('checklist_number', { ascending: false })
    .limit(1);

  let nextNum = 1;
  if (existing?.[0]?.checklist_number) {
    const m = (existing[0].checklist_number as string).match(/^CL-(\d+)$/);
    if (m) nextNum = parseInt(m[1], 10) + 1;
  }
  const checklist_number = `CL-${nextNum}`;

  const { data, error } = await supabase
    .from('branch_checklists')
    .insert({ branch_id: branchId, checklist_number, name: cleanName })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateChecklistNameAction(checklistId: string, name: string) {
  const authUser = await requireAuth();
  if (!(await verifyChecklistAccess(authUser, checklistId))) throw new Error('Brak uprawnieĹ„');

  const cleanName = name.trim();
  if (!cleanName) throw new Error('Nazwa jest wymagana');

  const { data, error } = await supabase
    .from('branch_checklists')
    .update({ name: cleanName })
    .eq('id', checklistId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteChecklistAction(checklistId: string) {
  const authUser = await requireAuth();
  if (!(await verifyChecklistAccess(authUser, checklistId))) throw new Error('Brak uprawnieĹ„');

  const { error } = await supabase.from('branch_checklists').delete().eq('id', checklistId);
  if (error) throw new Error(error.message);
}

export async function addChecklistItemAction(checklistId: string, content: string) {
  const authUser = await requireAuth();
  if (!(await verifyChecklistAccess(authUser, checklistId))) throw new Error('Brak uprawnieĹ„');

  const cleanContent = content.trim();
  if (!cleanContent) throw new Error('TreĹ›Ä‡ pozycji jest wymagana');

  const { data: maxOrder } = await supabase
    .from('branch_checklist_items')
    .select('sort_order')
    .eq('checklist_id', checklistId)
    .order('sort_order', { ascending: false })
    .limit(1);

  const sort_order = (maxOrder?.[0]?.sort_order ?? -1) + 1;

  const { data, error } = await supabase
    .from('branch_checklist_items')
    .insert({ checklist_id: checklistId, content: cleanContent, sort_order })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateChecklistItemAction(itemId: string, content: string) {
  const authUser = await requireAuth();
  if (!(await verifyItemAccess(authUser, itemId))) throw new Error('Brak uprawnieĹ„');

  const cleanContent = content.trim();
  if (!cleanContent) throw new Error('TreĹ›Ä‡ pozycji jest wymagana');

  const { data, error } = await supabase
    .from('branch_checklist_items')
    .update({ content: cleanContent })
    .eq('id', itemId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteChecklistItemAction(itemId: string) {
  const authUser = await requireAuth();
  if (!(await verifyItemAccess(authUser, itemId))) throw new Error('Brak uprawnieĹ„');

  const { error } = await supabase.from('branch_checklist_items').delete().eq('id', itemId);
  if (error) throw new Error(error.message);
}
