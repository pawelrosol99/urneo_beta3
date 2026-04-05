import { supabaseAdmin as supabase } from '@/lib/supabase';
import { generateCompanyNumber, generateBranchNumber } from '@/lib/numbers';
import type { SubscriptionType } from '@/types';

export async function createCompany(data: {
  nip: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
  subscription: SubscriptionType;
  createdByUserId: string;
}) {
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
    })
    .select()
    .single();

  if (companyError) throw new Error(companyError.message);

  await supabase
    .from('companies')
    .update({ created_by_user_id: data.createdByUserId })
    .eq('id', company.id);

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
    })
    .select()
    .single();

  if (branchError) throw new Error(branchError.message);

  const { error: companyRoleError } = await supabase
    .from('user_company_roles')
    .insert({
      user_id: data.createdByUserId,
      company_id: company.id,
      branch_id: null,
      role: 'ADMIN',
    });
  if (companyRoleError) throw new Error(companyRoleError.message);

  const { error: branchRoleError } = await supabase
    .from('user_company_roles')
    .insert({
      user_id: data.createdByUserId,
      company_id: company.id,
      branch_id: branch.id,
      role: 'ADMIN',
    });
  if (branchRoleError) throw new Error(branchRoleError.message);

  const { error: userUpdateError } = await supabase
    .from('users')
    .update({ company_id: company.id, branch_id: branch.id })
    .eq('id', data.createdByUserId);

  if (userUpdateError) throw new Error(userUpdateError.message);

  return { company, branch };
}

export async function getCompanyWithBranchesAndUsers(companyId: string) {
  const { data: company } = await supabase
    .from('companies')
    .select('*')
    .eq('id', companyId)
    .single();

  const { data: branches } = await supabase
    .from('branches')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: true });

  const { data: roles } = await supabase
    .from('user_company_roles')
    .select('id, user_id, company_id, branch_id, role, user:users!user_company_roles_user_id_fkey(id, user_number, first_name, last_name, email, photo_url)')
    .eq('company_id', companyId);

  const { data: companyUsers } = await supabase
    .from('users')
    .select('id, user_number, first_name, last_name, email, photo_url')
    .eq('company_id', companyId);

  const { data: companyRow } = await supabase
    .from('companies')
    .select('created_by_user_id')
    .eq('id', companyId)
    .single();

  let creatorId = companyRow?.created_by_user_id ?? null;
  if (!creatorId && (companyUsers?.length ?? 0) > 0) {
    creatorId = companyUsers![0].id;
  }
  const { data: creator } = creatorId
    ? await supabase
        .from('users')
        .select('id, user_number, first_name, last_name, email, photo_url')
        .eq('id', creatorId)
        .maybeSingle()
    : { data: null };

  const creatorRole = creator
    ? (roles || []).find((r: any) => r.user_id === creator.id && r.branch_id === null)
    : null;

  const companyRoleByUser = new Map<string, { role: string; roleRowId: string }>();
  const branchRolesByUser = new Map<string, { branch_id: string; branch_name: string; role: string; roleRowId: string }[]>();
  for (const r of roles ?? []) {
    const branch = (branches || []).find((b: any) => b.id === r.branch_id);
    if (r.branch_id) {
      const arr = branchRolesByUser.get(r.user_id) ?? [];
      arr.push({ branch_id: r.branch_id, branch_name: branch?.name ?? '', role: r.role, roleRowId: r.id });
      branchRolesByUser.set(r.user_id, arr);
    } else {
      companyRoleByUser.set(r.user_id, { role: r.role, roleRowId: r.id });
    }
  }

  const companyEmployees = (companyUsers ?? []).map((u: any) => ({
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
    branches: branches || [],
    roles: roles || [],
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
