'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { generateShopNumber } from '@/lib/numbers';
import type { ShopRole } from '@/types';
import { revalidatePath } from 'next/cache';

export async function createShopAction(data: {
  nip: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
}) {
  const authUser = await requireAuth();

  if (!data.nip || !data.name || !data.street || !data.city || !data.email || !data.phone) {
    throw new Error('All fields are required');
  }

  const shop_number = await generateShopNumber();

  const { data: shop, error } = await supabase
    .from('shops')
    .insert({
      shop_number,
      nip: data.nip,
      name: data.name,
      street: data.street,
      city: data.city,
      email: data.email,
      phone: data.phone,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  const { error: roleError } = await supabase
    .from('user_shop_roles')
    .insert({
      user_id: authUser.id,
      shop_id: shop.id,
      role: 'ADMIN',
    });

  if (roleError) throw new Error(roleError.message);

  revalidatePath('/', 'layout');
  return shop;
}

export async function getShopWithUsersAction(shopId: string) {
  const authUser = await requireAuth();

  const hasAccess = (authUser.shopRoles?.some((r: { shop_id: string }) => r.shop_id === shopId) ?? false)
    || authUser.global_role === 'SUPERADMIN';

  if (!hasAccess) {
    const hasCompanyAccess = authUser.companyRoles.length > 0;
    if (!hasCompanyAccess) throw new Error('Forbidden');
  }

  const { data: shop, error: shopError } = await supabase
    .from('shops')
    .select('*')
    .eq('id', shopId)
    .single();

  if (shopError) throw new Error(shopError.message);

  const { data: roles } = await supabase
    .from('user_shop_roles')
    .select('*, user:users(id, user_number, first_name, last_name, email, photo_url)')
    .eq('shop_id', shopId);

  return { shop, roles: roles || [] };
}

export async function updateShopUserRoleAction(shop_id: string, user_id: string, role: ShopRole) {
  const authUser = await requireAuth();

  const isAdmin = authUser.shopRoles?.some((r: { shop_id: string; role: string }) => r.shop_id === shop_id && r.role === 'ADMIN') ?? false;
  if (!isAdmin && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }

  const existing = await supabase
    .from('user_shop_roles')
    .select('id')
    .eq('user_id', user_id)
    .eq('shop_id', shop_id)
    .maybeSingle();

  let result;
  if (existing.data) {
    result = await supabase
      .from('user_shop_roles')
      .update({ role })
      .eq('id', existing.data.id)
      .select()
      .single();
  } else {
    result = await supabase
      .from('user_shop_roles')
      .insert({ user_id, shop_id, role })
      .select()
      .single();
  }

  if (result.error) throw new Error(result.error.message);
  revalidatePath('/', 'layout');
  return result.data;
}

export async function updateShopBillingCycleDayAction(shopId: string, day: number) {
  const authUser = await requireAuth();

  const isAdmin = authUser.shopRoles?.some((r: { shop_id: string; role: string }) => r.shop_id === shopId && r.role === 'ADMIN') ?? false;
  
  if (!isAdmin && authUser.global_role !== 'SUPERADMIN') {
    // maybe company admin?
    const hasCompanyAccess = authUser.companyRoles?.length > 0;
    if (!hasCompanyAccess) {
      throw new Error('Forbidden');
    }
  }

  if (day < 1 || day > 31) throw new Error('NieprawidĹ‚owy dzieĹ„');

  const { error } = await supabase
    .from('shops')
    .update({ billing_cycle_start_day: day })
    .eq('id', shopId);

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return { ok: true };
}
