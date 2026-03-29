'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabase } from '@/lib/supabase';

// Typy (współdzielone)
export interface PartnerTag {
  id: string;
  name: string;
  color: string;
  branch_id: string;
}

export interface PartnerDriver {
  id: string;
  full_name: string;
  phone: string | null;
  partner_company_id: string;
}

export interface PartnerCompany {
  id: string;
  nip: string | null;
  name: string;
  street: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  tags: { tag: PartnerTag }[];
  drivers?: PartnerDriver[];
}

// ── Tagi ─────────────────────────────────────────

export async function getPartnerTagsAction(branchId: string): Promise<PartnerTag[]> {
  await requireAuth();
  
  const { data, error } = await supabase
    .from('partner_tags')
    .select('*')
    .eq('branch_id', branchId)
    .order('name');

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addPartnerTagAction(data: { name: string; color: string; branch_id: string; company_id: string }) {
  await requireAuth();
  if (!data.name.trim()) throw new Error('Nazwa jest wymagana');

  const { data: inserted, error } = await supabase
    .from('partner_tags')
    .insert({ name: data.name.trim(), color: data.color, branch_id: data.branch_id, company_id: data.company_id })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted;
}

export async function updatePartnerTagAction(tagId: string, data: { name: string; color: string }) {
  await requireAuth();
  if (!data.name.trim()) throw new Error('Nazwa jest wymagana');

  const { data: updated, error } = await supabase
    .from('partner_tags')
    .update({ name: data.name.trim(), color: data.color })
    .eq('id', tagId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return updated;
}

export async function deletePartnerTagAction(tagId: string) {
  await requireAuth();
  const { error } = await supabase.from('partner_tags').delete().eq('id', tagId);
  if (error) throw new Error(error.message);
}

// ── Firmy ────────────────────────────────────────

export async function getPartnerCompaniesAction(branchId: string): Promise<PartnerCompany[]> {
  await requireAuth();

  const { data, error } = await supabase
    .from('partner_companies')
    .select('*, tags:partner_company_tags(tag:partner_tags(*))')
    .eq('branch_id', branchId)
    .order('name');

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getPartnerCompaniesPagedAction(options: {
  branchId: string;
  search?: string;
  tagId?: string;
  city?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ data: PartnerCompany[]; total: number; page: number; pageSize: number }> {
  await requireAuth();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const search = options.search?.trim();
  let filteredCompanyIds: string[] | null = null;

  if (options.tagId) {
    const tagRes = await supabase
      .from('partner_company_tags')
      .select('partner_company_id')
      .eq('tag_id', options.tagId);
    if (tagRes.error) throw new Error(tagRes.error.message);
    filteredCompanyIds = (tagRes.data ?? []).map((r: { partner_company_id: string }) => r.partner_company_id);
    if (filteredCompanyIds.length === 0) {
      return { data: [], total: 0, page, pageSize };
    }
  }

  let query = supabase
    .from('partner_companies')
    .select('*, tags:partner_company_tags(tag:partner_tags(*))', { count: 'exact' })
    .eq('branch_id', options.branchId)
    .order('name')
    .range(from, to);

  if (options.city) query = query.eq('city', options.city);
  if (filteredCompanyIds) query = query.in('id', filteredCompanyIds);
  if (search) {
    const escaped = search.replace(/[%_]/g, '\\$&');
    query = query.or(`name.ilike.%${escaped}%,nip.ilike.%${escaped}%`);
  }

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);

  return { data: (data ?? []) as PartnerCompany[], total: count ?? 0, page, pageSize };
}

/** Jeden POST zamiast równoległych getPartnerTagsAction + getPartnerCompaniesAction. */
export async function getPartnerBranchPageDataAction(
  branchId: string,
  options?: { search?: string; tagId?: string; city?: string; page?: number; pageSize?: number }
) {
  const [tags, companies] = await Promise.all([
    getPartnerTagsAction(branchId),
    options
      ? getPartnerCompaniesPagedAction({
          branchId,
          search: options.search,
          tagId: options.tagId,
          city: options.city,
          page: options.page,
          pageSize: options.pageSize,
        })
      : getPartnerCompaniesPagedAction({ branchId }),
  ]);
  return { tags, companies: companies.data, total: companies.total, page: companies.page, pageSize: companies.pageSize };
}

export async function addPartnerCompanyAction(data: {
  name: string;
  nip?: string | null;
  street?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
  branch_id: string;
  company_id: string;
  tag_ids?: string[];
}) {
  await requireAuth();
  if (!data.name?.trim()) throw new Error('Nazwa jest wymagana');

  const { data: inserted, error } = await supabase
    .from('partner_companies')
    .insert({
      name: data.name.trim(),
      nip: data.nip || null,
      street: data.street || null,
      city: data.city || null,
      phone: data.phone || null,
      email: data.email || null,
      notes: data.notes || null,
      branch_id: data.branch_id,
      company_id: data.company_id,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (data.tag_ids?.length) {
    await supabase.from('partner_company_tags').insert(
      data.tag_ids.map((tag_id: string) => ({ partner_company_id: inserted.id, tag_id }))
    );
  }

  return inserted;
}

export async function deletePartnerCompanyAction(companyId: string) {
  await requireAuth();
  const { error } = await supabase.from('partner_companies').delete().eq('id', companyId);
  if (error) throw new Error(error.message);
}

// ── Kierowcy ─────────────────────────────────────

export async function getPartnerDriversAction(companyId: string): Promise<PartnerDriver[]> {
  await requireAuth();

  const { data, error } = await supabase
    .from('partner_drivers')
    .select('*')
    .eq('partner_company_id', companyId)
    .order('full_name');

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addPartnerDriverAction(data: {
  full_name: string;
  phone?: string | null;
  company_id: string; // branchCompanyId
  branch_id: string;
  partner_company_id: string; // partner company id
}) {
  await requireAuth();
  if (!data.full_name?.trim()) throw new Error('Imię i nazwisko wymagane');

  const { data: inserted, error } = await supabase
    .from('partner_drivers')
    .insert({
      full_name: data.full_name.trim(),
      phone: data.phone || null,
      partner_company_id: data.partner_company_id,
      company_id: data.company_id,
      branch_id: data.branch_id,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted;
}

export async function deletePartnerDriverAction(driverId: string) {
  await requireAuth();
  const { error } = await supabase.from('partner_drivers').delete().eq('id', driverId);
  if (error) throw new Error(error.message);
}
