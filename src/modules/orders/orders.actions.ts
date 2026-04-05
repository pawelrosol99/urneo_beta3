'use server';

import { requireAuth, requireAuthSession } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { generateOrderNumber, generateCartNumber } from '@/lib/numbers';
import type { OrderStatus } from '@/types';

const ORDERS_LIST_SELECT = `
      id, order_number, cart_id, user_id, branch_id, shop_id, status, delivery_method, payment_method, payment_status, notes, ordered_at, received_at, received_by_user_id, created_at, updated_at,
      items:order_items(id, order_id, product_id, product_number_snapshot, product_name_snapshot, quantity, purchase_price_snapshot, sale_price_snapshot, is_verified, created_at),
      user:users!orders_user_id_fkey(id, first_name, last_name, user_number),
      branch:branches!orders_branch_id_fkey(id, branch_number, company_id, name, street, city, email, phone, created_at, updated_at),
      shop:shops!orders_shop_id_fkey(id, shop_number, nip, name, street, city, email, phone, created_at, updated_at),
      received_by_user:users!orders_received_by_user_id_fkey(id, first_name, last_name),
      status_history:order_status_history(id, order_id, from_status, to_status, user_name, changed_by, changed_at)
    `;

const ORDERS_NOTIFICATION_SELECT = `
      id, order_number, ordered_at, status, branch_id, shop_id,
      branch:branches!orders_branch_id_fkey(id, name),
      shop:shops!orders_shop_id_fkey(id, name)
    `;

// â”€â”€ O R D E R S â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

async function logHistory(orderId: string, fromStatus: string | null, toStatus: string, userId: string, userName: string) {
  await supabase.from('order_status_history').insert({
    order_id: orderId,
    from_status: fromStatus,
    to_status: toStatus,
    changed_by: userId,
    user_name: userName,
  });
}

export async function getOrdersAction(options: {
  branch_id?: string;
  shop_id?: string;
  status?: OrderStatus;
  page?: number;
  pageSize?: number;
}) {
  await requireAuth();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 30));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('orders')
    .select(ORDERS_LIST_SELECT, { count: 'exact' })
    .order('ordered_at', { ascending: false })
    .range(from, to);

  if (options.branch_id) query = query.eq('branch_id', options.branch_id);
  if (options.shop_id) query = query.eq('shop_id', options.shop_id);
  if (options.status) query = query.eq('status', options.status);

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);
  return {
    data: data || [],
    total: count ?? 0,
    page,
    pageSize,
  };
}

/** One round-trip for notification bell: same filters as sequential getOrdersAction per branch/shop. */
export async function getNotificationRelevantOrdersAction(branchIds: string[], shopIds: string[]) {
  await requireAuth();

  const uniqBranches = [...new Set(branchIds.filter(Boolean))];
  const uniqShops = [...new Set(shopIds.filter(Boolean))];

  if (uniqBranches.length === 0 && uniqShops.length === 0) return [];

  const [branchRes, shopRes] = await Promise.all([
    uniqBranches.length > 0
      ? supabase
          .from('orders')
          .select(ORDERS_NOTIFICATION_SELECT)
          .in('branch_id', uniqBranches)
          .in('status', ['WAITING', 'SENT'])
          .order('ordered_at', { ascending: false })
      : Promise.resolve({ data: null as Record<string, unknown>[] | null, error: null }),
    uniqShops.length > 0
      ? supabase
          .from('orders')
          .select(ORDERS_NOTIFICATION_SELECT)
          .in('shop_id', uniqShops)
          .in('status', ['WAITING', 'IN_PREPARATION'])
          .order('ordered_at', { ascending: false })
      : Promise.resolve({ data: null as Record<string, unknown>[] | null, error: null }),
  ]);

  if (branchRes.error) throw new Error(branchRes.error.message);
  if (shopRes.error) throw new Error(shopRes.error.message);

  const branchOrders = (branchRes.data as Record<string, unknown>[]) ?? [];
  const shopOrders = (shopRes.data as Record<string, unknown>[]) ?? [];

  const existing = new Set(branchOrders.map((o) => o.id as string));
  const fromShops = shopOrders.filter((o) => !existing.has(o.id as string));

  const merged = [...branchOrders, ...fromShops];
  merged.sort(
    (a, b) =>
      new Date((b.ordered_at as string) || 0).getTime() -
      new Date((a.ordered_at as string) || 0).getTime()
  );
  return merged;
}

export async function getOrderAction(id: string) {
  const authUser = await requireAuth();

  const { data: order } = await supabase
    .from('orders')
    .select(`
      *,
      items:order_items(*),
      user:users!orders_user_id_fkey(id, first_name, last_name, user_number, email),
      branch:branches!orders_branch_id_fkey(*),
      shop:shops!orders_shop_id_fkey(*),
      received_by_user:users!orders_received_by_user_id_fkey(id, first_name, last_name),
      status_history:order_status_history(id, order_id, from_status, to_status, user_name, changed_by, changed_at)
    `)
    .eq('id', id)
    .single();

  if (!order) throw new Error('Not found');

  const isSuperAdmin = authUser.global_role === 'SUPERADMIN';
  const isShopAssigned = authUser.shopRoles?.some((r: { shop_id: string }) => r.shop_id === order.shop_id) ?? false;
  const isBranchAssigned = authUser.companyRoles?.some((r: { branch_id: string | null }) => r.branch_id === order.branch_id) ?? false;
  if (!isSuperAdmin && !isShopAssigned && !isBranchAssigned) {
    throw new Error('Brak dostÄ™pu do tego zamĂłwienia');
  }

  const productIds = (order.items || []).map((i: any) => i.product_id);
  const { data: invList } = await supabase
    .from('inventory')
    .select('product_id, quantity')
    .eq('owner_type', 'SHOP')
    .eq('owner_id', order.shop_id)
    .in('product_id', productIds);

  const invMap = new Map((invList || []).map((inv: any) => [inv.product_id, inv.quantity]));

  const itemsWithStock = (order.items || []).map((item: any) => ({
    ...item,
    shop_stock: invMap.get(item.product_id) ?? 0,
  }));

  return { ...order, items: itemsWithStock };
}

export async function createOrderAction(cart_id: string) {
  const authUser = await requireAuth();

  const { data: cart } = await supabase
    .from('carts')
    .select('*, items:cart_items(*, product:products(*))')
    .eq('id', cart_id)
    .single();

  if (!cart) throw new Error('Cart not found');
  if (!cart.items?.length) throw new Error('Cart is empty');
  if (!cart.delivery_method) throw new Error('Wybierz formÄ™ dostawy');

  const order_number = await generateOrderNumber();

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      order_number,
      cart_id,
      user_id: authUser.id,
      branch_id: cart.branch_id,
      shop_id: cart.shop_id,
      status: 'WAITING',
      ordered_at: new Date().toISOString(),
      delivery_method: cart.delivery_method,
      payment_method: cart.payment_method || null,
    })
    .select()
    .single();

  if (orderError) throw new Error(orderError.message);

  const orderItems = cart.items.map((item: { product_id: string; product?: { product_number?: string; name?: string; purchase_price?: number; sale_price?: number }; quantity: number }) => ({
    order_id: order.id,
    product_id: item.product_id,
    product_number_snapshot: item.product?.product_number,
    product_name_snapshot: item.product?.name || 'Unknown',
    quantity: item.quantity,
    purchase_price_snapshot: item.product?.purchase_price || 0,
    sale_price_snapshot: item.product?.sale_price || 0,
  }));

  await supabase.from('order_items').insert(orderItems);

  await supabase.from('order_status_history').insert({
    order_id: order.id,
    from_status: null,
    to_status: 'WAITING',
    changed_by: authUser.id,
    user_name: `${authUser.first_name} ${authUser.last_name}`,
  });

  await supabase.from('carts').update({ status: 'CHECKED_OUT' }).eq('id', cart_id);

  return order;
}

export async function updateOrderStatusAction(id: string, action: 'confirm' | 'send' | 'cancel' | 'toggle_payment' | 'advance_status') {
  const authUser = await requireAuth();

  const { data: order } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', id)
    .single();

  if (!order) throw new Error('Order not found');

  const userName = `${authUser.first_name} ${authUser.last_name}`;

  if (action === 'advance_status') {
    const nextMap: Record<string, string> = { WAITING: 'confirm', IN_PREPARATION: 'send' };
    const nextAction = nextMap[order.status as OrderStatus];
    if (!nextAction) throw new Error('Nie moĹĽna zmieniÄ‡ statusu');
    action = nextAction as 'confirm' | 'send' | 'cancel' | 'toggle_payment' | 'advance_status';
  }

  if (action === 'confirm') {
    const isShopUser = authUser.shopRoles?.some((r: { shop_id: string }) => r.shop_id === order.shop_id) ?? false;
    if (!isShopUser) throw new Error('Tylko uĹĽytkownik sklepu moĹĽe potwierdziÄ‡ zamĂłwienie');
    if (order.status !== 'WAITING') throw new Error('ZamĂłwienie musi byÄ‡ w statusie OczekujÄ…ce');

    const productIds = order.items.map((i: any) => i.product_id);
    const { data: invList } = await supabase
      .from('inventory')
      .select('id, product_id, quantity')
      .eq('owner_type', 'SHOP')
      .eq('owner_id', order.shop_id)
      .in('product_id', productIds);

    const invMap = new Map<string, { id: string; product_id: string; quantity: number }>((invList || []).map((inv: any) => [inv.product_id, inv]));
    const updates = [];

    for (const item of order.items) {
      const inv = invMap.get(item.product_id);
      if (inv) {
        updates.push({
          id: inv.id,
          product_id: item.product_id,
          owner_type: 'SHOP',
          owner_id: order.shop_id,
          quantity: Math.max(0, inv.quantity - item.quantity),
        });
      }
    }

    if (updates.length > 0) {
      await supabase.from('inventory').upsert(updates);
    }

    await supabase.from('orders').update({ status: 'IN_PREPARATION' }).eq('id', id);
    await logHistory(id, 'WAITING', 'IN_PREPARATION', authUser.id, userName);

  } else if (action === 'send') {
    const isShopUser = authUser.shopRoles?.some((r: { shop_id: string }) => r.shop_id === order.shop_id) ?? false;
    if (!isShopUser) throw new Error('Tylko uĹĽytkownik sklepu moĹĽe wysĹ‚aÄ‡ zamĂłwienie');
    if (order.status !== 'IN_PREPARATION') throw new Error('ZamĂłwienie musi byÄ‡ w statusie Potwierdzone');

    await supabase.from('orders').update({ status: 'SENT' }).eq('id', id);
    await logHistory(id, 'IN_PREPARATION', 'SENT', authUser.id, userName);

  } else if (action === 'cancel') {
    const isShopUser = authUser.shopRoles?.some((r: { shop_id: string }) => r.shop_id === order.shop_id) ?? false;
    if (!isShopUser) throw new Error('Tylko uĹĽytkownik sklepu moĹĽe anulowaÄ‡ zamĂłwienie');

    if (!['WAITING', 'IN_PREPARATION'].includes(order.status)) {
      throw new Error('Nie moĹĽna anulowaÄ‡ w tym statusie');
    }

    if (order.status === 'IN_PREPARATION') {
      const productIds = order.items.map((i: any) => i.product_id);
      const { data: invList } = await supabase
        .from('inventory')
        .select('id, product_id, quantity')
        .eq('owner_type', 'SHOP')
        .eq('owner_id', order.shop_id)
        .in('product_id', productIds);

      const invMap = new Map<string, { id: string; product_id: string; quantity: number }>((invList || []).map((inv: any) => [inv.product_id, inv]));
      const upserts = [];

      for (const item of order.items) {
        const inv = invMap.get(item.product_id);
        upserts.push({
          id: inv ? inv.id : undefined,
          product_id: item.product_id,
          owner_type: 'SHOP',
          owner_id: order.shop_id,
          quantity: inv ? inv.quantity + item.quantity : item.quantity,
        });
      }

      if (upserts.length > 0) {
        await supabase.from('inventory').upsert(upserts);
      }
    }

    await supabase.from('orders').update({ status: 'CANCELLED' }).eq('id', id);
    await logHistory(id, order.status, 'CANCELLED', authUser.id, userName);

  } else if (action === 'toggle_payment') {
    const isBranchAssigned = authUser.companyRoles?.some((r: { branch_id: string | null }) => r.branch_id === order.branch_id) ?? false;
    const isShopAssigned = authUser.shopRoles?.some((r: { shop_id: string }) => r.shop_id === order.shop_id) ?? false;
    if (!isBranchAssigned && !isShopAssigned) {
      throw new Error('Brak uprawnieĹ„ do zmiany statusu pĹ‚atnoĹ›ci');
    }

    const currentPayStatus = order.payment_status || 'UNPAID';
    const newPayStatus = currentPayStatus === 'PAID' ? 'UNPAID' : 'PAID';

    await supabase.from('orders').update({ payment_status: newPayStatus }).eq('id', id);
    await logHistory(id, `PAYMENT:${currentPayStatus}`, `PAYMENT:${newPayStatus}`, authUser.id, userName);
  }

  const { data: updated } = await supabase.from('orders').select('*').eq('id', id).single();
  return updated;
}

export async function receiveOrderAction(id: string) {
  const authUser = await requireAuth();

  const { data: order } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', id)
    .single();

  if (!order) throw new Error('Order not found');
  if (order.status !== 'SENT') throw new Error('ZamĂłwienie musi mieÄ‡ status WysĹ‚ane');

  const isBranchUser = authUser.companyRoles?.some((r: { branch_id: string | null }) => r.branch_id === order.branch_id) ?? false;
  if (!isBranchUser) throw new Error('Forbidden');

  const productIds = order.items.filter((i: any) => i.product_id).map((i: any) => i.product_id);
  
  if (productIds.length > 0) {
    const { data: invList } = await supabase
      .from('inventory')
      .select('id, product_id, quantity')
      .eq('owner_type', 'BRANCH')
      .eq('owner_id', order.branch_id)
      .in('product_id', productIds);

    const invMap = new Map<string, { id: string; product_id: string; quantity: number }>((invList || []).map((inv: any) => [inv.product_id, inv]));
    const upserts = [];

    for (const item of order.items) {
      if (!item.product_id) continue;
      const inv = invMap.get(item.product_id);
      upserts.push({
        id: inv ? inv.id : undefined,
        product_id: item.product_id,
        owner_type: 'BRANCH',
        owner_id: order.branch_id,
        quantity: inv ? inv.quantity + item.quantity : item.quantity,
      });
    }

    if (upserts.length > 0) {
      await supabase.from('inventory').upsert(upserts);
    }
  }

  await supabase.from('orders').update({
    status: 'RECEIVED',
    received_at: new Date().toISOString(),
    received_by_user_id: authUser.id,
  }).eq('id', id);

  await supabase.from('order_status_history').insert({
    order_id: id,
    from_status: 'SENT',
    to_status: 'RECEIVED',
    changed_by: authUser.id,
    user_name: `${authUser.first_name} ${authUser.last_name}`,
  });

  const { data: updated } = await supabase.from('orders').select('*').eq('id', id).single();
  return updated;
}

// â”€â”€ C A R T S â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/** Zwraca aktywne koszyki uĹĽytkownika; przy braku sesji zwraca []. */
export async function getActiveCartsAction() {
  const authUser = await requireAuthSession();

  const { data } = await supabase
    .from('carts')
    .select('*, items:cart_items(*, product:products(*)), shop:shops(*)')
    .eq('user_id', authUser.id)
    .eq('status', 'ACTIVE')
    .order('created_at', { ascending: false });

  return data || [];
}

export async function getCartAction(id: string) {
  await requireAuth();

  const { data } = await supabase
    .from('carts')
    .select('*, items:cart_items(*, product:products(*)), shop:shops(*)')
    .eq('id', id)
    .single();

  return data;
}

export async function createCartAction(branch_id: string, shop_id: string) {
  const authUser = await requireAuth();

  const existing = await supabase
    .from('carts')
    .select('id')
    .eq('user_id', authUser.id)
    .eq('branch_id', branch_id)
    .eq('shop_id', shop_id)
    .eq('status', 'ACTIVE')
    .maybeSingle();

  if (existing.data) return { cart_id: existing.data.id };

  const cart_number = await generateCartNumber();
  const { data, error } = await supabase
    .from('carts')
    .insert({
      cart_number,
      user_id: authUser.id,
      branch_id,
      shop_id,
      status: 'ACTIVE',
      delivery_method: 'COURIER',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { cart_id: data.id };
}

export async function updateCartItemAction(id: string, product_id: string, quantity: number, action: 'add_item' | 'update_quantity' | 'remove_item') {
  await requireAuth();

  if (action === 'add_item') {
    const existing = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', id)
      .eq('product_id', product_id)
      .maybeSingle();

    if (existing.data) {
      await supabase
        .from('cart_items')
        .update({ quantity: existing.data.quantity + (quantity || 1) })
        .eq('id', existing.data.id);
    } else {
      await supabase.from('cart_items').insert({ cart_id: id, product_id, quantity: quantity || 1 });
    }
  } else if (action === 'update_quantity') {
    if (quantity <= 0) {
      await supabase.from('cart_items').delete().eq('cart_id', id).eq('product_id', product_id);
    } else {
      await supabase.from('cart_items').update({ quantity }).eq('cart_id', id).eq('product_id', product_id);
    }
  } else if (action === 'remove_item') {
    await supabase.from('cart_items').delete().eq('cart_id', id).eq('product_id', product_id);
  }

  const { data } = await supabase
    .from('carts')
    .select('*, items:cart_items(*, product:products(*)), shop:shops(*)')
    .eq('id', id)
    .single();

  return data;
}

export async function updateCartDeliveryAction(id: string, delivery_method?: string, payment_method?: string) {
  await requireAuth();

  if (delivery_method !== undefined) {
    await supabase.from('carts').update({ delivery_method }).eq('id', id);
  }
  if (payment_method !== undefined) {
    await supabase.from('carts').update({ payment_method: payment_method || null }).eq('id', id);
  }

  const { data } = await supabase
    .from('carts')
    .select('*, items:cart_items(*, product:products(*)), shop:shops(*)')
    .eq('id', id)
    .single();

  return data;
}

export async function deleteCartAction(id: string) {
  await requireAuth();
  const { error } = await supabase.from('carts').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { success: true };
}
