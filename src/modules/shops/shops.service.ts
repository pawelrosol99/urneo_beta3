import { supabaseAdmin as supabase } from '@/lib/supabase';
import { generateShopNumber } from '@/lib/numbers';

export async function createShop(data: {
  nip: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
  createdByUserId: string;
}) {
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
      user_id: data.createdByUserId,
      shop_id: shop.id,
      role: 'ADMIN',
    });

  if (roleError) throw new Error(roleError.message);

  return shop;
}

export async function getShopWithUsers(shopId: string) {
  const { data: shop } = await supabase
    .from('shops')
    .select('*')
    .eq('id', shopId)
    .single();

  const { data: roles } = await supabase
    .from('user_shop_roles')
    .select('*, user:users(id, user_number, first_name, last_name, email, photo_url)')
    .eq('shop_id', shopId);

  return { shop, roles: roles || [] };
}
