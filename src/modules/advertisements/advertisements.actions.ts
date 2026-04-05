'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { supabaseAdmin } from '@/lib/supabase';

async function requireSuperAdmin() {
  const authUser = await requireAuth();
  if (authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Brak uprawnieĹ„. Funkcja dostÄ™pna tylko dla SUPERADMIN.');
  }
}

export type AdCarouselItem = {
  product_id: string;
  name: string;
  photo_url: string | null;
  sale_price: number | null;
  promo_description: string | null;
  shop_id: string;
  shop_name: string;
  shop_number: string;
  frequency: number;
};

type ProductRow = {
  id: string;
  name: string;
  photo_url: string | null;
  sale_price: number | null;
};

type LineRow = {
  promo_description: string | null;
  frequency: number;
  ends_at: string | null;
  product: ProductRow | ProductRow[] | null;
};

type ShopRow = { name: string; shop_number: string } | { name: string; shop_number: string }[] | null;

type AdWithLines = {
  id: string;
  shop_id: string;
  shop: ShopRow;
  shop_advertisement_products: LineRow[] | null;
};

function one<T>(v: T | T[] | null | undefined): T | null {
  if (v == null) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

/**
 * Produkty z aktywnych kampanii â€” karuzela w panelu oddziaĹ‚u (zakĹ‚adka Sklepy).
 * @param shopIds â€” jeĹ›li podane i niepuste, tylko kampanie przypisane do tych sklepĂłw (np. sklepy oddziaĹ‚u).
 */
export async function getActiveAdvertisementCarouselAction(shopIds?: string[]): Promise<AdCarouselItem[]> {
  await requireAuth();

  if (shopIds && shopIds.length === 0) return [];

  const nowIso = new Date().toISOString();

  let query = supabase
    .from('shop_advertisements')
    .select(
      `
      id,
      shop_id,
      shop:shops(name, shop_number),
      shop_advertisement_products(
        promo_description,
        frequency,
        ends_at,
        product:products(id, name, photo_url, sale_price)
      )
    `
    )
    .eq('is_active', true)
    .lte('starts_at', nowIso)
    .gte('ends_at', nowIso);

  if (shopIds && shopIds.length > 0) {
    query = query.in('shop_id', shopIds);
  }

  const { data: ads, error } = await query;

  if (error) throw new Error(error.message);

  const out: AdCarouselItem[] = [];

  for (const raw of (ads ?? []) as AdWithLines[]) {
    const shop = one(raw.shop);
    const shopName = shop?.name ?? 'Sklep';
    const shopNumber = shop?.shop_number ?? '';

    const lines = raw.shop_advertisement_products ?? [];
    for (const line of lines) {
      if (line.ends_at && line.ends_at < nowIso) continue;
      const product = one(line.product);
      if (!product?.id) continue;

      out.push({
        product_id: product.id,
        name: product.name,
        photo_url: product.photo_url,
        sale_price: product.sale_price != null ? Number(product.sale_price) : null,
        promo_description: line.promo_description,
        shop_id: raw.shop_id,
        shop_name: shopName,
        shop_number: shopNumber,
        frequency: line.frequency ?? 0,
      });
    }
  }

  out.sort((a, b) => a.frequency - b.frequency || a.name.localeCompare(b.name));
  return out;
}

export type AdminAdCampaignRow = {
  id: string;
  ad_number: number;
  shop_id: string;
  name: string | null;
  is_active: boolean;
  starts_at: string;
  ends_at: string;
  created_at: string;
  shop: { name: string; shop_number: string } | null | undefined;
  shop_advertisement_products: { id: string }[] | null;
};

export async function listAdvertisementCampaignsAdminAction(): Promise<AdminAdCampaignRow[]> {
  await requireSuperAdmin();

  const { data, error } = await supabaseAdmin
    .from('shop_advertisements')
    .select(
      `
      id,
      ad_number,
      shop_id,
      name,
      is_active,
      starts_at,
      ends_at,
      created_at,
      shop:shops(name, shop_number),
      shop_advertisement_products(id)
    `
    )
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as Array<
    Omit<AdminAdCampaignRow, 'shop'> & {
      shop: { name: string; shop_number: string } | { name: string; shop_number: string }[] | null;
    }
  >;

  return rows.map((row) => ({
    ...row,
    shop: one(row.shop as ShopRow) as { name: string; shop_number: string } | null,
  }));
}

export async function createAdvertisementCampaignAdminAction(payload: {
  shopId: string;
  name: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  items: { productId: string; promoDescription: string }[];
}) {
  await requireSuperAdmin();

  if (!payload.shopId) throw new Error('Wybierz sklep');
  if (!payload.name?.trim()) throw new Error('Podaj nazwÄ™ kampanii');
  if (!payload.startsAt || !payload.endsAt) throw new Error('UzupeĹ‚nij daty kampanii');
  if (new Date(payload.startsAt) >= new Date(payload.endsAt)) {
    throw new Error('Data zakoĹ„czenia musi byÄ‡ pĂłĹşniejsza niĹĽ start');
  }
  if (!payload.items?.length) throw new Error('Dodaj co najmniej jeden produkt');

  const uniqueByProduct = new Map<string, { productId: string; promoDescription: string }>();
  for (const item of payload.items) {
    uniqueByProduct.set(item.productId, item);
  }
  const uniqueItems = [...uniqueByProduct.values()];
  const productIds = [...uniqueByProduct.keys()];

  const { data: validProducts, error: vpErr } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('created_by_shop_id', payload.shopId)
    .in('id', productIds);

  if (vpErr) throw new Error(vpErr.message);
  if ((validProducts?.length ?? 0) !== productIds.length) {
    throw new Error('Wszystkie produkty muszÄ… naleĹĽeÄ‡ do magazynu wybranego sklepu');
  }

  // ad_number jest unikalny globalnie w tabeli (nie per sklep) â€” kolejny numer = max + 1.
  const { data: maxRow } = await supabaseAdmin
    .from('shop_advertisements')
    .select('ad_number')
    .order('ad_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  let ad_number = (maxRow?.ad_number ?? 0) + 1;
  let ad: { id: string } | null = null;
  let adErr: { message: string; code?: string } | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await supabaseAdmin
      .from('shop_advertisements')
      .insert({
        shop_id: payload.shopId,
        ad_number,
        name: payload.name.trim(),
        starts_at: payload.startsAt,
        ends_at: payload.endsAt,
        is_active: payload.isActive,
      })
      .select('id')
      .single();
    ad = res.data;
    adErr = res.error;
    if (!adErr && ad) break;
    if (res.error?.code === '23505' && attempt < 4) {
      const { data: again } = await supabaseAdmin
        .from('shop_advertisements')
        .select('ad_number')
        .order('ad_number', { ascending: false })
        .limit(1)
        .maybeSingle();
      ad_number = (again?.ad_number ?? 0) + 1;
      continue;
    }
    break;
  }

  if (adErr) throw new Error(adErr.message);
  if (!ad) throw new Error('Nie udaĹ‚o siÄ™ utworzyÄ‡ kampanii');

  // frequency: kolejnoĹ›Ä‡ w karuzeli â€” w bazie CHECK zwykle wymaga >= 1 (nie 0)
  const rows = uniqueItems.map((item, index) => ({
    advertisement_id: ad.id,
    product_id: item.productId,
    promo_description: item.promoDescription?.trim() || null,
    frequency: index + 1,
    ends_at: null as string | null,
  }));

  const { error: lineErr } = await supabaseAdmin.from('shop_advertisement_products').insert(rows);
  if (lineErr) throw new Error(lineErr.message);

  return { id: ad.id };
}

export async function setAdvertisementCampaignActiveAdminAction(id: string, isActive: boolean) {
  await requireSuperAdmin();
  const { error } = await supabaseAdmin.from('shop_advertisements').update({ is_active: isActive }).eq('id', id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteAdvertisementCampaignAdminAction(id: string) {
  await requireSuperAdmin();
  const { error: d1 } = await supabaseAdmin.from('shop_advertisement_products').delete().eq('advertisement_id', id);
  if (d1) throw new Error(d1.message);
  const { error: d2 } = await supabaseAdmin.from('shop_advertisements').delete().eq('id', id);
  if (d2) throw new Error(d2.message);
  return { ok: true };
}
