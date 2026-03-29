'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabase } from '@/lib/supabase';
import { generateCompanyNumber, generateBranchNumber } from '@/lib/numbers';
import type { SubscriptionType, CompanyRole } from '@/types';
import { revalidatePath } from 'next/cache';

export async function createCompanyAction(data: {
  nip: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
  subscription: SubscriptionType;
}) {
  const authUser = await requireAuth();

  if (!data.nip || !data.name || !data.street || !data.city || !data.email || !data.phone || !data.subscription) {
    throw new Error('All fields are required');
  }

  const company_number = await generateCompanyNumber();

  const { data: company, error: companyError } = await supabase
    .from('companies')
    .insert({
      company_number,
      nip: data.nip,
      name: data.name,
      street: data.street,
      city: data.city,
      email: data.email,
      phone: data.phone,
      subscription: data.subscription,
      created_by_user_id: authUser.id
    })
    .select()
    .single();

  if (companyError) throw new Error(companyError.message);

  const branch_number = await generateBranchNumber(company_number, company.id);

  const { data: branch, error: branchError } = await supabase
    .from('branches')
    .insert({
      branch_number,
      company_id: company.id,
      name: data.name,
      street: data.street,
      city: data.city,
      email: data.email,
      phone: data.phone,
      is_crematorium: data.subscription === 'KREMATORIUM'
    })
    .select()
    .single();

  if (branchError) throw new Error(branchError.message);

  const { error: companyRoleError } = await supabase
    .from('user_company_roles')
    .insert({
      user_id: authUser.id,
      company_id: company.id,
      branch_id: null,
      role: 'ADMIN',
    });
  if (companyRoleError) throw new Error(companyRoleError.message);

  const { error: branchRoleError } = await supabase
    .from('user_company_roles')
    .insert({
      user_id: authUser.id,
      company_id: company.id,
      branch_id: branch.id,
      role: 'ADMIN',
    });
  if (branchRoleError) throw new Error(branchRoleError.message);

  const { error: userUpdateError } = await supabase
    .from('users')
    .update({ company_id: company.id, branch_id: branch.id })
    .eq('id', authUser.id);

  if (userUpdateError) throw new Error(userUpdateError.message);

  return { company, branch };
}

export async function getCompanyAction(companyId: string) {
  const authUser = await requireAuth();

  const isAssigned = authUser.companyRoles.some((r: { company_id: string }) => r.company_id === companyId);
  if (!isAssigned && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }

  const [companyRes, branchesRes, rolesRes, companyUsersRes, companyRowRes] = await Promise.all([
    supabase.from('companies').select('*').eq('id', companyId).single(),
    supabase.from('branches').select('*').eq('company_id', companyId).order('created_at', { ascending: true }),
    supabase.from('user_company_roles').select('id, user_id, company_id, branch_id, role, user:users!user_company_roles_user_id_fkey(id, user_number, first_name, last_name, email, photo_url)').eq('company_id', companyId),
    supabase.from('users').select('id, user_number, first_name, last_name, email, photo_url').eq('company_id', companyId),
    supabase.from('companies').select('created_by_user_id').eq('id', companyId).single(),
  ]);

  const company = companyRes.data;
  const branches = branchesRes.data ?? [];
  const roles = rolesRes.data ?? [];
  const companyUsers = companyUsersRes.data ?? [];
  const companyRow = companyRowRes.data;

  const formattedRoles = (roles as { id: string; user_id: string; company_id: string; branch_id: string | null; role: string; user: unknown }[]).map((r) => ({
    ...r,
    user: Array.isArray(r.user) ? r.user[0] : r.user
  }));

  let creatorId = companyRow?.created_by_user_id ?? null;
  if (!creatorId && companyUsers.length > 0) {
    creatorId = companyUsers[0].id;
  }
  const { data: creator } = creatorId
    ? await supabase
        .from('users')
        .select('id, user_number, first_name, last_name, email, photo_url')
        .eq('id', creatorId)
        .maybeSingle()
    : { data: null };

  const creatorRole = creator
    ? (formattedRoles || []).find((r: { user_id: string; branch_id: string | null; role: string }) => r.user_id === creator.id && r.branch_id === null)
    : null;

  const companyRoleByUser = new Map<string, { role: CompanyRole; roleRowId: string }>();
  const branchRolesByUser = new Map<string, { branch_id: string; branch_name: string; role: CompanyRole; roleRowId: string }[]>();
  for (const r of formattedRoles ?? []) {
    const branch = (branches || []).find((b) => b.id === r.branch_id);
    if (r.branch_id) {
      const arr = branchRolesByUser.get(r.user_id) ?? [];
      arr.push({ branch_id: r.branch_id, branch_name: branch?.name ?? '', role: r.role as CompanyRole, roleRowId: r.id });
      branchRolesByUser.set(r.user_id, arr);
    } else {
      companyRoleByUser.set(r.user_id, { role: r.role as CompanyRole, roleRowId: r.id });
    }
  }

  const companyEmployees = (companyUsers ?? []).map((u) => ({
    user: {
      id: u.id,
      user_number: u.user_number,
      first_name: u.first_name,
      last_name: u.last_name,
      email: u.email,
      photo_url: u.photo_url ?? undefined,
    },
    companyRole: companyRoleByUser.get(u.id) ?? undefined,
    branchRoles: branchRolesByUser.get(u.id) ?? [],
  }));

  return {
    company,
    branches,
    roles: formattedRoles,
    companyEmployees,
    creator: creator
      ? {
          id: creator.id,
          user_number: creator.user_number,
          first_name: creator.first_name,
          last_name: creator.last_name,
          email: creator.email,
          photo_url: creator.photo_url ?? undefined,
          role: (creatorRole?.role as 'ADMIN' | 'WORKER') ?? 'ADMIN',
        }
      : null,
  };
}

export async function updateCompanyUserRoleAction(companyId: string, roleId: string, role: CompanyRole) {
  const authUser = await requireAuth();

  const isCompanyAdmin = authUser.global_role === 'SUPERADMIN' || 
    authUser.company_id === companyId || 
    authUser.companyRoles.some((r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === companyId && r.branch_id === null && r.role === 'ADMIN');

  if (!isCompanyAdmin) throw new Error('Forbidden');

  const { data: roleRow } = await supabase
    .from('user_company_roles')
    .select('id, company_id, branch_id, user_id')
    .eq('id', roleId)
    .single();

  if (!roleRow || roleRow.company_id !== companyId) throw new Error('Not found');
  if (roleRow.branch_id != null) throw new Error('Tylko rola na poziomie firmy może być zmieniona tutaj');
  if (role !== 'ADMIN' && role !== 'WORKER') throw new Error('role musi być ADMIN lub WORKER');

  const { data, error } = await supabase
    .from('user_company_roles')
    .update({ role })
    .eq('id', roleId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return data;
}
