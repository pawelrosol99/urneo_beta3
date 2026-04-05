'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

export async function searchUserByEmailAction(email: string, companyId?: string) {
  await requireAuth();

  if (!email) throw new Error('Email required');

  const { data, error } = await supabase
    .from('users')
    .select('id, user_number, first_name, last_name, email, photo_url')
    .eq('email', email)
    .maybeSingle();

  if (error || !data) throw new Error('User not found');

  let in_company = false;
  if (companyId) {
    const { data: role } = await supabase
      .from('user_company_roles')
      .select('id')
      .eq('user_id', data.id)
      .eq('company_id', companyId)
      .maybeSingle();
    in_company = !!role;
  }

  return { user: data, in_company };
}

export async function updateMeAction(updates: Record<string, unknown>) {
  const authUser = await requireAuth();

  const allowed = ['first_name', 'last_name', 'birth_date', 'city', 'phone', 'has_driving_license', 'photo_url', 'notification_preferences'];
  const filteredUpdates: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in updates) filteredUpdates[key] = updates[key];
  }

  const { data, error } = await supabase
    .from('users')
    .update(filteredUpdates)
    .eq('id', authUser.id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  const safe = { ...data };
  if ('password_hash' in safe) {
    delete safe.password_hash;
  }
  return safe;
}

export async function getBranchUsersAction(branchId: string) {
  await requireAuth();

  const { data, error } = await supabase
    .from('user_company_roles')
    .select('user:users(id, first_name, last_name, email, photo_url)')
    .eq('branch_id', branchId);

  if (error) throw new Error(error.message);
  return (data?.map((d: any) => d.user) || []).filter(Boolean);
}
