import { supabaseAdmin as supabase } from './supabase';

function randomFiveDigits(): string {
  return String(Math.floor(10000 + Math.random() * 90000));
}

export async function generateUserNumber(): Promise<string> {
  let attempts = 0;
  while (attempts < 20) {
    const num = `U-${randomFiveDigits()}`;
    const { data } = await supabase
      .from('users')
      .select('id')
      .eq('user_number', num)
      .maybeSingle();
    if (!data) return num;
    attempts++;
  }
  throw new Error('Could not generate unique user number');
}

export async function generateCompanyNumber(): Promise<string> {
  let attempts = 0;
  while (attempts < 20) {
    const num = `F-${randomFiveDigits()}`;
    const { data } = await supabase
      .from('companies')
      .select('id')
      .eq('company_number', num)
      .maybeSingle();
    if (!data) return num;
    attempts++;
  }
  throw new Error('Could not generate unique company number');
}

export async function generateBranchNumber(companyNumber: string, companyId: string): Promise<string> {
  const { count } = await supabase
    .from('branches')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId);
  const seq = (count ?? 0) + 1;
  return `${companyNumber}/${seq}`;
}

export async function generateShopNumber(): Promise<string> {
  let attempts = 0;
  while (attempts < 20) {
    const num = `S-${randomFiveDigits()}`;
    const { data } = await supabase
      .from('shops')
      .select('id')
      .eq('shop_number', num)
      .maybeSingle();
    if (!data) return num;
    attempts++;
  }
  throw new Error('Could not generate unique shop number');
}

export async function generateProductNumber(): Promise<string> {
  let attempts = 0;
  while (attempts < 20) {
    const num = `P-${randomFiveDigits()}`;
    const { data } = await supabase
      .from('products')
      .select('id')
      .eq('product_number', num)
      .maybeSingle();
    if (!data) return num;
    attempts++;
  }
  throw new Error('Could not generate unique product number');
}

export async function generateCartNumber(): Promise<string> {
  let attempts = 0;
  while (attempts < 20) {
    const num = `C-${randomFiveDigits()}`;
    const { data } = await supabase
      .from('carts')
      .select('id')
      .eq('cart_number', num)
      .maybeSingle();
    if (!data) return num;
    attempts++;
  }
  throw new Error('Could not generate unique cart number');
}

export async function generateOrderNumber(): Promise<string> {
  let attempts = 0;
  while (attempts < 20) {
    const num = `ORD-${randomFiveDigits()}`;
    const { data } = await supabase
      .from('orders')
      .select('id')
      .eq('order_number', num)
      .maybeSingle();
    if (!data) return num;
    attempts++;
  }
  throw new Error('Could not generate unique order number');
}

export async function generateServiceNumber(): Promise<string> {
  let attempts = 0;
  while (attempts < 20) {
    const num = `USL-${randomFiveDigits()}`;
    const { data } = await supabase
      .from('products')
      .select('id')
      .eq('product_number', num)
      .maybeSingle();
    if (!data) return num;
    attempts++;
  }
  throw new Error('Could not generate unique service number');
}
