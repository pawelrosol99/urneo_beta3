'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

export interface BranchFuneralLink {
  id: string;
  branch_id: string;
  name: string;
  category_id: string;
  created_at: string;
  category?: { id: string; name: string; parent_id: string | null; group_id: string; group?: { name: string }; parent?: { name: string } | null };
}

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

export async function getBranchFuneralLinksAction(branchId: string): Promise<BranchFuneralLink[]> {
  const authUser = await requireAuth();

  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const { data, error } = await supabase
    .from('branch_funeral_links')
    .select(`
      id,
      branch_id,
      name,
      category_id,
      created_at,
      category:categories(
        id,
        name,
        parent_id,
        group_id,
        group:category_groups(name),
        parent:categories(name)
      )
    `)
    .eq('branch_id', branchId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row: Record<string, unknown>) => {
    const cat = row.category as Record<string, unknown> | null;
    const group = (cat?.group ?? cat?.category_groups) as { name: string } | undefined;
    const parent = cat?.parent as { name: string } | null | undefined;
    return {
      id: row.id,
      branch_id: row.branch_id,
      name: row.name,
      category_id: row.category_id,
      created_at: row.created_at,
      category: cat
        ? {
            id: cat.id,
            name: cat.name,
            parent_id: cat.parent_id,
            group_id: cat.group_id,
            group: group ? { name: group.name } : undefined,
            parent: parent ? { name: parent.name } : null,
          }
        : undefined,
    };
  }) as BranchFuneralLink[];
}

export async function addBranchFuneralLinkAction(branchId: string, name: string, categoryId: string) {
  const authUser = await requireAuth();

  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  if (!name?.trim()) throw new Error('Nazwa jest wymagana');
  if (!categoryId) throw new Error('Wybierz kategoriÄ™ lub podkategoriÄ™');

  const { data, error } = await supabase
    .from('branch_funeral_links')
    .insert({ branch_id: branchId, name: name.trim(), category_id: categoryId })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateBranchFuneralLinkAction(id: string, data: { name?: string; category_id?: string }) {
  const authUser = await requireAuth();

  const { data: link } = await supabase.from('branch_funeral_links').select('branch_id').eq('id', id).single();
  if (!link) throw new Error('Nie znaleziono powiÄ…zania');

  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', link.branch_id).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, link.branch_id, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const updates: { name?: string; category_id?: string } = {};
  if (data.name !== undefined) updates.name = data.name.trim();
  if (data.category_id !== undefined) updates.category_id = data.category_id;

  if (Object.keys(updates).length === 0) return link;

  const { data: updated, error } = await supabase
    .from('branch_funeral_links')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return updated;
}

export async function deleteBranchFuneralLinkAction(id: string) {
  const authUser = await requireAuth();

  const { data: link } = await supabase.from('branch_funeral_links').select('branch_id').eq('id', id).single();
  if (!link) throw new Error('Nie znaleziono powiÄ…zania');

  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', link.branch_id).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, link.branch_id, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const { error } = await supabase.from('branch_funeral_links').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
