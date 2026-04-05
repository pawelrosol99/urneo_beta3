'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

export interface DocumentCategory {
  id: string;
  name: string;
  parent_id: string | null;
  created_at: string;
  children?: DocumentCategory[];
}

export interface DocumentTemplateLayer {
  id: string;
  type: 'text' | 'image';
  content?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  opacity?: number;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  src?: string;
  placeholderKey?: string;
}

export interface DocumentTemplateContent {
  layers: DocumentTemplateLayer[];
  width: number;
  height: number;
}

export interface DocumentTemplate {
  id: string;
  document_category_id: string;
  name: string;
  orientation: 'portrait' | 'landscape';
  content: DocumentTemplateContent;
  branch_id: string | null;
  shop_id: string | null;
  created_at: string;
  updated_at: string;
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
  ) ?? false;
}

/** Lista kategorii dokumentĂłw (globalne, drzewo). */
export async function getDocumentCategoriesAction(): Promise<DocumentCategory[]> {
  await requireAuth();
  const { data, error } = await supabase
    .from('document_categories')
    .select('*')
    .order('name');
  if (error) throw new Error(error.message);
  const flat = (data ?? []) as DocumentCategory[];
  const byParent = new Map<string | null, DocumentCategory[]>();
  byParent.set(null, []);
  flat.forEach((c) => {
    const key = c.parent_id ?? null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push({ ...c, children: [] });
  });
  function build(parentId: string | null): DocumentCategory[] {
    const list = byParent.get(parentId) ?? [];
    return list
      .map((c) => ({ ...c, children: build(c.id) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pl'));
  }
  return build(null);
}

/** Dodaj kategoriÄ™ (super admin). */
export async function addDocumentCategoryAction(data: { name: string; parent_id?: string | null }): Promise<DocumentCategory> {
  const authUser = await requireAuth();
  if (authUser.global_role !== 'SUPERADMIN') throw new Error('Tylko Super Admin moĹĽe dodawaÄ‡ kategorie dokumentĂłw');
  if (!data.name?.trim()) throw new Error('Nazwa kategorii jest wymagana');
  const { data: inserted, error } = await supabase
    .from('document_categories')
    .insert({ name: data.name.trim(), parent_id: data.parent_id ?? null })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return inserted as DocumentCategory;
}

/** UsuĹ„ kategoriÄ™ (super admin). */
export async function deleteDocumentCategoryAction(id: string): Promise<void> {
  const authUser = await requireAuth();
  if (authUser.global_role !== 'SUPERADMIN') throw new Error('Tylko Super Admin moĹĽe usuwaÄ‡ kategorie dokumentĂłw');
  const { error } = await supabase.from('document_categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Szablony w danej kategorii (globalne + dla oddziaĹ‚u lub sklepu). */
export async function getDocumentTemplatesAction(
  documentCategoryId: string,
  options: { branchId?: string | null; shopId?: string | null; page?: number; pageSize?: number }
): Promise<{ data: DocumentTemplate[]; total: number; page: number; pageSize: number }> {
  await requireAuth();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('document_templates')
    .select('*', { count: 'exact' })
    .eq('document_category_id', documentCategoryId)
    .order('updated_at', { ascending: false })
    .range(from, to);

  if (options.branchId != null) {
    query = query.or(`branch_id.eq.${options.branchId},and(branch_id.is.null,shop_id.is.null)`);
  } else if (options.shopId != null) {
    query = query.or(`shop_id.eq.${options.shopId},and(shop_id.is.null,branch_id.is.null)`);
  } else {
    query = query.is('branch_id', null).is('shop_id', null);
  }

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);
  return { data: (data ?? []) as DocumentTemplate[], total: count ?? 0, page, pageSize };
}

/** UtwĂłrz wzĂłr dokumentu. */
export async function createDocumentTemplateAction(data: {
  document_category_id: string;
  name: string;
  orientation: 'portrait' | 'landscape';
  content: DocumentTemplateContent;
  branch_id?: string | null;
  shop_id?: string | null;
}): Promise<DocumentTemplate> {
  const authUser = await requireAuth();
  const now = new Date().toISOString();
  const insert = {
    document_category_id: data.document_category_id,
    name: data.name.trim(),
    orientation: data.orientation,
    content: data.content as unknown as Record<string, unknown>,
    branch_id: data.branch_id ?? null,
    shop_id: data.shop_id ?? null,
    updated_at: now,
  };
  const { data: row, error } = await supabase.from('document_templates').insert(insert).select().single();
  if (error) throw new Error(error.message);
  return row as DocumentTemplate;
}

/** Aktualizuj wzĂłr dokumentu. */
export async function updateDocumentTemplateAction(
  id: string,
  data: { name?: string; orientation?: 'portrait' | 'landscape'; content?: DocumentTemplateContent }
): Promise<DocumentTemplate> {
  await requireAuth();
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (data.name !== undefined) updates.name = data.name.trim();
  if (data.orientation !== undefined) updates.orientation = data.orientation;
  if (data.content !== undefined) updates.content = data.content as unknown as Record<string, unknown>;
  const { data: row, error } = await supabase.from('document_templates').update(updates).eq('id', id).select().single();
  if (error) throw new Error(error.message);
  return row as DocumentTemplate;
}

/** UsuĹ„ wzĂłr dokumentu. */
export async function deleteDocumentTemplateAction(id: string): Promise<void> {
  await requireAuth();
  const { error } = await supabase.from('document_templates').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
