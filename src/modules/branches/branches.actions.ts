'use server';

import { requireAuth, requireAuthSession } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { generateBranchNumber } from '@/lib/numbers';
import type { CompanyRole } from '@/types';
import { revalidatePath } from 'next/cache';

export async function getMyBranchesAction() {
  const authUser = await requireAuth();

  const branchIds = new Set<string>();
  const branchInfo = new Map<string, { name: string; number: string; company_id: string; is_crematorium: boolean; branch_type?: string }>();

  const userCompanyId = authUser.company_id;
  const companyIds = new Set<string>();
  if (userCompanyId) companyIds.add(userCompanyId);
  for (const r of authUser.companyRoles ?? []) {
    if (r.branch_id) {
      branchIds.add(r.branch_id);
      const br = r.branch as { name?: string; branch_number?: string; company_id?: string; is_crematorium?: boolean; branch_type?: string } | undefined;
      if (br?.name) branchInfo.set(r.branch_id, { name: br.name, number: br.branch_number ?? '', company_id: br.company_id ?? '', is_crematorium: br.is_crematorium ?? false, branch_type: br.branch_type });
    } else if (r.role === 'ADMIN' && r.company_id) {
      companyIds.add(r.company_id);
    }
  }

  if (companyIds.size > 0) {
    const { data: branches } = await supabase
      .from('branches')
      .select('id, name, branch_number, company_id, is_crematorium, branch_type')
      .in('company_id', Array.from(companyIds))
      .order('created_at', { ascending: true });
    branches?.forEach((b: { id: string; name: string; branch_number?: string; company_id: string; is_crematorium: boolean; branch_type?: string }) => {
      branchIds.add(b.id);
      branchInfo.set(b.id, { name: b.name, number: b.branch_number ?? '', company_id: b.company_id ?? '', is_crematorium: b.is_crematorium ?? false, branch_type: b.branch_type });
    });
  }

  const branches = Array.from(branchIds).map((id) => {
    const info = branchInfo.get(id);
    return { id, name: info?.name || 'Oddział', number: info?.number || '', company_id: info?.company_id ?? '', is_crematorium: info?.is_crematorium ?? false, branch_type: info?.branch_type };
  });

  return branches;
}

export async function getBranchAction(id: string) {
  const authUser = await requireAuth();

  const companyCols =
    'id, company_number, nip, name, street, city, email, phone, subscription, created_at, updated_at';

  const [branchRes, shopsRes] = await Promise.all([
    supabase
      .from('branches')
      .select(`*, company:companies(${companyCols})`)
      .eq('id', id)
      .single(),
    supabase.from('shops').select('*').order('name'),
  ]);

  const branch = branchRes.data;
  const shops = shopsRes.data ?? [];

  if (!branch) throw new Error('Not found');

  if (authUser.global_role !== 'SUPERADMIN') {
    // Sprawdzamy uprawnienia z DB — JWT może być nieaktualny po rejestracji firmy
    const { data: roleCheck } = await supabase
      .from('user_company_roles')
      .select('id')
      .eq('user_id', authUser.id)
      .eq('company_id', branch.company_id)
      .limit(1)
      .maybeSingle();

    const isCompanyCreator = authUser.company_id === branch.company_id;
    if (!roleCheck && !isCompanyCreator) throw new Error('Forbidden');
  }

  return { branch, shops };
}

export async function createBranchAction(data: {
  company_id: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
}) {
  const authUser = await requireAuth();

  const role = authUser.companyRoles.find((r: { company_id: string; role: string }) => r.company_id === data.company_id && r.role === 'ADMIN');
  if (!role && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }

  const { data: company } = await supabase
    .from('companies')
    .select('company_number')
    .eq('id', data.company_id)
    .single();

  if (!company) throw new Error('Company not found');

  const branch_number = await generateBranchNumber(company.company_number, data.company_id);

  const { data: inserted, error } = await supabase
    .from('branches')
    .insert({
      branch_number,
      company_id: data.company_id,
      name: data.name,
      street: data.street,
      city: data.city,
      email: data.email,
      phone: data.phone
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return inserted;
}

export async function updateBranchUserRoleAction(
  branchId: string,
  roleId: string,
  data: {
    role?: CompanyRole;
    contract_start?: string | null;
    contract_end?: string | null;
    hourly_rate?: number | null;
    vacation_days_total?: number;
    vacation_days_used?: number;
    permissions?: any;
  }
) {
  const authUser = await requireAuth();

  const { data: branch } = await supabase
    .from('branches')
    .select('company_id')
    .eq('id', branchId)
    .single();
  if (!branch) throw new Error('Branch not found');

  const { data: roleRow } = await supabase
    .from('user_company_roles')
    .select('id, company_id, branch_id, user_id')
    .eq('id', roleId)
    .single();

  if (!roleRow || roleRow.company_id !== branch.company_id) throw new Error('Not found');

  const callerCompanyRole = authUser.companyRoles.find(
    (r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === branch.company_id && r.branch_id === null
  )?.role;
  const callerBranchRole = authUser.companyRoles.find(
    (r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === branch.company_id && r.branch_id === branchId
  )?.role;
  const isCompanyAdmin = callerCompanyRole === 'ADMIN' || authUser.company_id === branch.company_id;
  const isBranchAdmin = callerBranchRole === 'ADMIN' || isCompanyAdmin;

  const canEditThisRow = roleRow.branch_id === null
    ? isCompanyAdmin
    : isCompanyAdmin || (isBranchAdmin && roleRow.branch_id === branchId);
    
  if (!canEditThisRow && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }

  const patch: Record<string, unknown> = {};
  if (data.role !== undefined) patch.role = data.role;
  if (data.contract_start !== undefined) patch.contract_start = data.contract_start || null;
  if (data.contract_end !== undefined) patch.contract_end = data.contract_end || null;
  if (data.hourly_rate !== undefined) patch.hourly_rate = data.hourly_rate;
  if (data.vacation_days_total !== undefined) patch.vacation_days_total = data.vacation_days_total;
  if (data.vacation_days_used !== undefined) patch.vacation_days_used = data.vacation_days_used;
  if (data.permissions !== undefined) patch.permissions = data.permissions;

  const { data: updated, error } = await supabase
    .from('user_company_roles')
    .update(patch)
    .eq('id', roleId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return updated;
}

export async function removeBranchUserAction(branchId: string, roleId: string) {
  const authUser = await requireAuth();

  const { data: branch } = await supabase
    .from('branches')
    .select('company_id')
    .eq('id', branchId)
    .single();
  if (!branch) throw new Error('Branch not found');

  const { data: roleRow } = await supabase
    .from('user_company_roles')
    .select('id, company_id, branch_id, user_id')
    .eq('id', roleId)
    .single();

  if (!roleRow || roleRow.company_id !== branch.company_id || roleRow.branch_id !== branchId) {
    throw new Error('Not found');
  }

  const callerCompanyRole = authUser.companyRoles.find(
    (r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === branch.company_id && r.branch_id === null
  )?.role;
  const callerBranchRole = authUser.companyRoles.find(
    (r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === branch.company_id && r.branch_id === branchId
  )?.role;
  const isCompanyAdmin = callerCompanyRole === 'ADMIN' || authUser.company_id === branch.company_id;
  const isBranchAdmin = callerBranchRole === 'ADMIN' || isCompanyAdmin;
  
  if (!isCompanyAdmin && !isBranchAdmin && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }

  const { error: deleteError } = await supabase
    .from('user_company_roles')
    .delete()
    .eq('id', roleId);

  if (deleteError) throw new Error(deleteError.message);

  const { data: userRow } = await supabase
    .from('users')
    .select('branch_id')
    .eq('id', roleRow.user_id)
    .single();
    
  if (userRow?.branch_id === branchId) {
    await supabase
      .from('users')
      .update({ branch_id: null })
      .eq('id', roleRow.user_id);
  }

  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function assignBranchUserAction(branchId: string, userId: string, role: string, companyId: string) {
  const authUser = await requireAuth();

  const callerCompanyRole = authUser.companyRoles.find(
    (r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === companyId && r.branch_id === null
  )?.role;
  const callerBranchRole = authUser.companyRoles.find(
    (r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === companyId && r.branch_id === branchId
  )?.role;
  const isCompanyAdmin = callerCompanyRole === 'ADMIN' || authUser.company_id === companyId;
  const isBranchAdmin = callerBranchRole === 'ADMIN' || isCompanyAdmin;

  if (!isCompanyAdmin && !isBranchAdmin && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }

  const { data: existing } = await supabase
    .from('user_company_roles')
    .select('id')
    .eq('user_id', userId)
    .eq('company_id', companyId)
    .eq('branch_id', branchId)
    .maybeSingle();

  if (existing) throw new Error('UĹĽytkownik ma juĹĽ rolÄ™ w tym oddziale');

  const { data, error } = await supabase
    .from('user_company_roles')
    .insert({
      user_id: userId,
      company_id: companyId,
      branch_id: branchId,
      role,
      added_by_user_id: authUser.id,
      added_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  const { data: userRow } = await supabase
    .from('users')
    .select('branch_id')
    .eq('id', userId)
    .single();
    
  if (!userRow?.branch_id) {
    await supabase
      .from('users')
      .update({ branch_id: branchId })
      .eq('id', userId);
  }

  revalidatePath('/', 'layout');
  return data;
}

export async function getBranchDashboardStatsAction(branchId: string) {
  await requireAuthSession();

  const [shopsRes, employeesRes, ordersRes] = await Promise.all([
    supabase.from('shops').select('id', { count: 'exact', head: true }),
    supabase.from('user_company_roles').select('id', { count: 'exact', head: true }).eq('branch_id', branchId),
    supabase.from('orders').select('id', { count: 'exact', head: true }).eq('branch_id', branchId).in('status', ['WAITING', 'IN_PREPARATION', 'SENT'])
  ]);

  return {
    shopsCount: shopsRes.count || 0,
    employeesCount: employeesRes.count || 0,
    activeOrdersCount: ordersRes.count || 0,
  };
}

async function assertCanManageBranchSettings(authUser: Awaited<ReturnType<typeof requireAuth>>, branchId: string) {
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Branch not found');

  const callerCompanyRole = authUser.companyRoles.find(
    (r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === branch.company_id && r.branch_id === null
  )?.role;
  const callerBranchRole = authUser.companyRoles.find(
    (r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === branch.company_id && r.branch_id === branchId
  )?.role;
  const isCompanyAdmin = callerCompanyRole === 'ADMIN' || authUser.company_id === branch.company_id;
  const isBranchAdmin = callerBranchRole === 'ADMIN' || isCompanyAdmin;

  if (!isCompanyAdmin && !isBranchAdmin && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }
  return branch;
}

export async function updateBranchDetailsAction(branchId: string, data: {
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
}) {
  const authUser = await requireAuth();
  await assertCanManageBranchSettings(authUser, branchId);

  const name = data.name?.trim();
  if (!name) throw new Error('Nazwa oddziaĹ‚u jest wymagana');

  const { error } = await supabase
    .from('branches')
    .update({
      name,
      street: data.street?.trim() ?? '',
      city: data.city?.trim() ?? '',
      email: data.email?.trim() ?? '',
      phone: data.phone?.trim() ?? '',
      updated_at: new Date().toISOString(),
    })
    .eq('id', branchId);

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function updateBranchBillingCycleDayAction(branchId: string, day: number) {
  const authUser = await requireAuth();
  await assertCanManageBranchSettings(authUser, branchId);

  if (day < 1 || day > 31) throw new Error('NieprawidĹ‚owy dzieĹ„');

  const { error } = await supabase
    .from('branches')
    .update({ billing_cycle_start_day: day })
    .eq('id', branchId);

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function getBranchDocumentEditorSettingsAction(branchId: string) {
  const authUser = await requireAuth();
  await assertCanManageBranchSettings(authUser, branchId);
  const { data, error } = await supabase.from('branches').select('document_editor_settings').eq('id', branchId).single();
  if (error) throw new Error(error.message);
  return data?.document_editor_settings;
}

export async function updateBranchDocumentEditorSettingsAction(branchId: string, settings: any) {
  const authUser = await requireAuth();
  await assertCanManageBranchSettings(authUser, branchId);
  const { error } = await supabase.from('branches').update({ document_editor_settings: settings }).eq('id', branchId);
  if (error) throw new Error(error.message);
  return { ok: true };
}

