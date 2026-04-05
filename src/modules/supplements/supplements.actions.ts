'use server';

import { getAuthUser, requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

// Typy
export interface PaySupplement {
  id: string;
  name: string;
  amount: number;
  branch_id: string;
  company_id: string;
  created_at: string;
}

export interface UserPaySupplement {
  id: string;
  user_id: string;
  branch_id: string;
  supplement_id: string;
  work_session_id: string | null;
  created_at: string;
  pay_supplements?: {
    name: string;
    amount: number;
  };
}

export async function getPaySupplementsAction(branchId: string, companyId?: string): Promise<PaySupplement[]> {
  const authUser = await getAuthUser();
  if (!authUser) return [];

  let targetCompanyId = companyId;

  if (!targetCompanyId) {
    const { data: role } = await supabase
      .from('user_company_roles')
      .select('company_id')
      .eq('user_id', authUser.id)
      .eq('branch_id', branchId)
      .maybeSingle();

    if (role) {
      targetCompanyId = role.company_id;
    }
  }

  const query = supabase
    .from('pay_supplements')
    .select('*')
    .eq('branch_id', branchId);
    
  if (targetCompanyId) {
    query.eq('company_id', targetCompanyId);
  }

  const { data, error } = await query.order('name');

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addPaySupplementAction(data: { name: string; amount: number; branch_id: string; company_id: string }) {
  const authUser = await requireAuth();
  
  if (!data.name.trim()) throw new Error('Nazwa jest wymagana');
  if (isNaN(data.amount) || data.amount < 0) throw new Error('NieprawidĹ‚owa kwota');

  const { data: inserted, error } = await supabase
    .from('pay_supplements')
    .insert({
      name: data.name.trim(),
      amount: data.amount,
      branch_id: data.branch_id,
      company_id: data.company_id,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted;
}

export async function updatePaySupplementAction(id: string, data: { name: string; amount: number }) {
  const authUser = await requireAuth();

  if (!data.name.trim()) throw new Error('Nazwa jest wymagana');
  if (isNaN(data.amount) || data.amount < 0) throw new Error('NieprawidĹ‚owa kwota');

  const { data: updated, error } = await supabase
    .from('pay_supplements')
    .update({ name: data.name.trim(), amount: data.amount })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return updated;
}

export async function deletePaySupplementAction(id: string) {
  const authUser = await requireAuth();

  const { error } = await supabase.from('pay_supplements').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function getUserAddedSupplementsAction(branchId: string): Promise<UserPaySupplement[]> {
  const authUser = await getAuthUser();
  if (!authUser) return [];

  const { data, error } = await supabase
    .from('user_pay_supplements')
    .select('*, pay_supplements!inner(name, amount)')
    .eq('branch_id', branchId)
    .eq('user_id', authUser.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addUserPaySupplementAction(data: { supplement_id: string; branch_id: string; work_session_id: string | null }) {
  const authUser = await requireAuth();

  const { data: inserted, error } = await supabase
    .from('user_pay_supplements')
    .insert({
      user_id: authUser.id,
      branch_id: data.branch_id,
      supplement_id: data.supplement_id,
      work_session_id: data.work_session_id,
    })
    .select('*, pay_supplements!inner(name, amount)')
    .single();

  if (error) throw new Error(error.message);
  return inserted;
}

