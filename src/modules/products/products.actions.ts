'use server';

import { requireAuth, requireAuthSession } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { generateProductNumber, generateServiceNumber } from '@/lib/numbers';
import type { Category, CategoryGroup } from '@/types';

export async function getProductsAction(options: { shop_id?: string; branch_id?: string }) {
  await requireAuth();

  let query = supabase
    .from('products')
    .select('*, category_group:category_groups(*), category:categories!products_category_id_fkey(*), subcategory:categories!products_subcategory_id_fkey(*)')
    .order('created_at', { ascending: false });

  if (options.shop_id) query = query.eq('created_by_shop_id', options.shop_id);
  if (options.branch_id) query = query.eq('created_by_branch_id', options.branch_id);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function createProductAction(data: {
  name: string;
  description?: string;
  dimensions?: string;
  purchase_price: number;
  sale_price: number;
  category_group_id: string;
  category_id: string;
  subcategory_id?: string;
  photo_url?: string;
  created_by_shop_id?: string;
  created_by_branch_id?: string;
  initial_quantity: number;
  unit?: string;
  is_service?: boolean;
}) {
  await requireAuth();

  const product_number = data.is_service 
    ? await generateServiceNumber() 
    : await generateProductNumber();

  const { data: product, error } = await supabase
    .from('products')
    .insert({
      product_number,
      name: data.name,
      description: data.description,
      dimensions: data.dimensions,
      purchase_price: data.purchase_price,
      sale_price: data.sale_price,
      category_group_id: data.category_group_id,
      category_id: data.category_id,
      subcategory_id: data.subcategory_id || null,
      photo_url: data.photo_url || null,
      created_by_shop_id: data.created_by_shop_id || null,
      created_by_branch_id: data.created_by_branch_id || null,
      unit: data.unit || null,
      is_service: !!data.is_service,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (data.initial_quantity > 0) {
    const owner_type = data.created_by_shop_id ? 'SHOP' : 'BRANCH';
    const owner_id = data.created_by_shop_id || data.created_by_branch_id;
    await supabase
      .from('inventory')
      .insert({ product_id: product.id, quantity: data.initial_quantity, owner_type, owner_id });
  }

  return product;
}

export async function getInventoryAction(owner_type: 'SHOP' | 'BRANCH', owner_id: string) {
  await requireAuth();

  if (!owner_type || !owner_id) {
    throw new Error('owner_type and owner_id required');
  }

  const { data, error } = await supabase
    .from('inventory')
    .select('*, product:products(*, category_group:category_groups(*), category:categories!products_category_id_fkey(*), subcategory:categories!products_subcategory_id_fkey(*))')
    .eq('owner_type', owner_type)
    .eq('owner_id', owner_id)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

/**
 * Jeden POST zamiast dwĂłch rĂłwnolegĹ‚ych Server Actions (magazyn + kategorie).
 * Promise.all wykonywane po stronie serwera.
 */
export async function getWarehouseViewDataAction(
  owner_type: 'SHOP' | 'BRANCH',
  owner_id: string,
  catalogCompanyId?: string | null,
  options?: {
    search?: string;
    groupId?: string;
    categoryId?: string;
    subcategoryId?: string;
    page?: number;
    pageSize?: number;
  }
) {
  await requireAuthSession();
  if (!owner_type || !owner_id) {
    throw new Error('owner_type and owner_id required');
  }

  const cid = catalogCompanyId && String(catalogCompanyId).trim() ? String(catalogCompanyId).trim() : undefined;

  let categoriesQuery = supabase.from('categories').select('*');
  if (cid) {
    categoriesQuery = categoriesQuery.or(`is_global.eq.true,company_id.eq.${cid}`);
  } else {
    categoriesQuery = categoriesQuery.eq('is_global', true);
  }

  const page = Math.max(1, options?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options?.pageSize ?? 40));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const search = options?.search?.trim();

  let productIds: string[] | null = null;
  if (search || options?.groupId || options?.categoryId || options?.subcategoryId) {
    let productQuery = supabase.from('products').select('id');
    if (options?.groupId) productQuery = productQuery.eq('category_group_id', options.groupId);
    if (options?.categoryId) productQuery = productQuery.eq('category_id', options.categoryId);
    if (options?.subcategoryId) productQuery = productQuery.eq('subcategory_id', options.subcategoryId);
    if (search) {
      const escaped = search.replace(/[%_]/g, '\\$&');
      productQuery = productQuery.or(`name.ilike.%${escaped}%,product_number.ilike.%${escaped}%`);
    }
    const productRes = await productQuery.limit(5000);
    if (productRes.error) throw new Error(productRes.error.message);
    productIds = (productRes.data ?? []).map((p: { id: string }) => p.id);
    if (!productIds || productIds.length === 0) {
      const [groupsRes, catRes] = await Promise.all([
        supabase.from('category_groups').select('*').order('name'),
        categoriesQuery,
      ]);
      if (groupsRes.error) throw new Error(groupsRes.error.message);
      if (catRes.error) throw new Error(catRes.error.message);
      return {
        inventory: [],
        groups: (groupsRes.data ?? []) as CategoryGroup[],
        categories: (catRes.data ?? []) as Category[],
        total: 0,
        page,
        pageSize,
      };
    }
  }

  let inventoryQuery = supabase
    .from('inventory')
    .select(
      '*, product:products(*, category_group:category_groups(*), category:categories!products_category_id_fkey(*), subcategory:categories!products_subcategory_id_fkey(*))',
      { count: 'exact' }
    )
    .eq('owner_type', owner_type)
    .eq('owner_id', owner_id)
    .order('updated_at', { ascending: false })
    .range(from, to);

  if (productIds) {
    inventoryQuery = inventoryQuery.in('product_id', productIds);
  }

  const [invRes, groupsRes, catRes] = await Promise.all([
    inventoryQuery,
    supabase.from('category_groups').select('*').order('name'),
    categoriesQuery,
  ]);

  if (invRes.error) throw new Error(invRes.error.message);
  if (groupsRes.error) throw new Error(groupsRes.error.message);
  if (catRes.error) throw new Error(catRes.error.message);

  return {
    inventory: invRes.data || [],
    groups: (groupsRes.data ?? []) as CategoryGroup[],
    categories: (catRes.data ?? []) as Category[],
    total: invRes.count ?? 0,
    page,
    pageSize,
  };
}

export async function updateInventoryQuantityAction(product_id: string, owner_type: 'SHOP' | 'BRANCH', owner_id: string, quantity: number) {
  await requireAuth();

  const { data: existing } = await supabase
    .from('inventory')
    .select('id, quantity')
    .eq('product_id', product_id)
    .eq('owner_type', owner_type)
    .eq('owner_id', owner_id)
    .maybeSingle();

  let result;
  if (existing) {
    result = await supabase
      .from('inventory')
      .update({ quantity })
      .eq('id', existing.id)
      .select()
      .single();
  } else {
    result = await supabase
      .from('inventory')
      .insert({ product_id, owner_type, owner_id, quantity })
      .select()
      .single();
  }

  if (result.error) throw new Error(result.error.message);
  return result.data;
}

/** Przywraca iloĹ›ci na magazynie oddziaĹ‚u (np. po anulowaniu pogrzebu). */
export async function restoreInventoryQuantitiesAction(
  branchId: string,
  items: { product_id: string; quantity: number }[]
): Promise<void> {
  await requireAuth();
  if (!branchId || !items.length) return;

  for (const { product_id, quantity } of items) {
    if (quantity <= 0) continue;
    const { data: row } = await supabase
      .from('inventory')
      .select('id, quantity')
      .eq('product_id', product_id)
      .eq('owner_type', 'BRANCH')
      .eq('owner_id', branchId)
      .maybeSingle();

    if (row) {
      await supabase
        .from('inventory')
        .update({ quantity: row.quantity + quantity, updated_at: new Date().toISOString() })
        .eq('id', row.id);
    }
  }
}
