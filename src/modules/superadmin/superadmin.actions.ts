'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin } from '@/lib/supabase';

async function requireSuperAdmin() {
  const authUser = await requireAuth();
  if (authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Brak uprawnień. Funkcja dostępna tylko dla SUPERADMIN.');
  }
}

export async function getAllUsersAction() {
  await requireSuperAdmin();
  const { data, error } = await supabaseAdmin
    .from('users')
    .select(`
      id, user_number, email, first_name, last_name, phone, created_at, global_role, photo_url,
      companyRoles:user_company_roles!user_company_roles_user_id_fkey (
        id, role, branch_id,
        company:companies(id, name),
        branch:branches(id, name)
      ),
      shopRoles:user_shop_roles!user_shop_roles_user_id_fkey (
        id, role,
        shop:shops(id, name)
      )
    `)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getUserDetailAction(userId: string) {
  await requireSuperAdmin();
  const { data, error } = await supabaseAdmin
    .from('users')
    .select(`
      id, user_number, email, first_name, last_name, phone, birth_date, city,
      has_driving_license, global_role, photo_url, created_at, updated_at, company_id, branch_id,
      notification_preferences,
      companyRoles:user_company_roles!user_company_roles_user_id_fkey (
        id, role, branch_id, created_at,
        company:companies(id, name, company_number, nip, city),
        branch:branches(id, name, branch_number, city)
      ),
      shopRoles:user_shop_roles!user_shop_roles_user_id_fkey (
        id, role, created_at,
        shop:shops(id, name, shop_number)
      )
    `)
    .eq('id', userId)
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function getUserLoginHistoryAction(userId: string) {
  await requireSuperAdmin();
  const { data, error } = await supabaseAdmin
    .from('login_history')
    .select('id, ip_address, user_agent, status, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getUserPaySupplementsAction(userId: string) {
  await requireSuperAdmin();
  const { data, error } = await supabaseAdmin
    .from('user_pay_supplements')
    .select('id, amount, description, created_at, pay_supplement:pay_supplements(name, type)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getUserLeavesAction(userId: string) {
  await requireSuperAdmin();
  const { data, error } = await supabaseAdmin
    .from('leave_requests')
    .select('id, type, status, date_from, date_to, reason, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function updateUserByAdminAction(userId: string, payload: {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  birth_date?: string | null;
  city?: string | null;
  has_driving_license?: boolean;
  global_role?: string;
}) {
  await requireSuperAdmin();
  const { error } = await supabaseAdmin
    .from('users')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw new Error(error.message);
  return true;
}

export async function getAllCompaniesAction() {
  await requireSuperAdmin();
  const { data, error } = await supabaseAdmin
    .from('companies')
    .select(`
      id, company_number, nip, name, email, phone, city, street, subscription, created_at, created_by_user_id,
      branches (id, name, city, branch_number, is_crematorium),
      creator:users!companies_created_by_user_id_fkey(id, first_name, last_name, email),
      roles:user_company_roles (id, user_id, role, branch_id, user:users!user_company_roles_user_id_fkey(id, first_name, last_name, email, photo_url))
    `)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getUserWorkSessionsAction(userId: string) {
  await requireSuperAdmin();
  const { data, error } = await supabaseAdmin
    .from('work_sessions')
    .select(`id, started_at, ended_at, branch:branches(id, name, company:companies(id, name))`)
    .eq('user_id', userId)
    .order('started_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data || []).map((s: any) => ({
    ...s,
    company: s.branch?.company ?? null,
  }));
}

export async function getAllShopsAction() {
  await requireSuperAdmin();
  const { data, error } = await supabaseAdmin
    .from('shops')
    .select(`
      id, shop_number, nip, name, email, phone, city, street, created_at,
      roles:user_shop_roles (id, user_id, role, shop_id, user:users!user_shop_roles_user_id_fkey(id, first_name, last_name, email, photo_url))
    `)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function changeCompanySubscriptionAction(companyId: string, subscription: string) {
  await requireSuperAdmin();
  const { error } = await supabaseAdmin.from('companies').update({ subscription }).eq('id', companyId);
  if (error) throw new Error(error.message);
}

export async function changeBranchIsCrematoriumAction(branchId: string, is_crematorium: boolean) {
  await requireSuperAdmin();
  const { error } = await supabaseAdmin.from('branches').update({ is_crematorium }).eq('id', branchId);
  if (error) throw new Error(error.message);
}

export async function deleteUserByAdminAction(userId: string) {
  await requireSuperAdmin();
  // Wyzeruj FK przed usunięciem (zamiast kasowania wierszy, gdy relacja jest NOT NULL)
  await supabaseAdmin.from('cremations').update({ created_by_user_id: null } as any).eq('created_by_user_id', userId);
  // Usuń powiązania
  await supabaseAdmin.from('user_company_roles').delete().eq('user_id', userId);
  await supabaseAdmin.from('user_shop_roles').delete().eq('user_id', userId);
  await supabaseAdmin.from('notifications').delete().eq('user_id', userId);
  await supabaseAdmin.from('login_history').delete().eq('user_id', userId);
  const { error } = await supabaseAdmin.from('users').delete().eq('id', userId);
  if (error) throw new Error(error.message);
  return true;
}

export async function updateCompanySubscriptionAction2(companyId: string, payload: {
  subscription?: string;
  subscription_start_date?: string | null;
  subscription_end_date?: string | null;
  subscription_plan_id?: string | null;
}) {
  await requireSuperAdmin();
  const { error } = await supabaseAdmin.from('companies').update(payload).eq('id', companyId);
  if (error) throw new Error(error.message);
  return true;
}

export async function getCompanyDetailAction(companyId: string) {
  await requireSuperAdmin();
  const { data, error } = await supabaseAdmin
    .from('companies')
    .select(`
      id, company_number, nip, name, email, phone, city, street, subscription, created_at,
      subscription_start_date, subscription_end_date, subscription_plan_id,
      created_by_user_id,
      branches (id, name, city, street, branch_number, is_crematorium, created_at),
      creator:users!companies_created_by_user_id_fkey(id, first_name, last_name, email, user_number),
      roles:user_company_roles (
        id, user_id, role, branch_id, created_at,
        user:users!user_company_roles_user_id_fkey(id, first_name, last_name, email, photo_url, user_number),
        branch:branches(id, name)
      ),
      plan:subscription_plans!companies_subscription_plan_id_fkey(id, name, code, price_per_year, plan_type)
    `)
    .eq('id', companyId)
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function getBranchDatabaseAction(branchId: string) {
  await requireSuperAdmin();
  const [orders, sessions, employees, leaves, funerals] = await Promise.all([
    supabaseAdmin.from('orders').select('id, status, total_price, created_at, updated_at, customer_name, customer_phone, notes').eq('branch_id', branchId).order('created_at', { ascending: false }).limit(100),
    supabaseAdmin.from('work_sessions').select('id, user_id, started_at, ended_at, user:users!work_sessions_user_id_fkey(first_name, last_name)').eq('branch_id', branchId).order('started_at', { ascending: false }).limit(100),
    supabaseAdmin.from('user_company_roles').select('id, user_id, role, branch_id, created_at, user:users!user_company_roles_user_id_fkey(first_name, last_name, email, user_number)').eq('branch_id', branchId),
    supabaseAdmin.from('leave_requests').select('id, user_id, type, status, date_from, date_to, reason, created_at, user:users!leave_requests_user_id_fkey(first_name, last_name)').eq('branch_id', branchId).order('created_at', { ascending: false }).limit(100),
    supabaseAdmin.from('funerals').select('id, status, deceased_name, funeral_date, created_at, updated_at').eq('branch_id', branchId).order('created_at', { ascending: false }).limit(50),
  ]);
  return {
    orders: orders.data || [],
    sessions: sessions.data || [],
    employees: employees.data || [],
    leaves: leaves.data || [],
    funerals: funerals.data || [],
  };
}

export async function updateBranchTableRowAction(table: string, id: string, updates: Record<string, unknown>) {
  await requireSuperAdmin();
  const allowed = ['orders', 'work_sessions', 'user_company_roles', 'leave_requests', 'funerals', 'branches'];
  if (!allowed.includes(table)) throw new Error('Niedozwolona tabela');
  const { error } = await supabaseAdmin.from(table as any).update(updates).eq('id', id);
  if (error) throw new Error(error.message);
  return true;
}

export async function deleteBranchTableRowAction(table: string, id: string) {
  await requireSuperAdmin();
  const allowed = ['orders', 'work_sessions', 'user_company_roles', 'leave_requests', 'funerals'];
  if (!allowed.includes(table)) throw new Error('Niedozwolona tabela');
  const { error } = await supabaseAdmin.from(table as any).delete().eq('id', id);
  if (error) throw new Error(error.message);
  return true;
}
