'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import type { Category, CategoryGroup } from '@/types';

export async function getCategoriesDataAction(companyId?: string) {
  await requireAuth();

  const { data: groups, error: groupsError } = await supabase
    .from('category_groups')
    .select('*')
    .order('name');
  if (groupsError) throw new Error(groupsError.message);

  let query = supabase.from('categories').select('*');
  if (companyId) {
    query = query.or(`is_global.eq.true,company_id.eq.${companyId}`);
  } else {
    query = query.eq('is_global', true);
  }

  const { data: categories, error: catError } = await query;
  if (catError) throw new Error(catError.message);

  return {
    groups: (groups ?? []) as CategoryGroup[],
    categories: (categories ?? []) as Category[],
  };
}

export async function addCategoryAction(data: {
  name: string;
  group_id: string;
  parent_id: string | null;
  is_global: boolean;
  company_id?: string;
}) {
  const authUser = await requireAuth();

  if (data.is_global && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Tylko SUPERADMIN moĹĽe tworzyÄ‡ kategorie globalne');
  }

  if (!data.name.trim()) throw new Error('Nazwa kategorii jest wymagana');

  const { data: inserted, error } = await supabase
    .from('categories')
    .insert({
      name: data.name.trim(),
      group_id: data.group_id,
      parent_id: data.parent_id,
      is_global: data.is_global,
      company_id: data.company_id || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted as Category;
}

export async function deleteCategoryAction(id: string) {
  const authUser = await requireAuth();

  const { data: cat } = await supabase.from('categories').select('*').eq('id', id).single();
  if (!cat) throw new Error('Kategoria nie istnieje');

  if (cat.is_global && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Tylko SUPERADMIN moĹĽe usuwaÄ‡ kategorie globalne');
  }

  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function addCategoryGroupAction(data: { name: string; is_products_type: boolean; type?: 'PRODUCT' | 'SERVICE' }) {
  const authUser = await requireAuth();
  if (authUser.global_role !== 'SUPERADMIN') throw new Error('Tylko SUPERADMIN moĹĽe dodawaÄ‡ grupy kategorii');
  
  if (!data.name.trim()) throw new Error('Nazwa grupy jest wymagana');

  const { data: inserted, error } = await supabase
    .from('category_groups')
    .insert({ 
      name: data.name.trim(), 
      is_products_type: data.is_products_type,
      type: data.type || 'PRODUCT'
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted as CategoryGroup;
}

export async function deleteCategoryGroupAction(id: string) {
  const authUser = await requireAuth();
  if (authUser.global_role !== 'SUPERADMIN') throw new Error('Tylko SUPERADMIN moĹĽe usuwaÄ‡ grupy kategorii');

  const { error } = await supabase.from('category_groups').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
