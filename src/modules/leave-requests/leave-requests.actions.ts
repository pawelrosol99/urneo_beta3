'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

// Helper function
function daysBetween(from: string, to: string): number {
  const a = new Date(from);
  const b = new Date(to);
  const diff = (b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.floor(diff) + 1);
}

async function generateLeaveRequestNumber(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const num = 'LVR-' + Math.floor(10000 + Math.random() * 90000);
    const { data } = await supabase.from('leave_requests').select('id').eq('request_number', num).maybeSingle();
    if (!data) return num;
  }
  return 'LVR-' + Date.now().toString().slice(-8);
}

export async function getLeaveRequestsAction(branchId: string) {
  await requireAuth();

  const { data, error } = await supabase
    .from('leave_requests')
    .select('*')
    .eq('branch_id', branchId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createLeaveRequestAction(data: {
  branchId: string;
  date_from: string;
  date_to: string;
  description?: string;
  request_type?: 'VACATION' | 'SICK_LEAVE';
}) {
  const authUser = await requireAuth();

  if (!data.date_from || !data.date_to) throw new Error('date_from i date_to sÄ… wymagane');

  const requestType = data.request_type === 'SICK_LEAVE' ? 'SICK_LEAVE' : 'VACATION';

  const companyRole = authUser.companyRoles.find((r: { branch_id: string | null }) => r.branch_id === data.branchId);
  if (!companyRole) throw new Error('Brak przypisania do oddziaĹ‚u');

  const company_id = (companyRole as { company_id: string }).company_id;
  const days_count = daysBetween(data.date_from, data.date_to);

  if (requestType === 'VACATION') {
    const { data: roleRow } = await supabase
      .from('user_company_roles')
      .select('vacation_days_total, vacation_days_used')
      .eq('user_id', authUser.id)
      .eq('branch_id', data.branchId)
      .single();

    const total = roleRow?.vacation_days_total ?? 0;
    const used = roleRow?.vacation_days_used ?? 0;

    const { data: pending } = await supabase
      .from('leave_requests')
      .select('days_count')
      .eq('user_id', authUser.id)
      .eq('branch_id', data.branchId)
      .eq('status', 'PENDING')
      .eq('request_type', 'VACATION');

    const pendingDays = (pending ?? []).reduce((s: number, r: any) => s + (r.days_count ?? 0), 0);
    const available = total - used - pendingDays;
    if (days_count > available) {
      throw new Error(`NiewystarczajÄ…ca liczba dni. DostÄ™pne: ${available}, ĹĽÄ…dane: ${days_count}`);
    }
  }

  const request_number = await generateLeaveRequestNumber();

  const { data: inserted, error } = await supabase
    .from('leave_requests')
    .insert({
      request_number,
      user_id: authUser.id,
      company_id,
      branch_id: data.branchId,
      date_from: data.date_from,
      date_to: data.date_to,
      days_count,
      description: data.description || null,
      status: 'PENDING',
      request_type: requestType,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted;
}

export async function decideLeaveRequestAction(id: string, status: 'ACCEPTED' | 'REJECTED') {
  const authUser = await requireAuth();

  const { data: reqRow } = await supabase
    .from('leave_requests')
    .select('id, user_id, branch_id, company_id, status, days_count, request_type')
    .eq('id', id)
    .single();

  if (!reqRow) throw new Error('Nie znaleziono wniosku');

  const isBranchAdmin = authUser.companyRoles.some(
    (r: { branch_id: string | null; role?: string }) =>
      r.branch_id === reqRow.branch_id && r.role === 'ADMIN'
  );
  if (!isBranchAdmin && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Brak uprawnieĹ„');
  }

  if (status !== 'ACCEPTED' && status !== 'REJECTED') {
    throw new Error('status musi byÄ‡ ACCEPTED lub REJECTED');
  }
  if (reqRow.status !== 'PENDING') {
    throw new Error('Wniosek zostaĹ‚ juĹĽ rozpatrzony');
  }

  if (status === 'ACCEPTED' && (reqRow as { request_type?: string }).request_type !== 'SICK_LEAVE') {
    const { data: roleRow } = await supabase
      .from('user_company_roles')
      .select('id, vacation_days_used')
      .eq('user_id', reqRow.user_id)
      .eq('branch_id', reqRow.branch_id)
      .single();

    if (roleRow) {
      const used = roleRow.vacation_days_used ?? 0;
      await supabase
        .from('user_company_roles')
        .update({ vacation_days_used: used + (reqRow.days_count ?? 0) })
        .eq('id', roleRow.id);
    }
  }

  const { data, error } = await supabase
    .from('leave_requests')
    .update({
      status: status,
      decided_by: authUser.id,
      decided_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}
