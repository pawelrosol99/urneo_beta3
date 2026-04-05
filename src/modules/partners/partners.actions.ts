'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

// Typy (wspĂłĹ‚dzielone)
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
  is_urneo_user?: boolean;
}

// â”€â”€ Tagi â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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

// â”€â”€ Firmy â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export async function getPartnerCompaniesAction(branchId: string): Promise<PartnerCompany[]> {
  await requireAuth();

  const { data, error } = await supabase
    .from('partner_companies')
    .select('*, tags:partner_company_tags(tag:partner_tags(*))')
    .eq('branch_id', branchId)
    .order('name');

  if (error) throw new Error(error.message);
  const companies = data ?? [];

  // Check which companies are Urneo users by NIP
  const nips = companies.map((c: any) => c.nip).filter(Boolean) as string[];
  if (nips.length > 0) {
    const [branchesRes, shopsRes] = await Promise.all([
      supabase.from('branches').select('nip').in('nip', nips),
      supabase.from('shops').select('nip').in('nip', nips)
    ]);

    const ourNips = new Set([
      ...(branchesRes.data?.map((b: any) => b.nip) ?? []),
      ...(shopsRes.data?.map((s: any) => s.nip) ?? [])
    ]);

    return companies.map((c: any) => ({
      ...c,
      is_urneo_user: c.nip ? ourNips.has(c.nip) : false
    }));
  }

  return companies;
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
    const { data: tagLinks } = await supabase
      .from('partner_company_tags')
      .select('partner_company_id')
      .eq('tag_id', options.tagId);
    filteredCompanyIds = tagLinks?.map((l: any) => l.partner_company_id) ?? [];
  }

  let query = supabase
    .from('partner_companies')
    .select('*, tags:partner_company_tags(tag:partner_tags(*))', { count: 'exact' })
    .eq('branch_id', options.branchId);

  if (search) query = query.ilike('name', `%${search}%`);
  if (options.city) query = query.eq('city', options.city);
  if (filteredCompanyIds) query = query.in('id', filteredCompanyIds);
  
  const { data, count, error } = await query
    .order('name')
    .range(from, to);

  if (error) throw new Error(error.message);
  const companies = (data ?? []) as any[];

  // Check which companies are Urneo users by NIP
  const nips = companies.map((c: any) => c.nip).filter(Boolean) as string[];
  if (nips.length > 0) {
    const [branchesRes, shopsRes] = await Promise.all([
      supabase.from('branches').select('nip').in('nip', nips),
      supabase.from('shops').select('nip').in('nip', nips)
    ]);
    const ourNips = new Set([
      ...(branchesRes.data?.map((b: any) => b.nip) ?? []),
      ...(shopsRes.data?.map((s: any) => s.nip) ?? [])
    ]);
    companies.forEach((c: any) => {
      c.is_urneo_user = c.nip ? ourNips.has(c.nip) : false;
    });
  }

  return {
    data: companies as PartnerCompany[],
    total: count ?? 0,
    page,
    pageSize
  };
}

/** Jeden POST zamiast rĂłwnolegĹ‚ych getPartnerTagsAction + getPartnerCompaniesAction. */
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

export async function updatePartnerCompanyAction(
  companyId: string,
  data: {
    name: string;
    nip?: string | null;
    street?: string | null;
    city?: string | null;
    phone?: string | null;
    email?: string | null;
    notes?: string | null;
    tag_ids?: string[];
  }
) {
  await requireAuth();
  if (!data.name?.trim()) throw new Error('Nazwa jest wymagana');

  const { data: updated, error } = await supabase
    .from('partner_companies')
    .update({
      name: data.name.trim(),
      nip: data.nip || null,
      street: data.street || null,
      city: data.city || null,
      phone: data.phone || null,
      email: data.email || null,
      notes: data.notes || null,
    })
    .eq('id', companyId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (data.tag_ids !== undefined) {
    // Refresh tags
    await supabase.from('partner_company_tags').delete().eq('partner_company_id', companyId);
    if (data.tag_ids.length > 0) {
      await supabase.from('partner_company_tags').insert(
        data.tag_ids.map((tag_id: string) => ({ partner_company_id: companyId, tag_id }))
      );
    }
  }

  return updated;
}

export async function deletePartnerCompanyAction(companyId: string) {
  await requireAuth();
  const { error } = await supabase.from('partner_companies').delete().eq('id', companyId);
  if (error) throw new Error(error.message);
}

// â”€â”€ Kierowcy â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
  if (!data.full_name?.trim()) throw new Error('ImiÄ™ i nazwisko wymagane');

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
