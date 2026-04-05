'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

export interface NoticeCategory {
  id: string;
  name: string;
  created_at: string;
}

export interface NoticeSubcategory {
  id: string;
  category_id: string;
  name: string;
  created_at: string;
}

export interface Notice {
  id: string;
  user_id: string;
  category_id: string;
  subcategory_id: string;
  title: string;
  description: string;
  price: number | null;
  email: string;
  phone: string | null;
  city: string | null;
  image_url: string | null;
  notice_number: string;
  created_at: string;
  users?: {
    first_name: string;
    last_name: string;
  };
  notice_categories?: {
    name: string;
  };
  notice_subcategories?: {
    name: string;
  };
}

async function requireSuperAdmin() {
  const user = await requireAuth();
  if (user.global_role !== 'SUPERADMIN') throw new Error('Brak uprawnieĹ„');
  return user;
}

// ======================== CATEGORIES ========================

export async function getNoticeCategoriesAction(): Promise<NoticeCategory[]> {
  const { data, error } = await supabase.from('notice_categories').select('*').order('name');
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addNoticeCategoryAction(name: string) {
  await requireSuperAdmin();
  if (!name.trim()) throw new Error('Nazwa wymagana');
  const { data, error } = await supabase.from('notice_categories').insert({ name: name.trim() }).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateNoticeCategoryAction(id: string, name: string) {
  await requireSuperAdmin();
  if (!name.trim()) throw new Error('Nazwa wymagana');
  const { data, error } = await supabase.from('notice_categories').update({ name: name.trim() }).eq('id', id).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteNoticeCategoryAction(id: string) {
  await requireSuperAdmin();
  const { error } = await supabase.from('notice_categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ======================== SUBCATEGORIES ========================

export async function getNoticeSubcategoriesAction(categoryId?: string): Promise<NoticeSubcategory[]> {
  let query = supabase.from('notice_subcategories').select('*');
  if (categoryId) query = query.eq('category_id', categoryId);
  const { data, error } = await query.order('name');
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addNoticeSubcategoryAction(categoryId: string, name: string) {
  await requireSuperAdmin();
  if (!name.trim()) throw new Error('Nazwa wymagana');
  const { data, error } = await supabase.from('notice_subcategories').insert({ category_id: categoryId, name: name.trim() }).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateNoticeSubcategoryAction(id: string, name: string) {
  await requireSuperAdmin();
  if (!name.trim()) throw new Error('Nazwa wymagana');
  const { data, error } = await supabase.from('notice_subcategories').update({ name: name.trim() }).eq('id', id).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteNoticeSubcategoryAction(id: string) {
  await requireSuperAdmin();
  const { error } = await supabase.from('notice_subcategories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ======================== NOTICES ========================

export async function getNoticesAction(filters?: { categoryId?: string; subcategoryId?: string; query?: string }): Promise<Notice[]> {
  let query = supabase
    .from('notices')
    .select('*, users(first_name, last_name), notice_categories(name), notice_subcategories(name)')
    .order('created_at', { ascending: false });

  if (filters?.categoryId) query = query.eq('category_id', filters.categoryId);
  if (filters?.subcategoryId) query = query.eq('subcategory_id', filters.subcategoryId);
  if (filters?.query) {
    query = query.ilike('title', `%${filters.query}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getNoticeAction(id: string): Promise<Notice> {
  const { data, error } = await supabase
    .from('notices')
    .select('*, users(first_name, last_name), notice_categories(name), notice_subcategories(name)')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function addNoticeAction(formData: FormData) {
  const user = await requireAuth();

  const title = formData.get('title') as string;
  const description = formData.get('description') as string;
  const category_id = formData.get('category_id') as string;
  const subcategory_id = formData.get('subcategory_id') as string;
  const priceRaw = formData.get('price') as string;
  const email = formData.get('email') as string;
  const phone = formData.get('phone') as string;
  const city = formData.get('city') as string | null;

  if (!title || !description || !category_id || !subcategory_id || !email) {
    throw new Error('BrakujÄ…ce pola');
  }

  const price = priceRaw ? parseFloat(priceRaw) : null;
  const image_url = formData.get('image_url') as string | null;

  const { data, error } = await supabase.from('notices').insert({
    user_id: user.id,
    category_id,
    subcategory_id,
    title,
    description,
    price,
    email,
    phone: phone || null,
    city: city || null,
    image_url: image_url || null,
  }).select().single();

  if (error) throw new Error(error.message);
  return data;
}
