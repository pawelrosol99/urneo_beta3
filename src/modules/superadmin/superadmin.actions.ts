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
    .select(`
      id, started_at, ended_at,
      branch:branches(id, name, company:companies(id, name))
    `)
    .eq('user_id', userId)
    .order('started_at', { ascending: false });
    
  if (error) throw new Error(error.message);
  
  // Flatten company from branch so the frontend doesn't need to change
  return (data || []).map((session: any) => ({
    ...session,
    company: session.branch && session.branch.company ? session.branch.company : null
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
  const { error } = await supabaseAdmin
    .from('companies')
    .update({ subscription })
    .eq('id', companyId);
  if (error) throw new Error(error.message);
}

export async function changeBranchIsCrematoriumAction(branchId: string, is_crematorium: boolean) {
  await requireSuperAdmin();
  const { error } = await supabaseAdmin
    .from('branches')
    .update({ is_crematorium })
    .eq('id', branchId);
  if (error) throw new Error(error.message);
}
