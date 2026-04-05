'use server';

import { supabaseAdmin } from '@/lib/supabase';
import { requireAuth } from '@/modules/auth/auth.service';
import {
  recomputePayrollRollup,
  buildPeriodTotalsJson,
  getBillingRangeForPeriod,
  type PayrollPeriodRow,
} from '@/modules/payroll/payroll-periods.service';

function assertPayrollViewer(params: {
  branchId?: string | null;
  shopId?: string | null;
  authUser: Awaited<ReturnType<typeof requireAuth>>;
}) {
  const { authUser, branchId, shopId } = params;
  const isSuper = authUser.global_role === 'SUPERADMIN';
  const isCompanyAdmin = authUser.companyRoles?.some((r: { role?: string }) => r.role === 'ADMIN');
  const isBranchAdmin =
    branchId &&
    authUser.companyRoles?.some(
      (r: { role?: string; branch_id?: string | null }) => r.role === 'ADMIN' && (r.branch_id === branchId || !r.branch_id)
    );
  const isShopAdmin =
    shopId && authUser.shopRoles?.some((r: { role?: string; shop_id?: string }) => r.role === 'ADMIN' && r.shop_id === shopId);

  if (!isSuper && !isCompanyAdmin && !isBranchAdmin && !isShopAdmin) {
    throw new Error('Brak uprawnieĹ„');
  }
}

export async function ensurePayrollPeriodAction(params: {
  branchId?: string | null;
  shopId?: string | null;
  year: number;
  month: number;
}) {
  const authUser = await requireAuth();
  assertPayrollViewer({ authUser, branchId: params.branchId, shopId: params.shopId });

  let billingStartDay = 1;
  if (params.branchId) {
    const { data: b } = await supabaseAdmin.from('branches').select('billing_cycle_start_day').eq('id', params.branchId).single();
    if (b) billingStartDay = b.billing_cycle_start_day || 1;
  } else if (params.shopId) {
    const { data: s } = await supabaseAdmin.from('shops').select('billing_cycle_start_day').eq('id', params.shopId).single();
    if (s) billingStartDay = s.billing_cycle_start_day || 1;
  }

  const { startDateIso, endDateIso } = getBillingRangeForPeriod(params.year, params.month, billingStartDay);
  const dateFrom = startDateIso.slice(0, 10);
  const dateTo = endDateIso.slice(0, 10);

  const base = {
    period_year: params.year,
    period_month: params.month,
    date_from: dateFrom,
    date_to: dateTo,
    status: 'OPEN' as const,
    updated_at: new Date().toISOString(),
  };

  if (params.branchId) {
    const { data: existing } = await supabaseAdmin
      .from('payroll_periods')
      .select('id')
      .eq('branch_id', params.branchId)
      .eq('period_year', params.year)
      .eq('period_month', params.month)
      .maybeSingle();
    if (existing) return { period: existing as { id: string } };

    const { data, error } = await supabaseAdmin
      .from('payroll_periods')
      .insert({ ...base, branch_id: params.branchId, shop_id: null })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    return { period: data as { id: string } };
  }

  if (params.shopId) {
    const { data: existing } = await supabaseAdmin
      .from('payroll_periods')
      .select('id')
      .eq('shop_id', params.shopId)
      .eq('period_year', params.year)
      .eq('period_month', params.month)
      .maybeSingle();
    if (existing) return { period: existing as { id: string } };

    const { data, error } = await supabaseAdmin
      .from('payroll_periods')
      .insert({ ...base, shop_id: params.shopId, branch_id: null })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    return { period: data as { id: string } };
  }

  throw new Error('Wymagany branchId lub shopId');
}

export async function getPayrollPeriodMetaAction(params: {
  branchId?: string | null;
  shopId?: string | null;
  year: number;
  month: number;
}) {
  const authUser = await requireAuth();
  assertPayrollViewer({ authUser, branchId: params.branchId, shopId: params.shopId });

  let q = supabaseAdmin.from('payroll_periods').select('*').eq('period_year', params.year).eq('period_month', params.month);
  if (params.branchId) q = q.eq('branch_id', params.branchId);
  else if (params.shopId) q = q.eq('shop_id', params.shopId);
  else throw new Error('Wymagany branchId lub shopId');

  const { data, error } = await q.maybeSingle();
  if (error) throw new Error(error.message);
  return data as PayrollPeriodRow | null;
}

export async function recomputePayrollRollupAction(params: {
  branchId?: string | null;
  shopId?: string | null;
  year: number;
  month: number;
}) {
  const authUser = await requireAuth();
  assertPayrollViewer({ authUser, branchId: params.branchId, shopId: params.shopId });

  const ensured = await ensurePayrollPeriodAction(params);
  const { data: period, error } = await supabaseAdmin.from('payroll_periods').select('*').eq('id', ensured.period.id).single();
  if (error || !period) throw new Error(error?.message ?? 'Okres nie znaleziony');

  if (period.status === 'CLOSED') {
    throw new Error('Okres jest zamkniÄ™ty â€” nie moĹĽna przeliczyÄ‡');
  }

  const stats = await recomputePayrollRollup(supabaseAdmin, period as PayrollPeriodRow);
  return { ok: true, ...stats };
}

export async function closePayrollPeriodAction(params: {
  branchId?: string | null;
  shopId?: string | null;
  year: number;
  month: number;
}) {
  const authUser = await requireAuth();
  assertPayrollViewer({ authUser, branchId: params.branchId, shopId: params.shopId });

  const ensured = await ensurePayrollPeriodAction(params);
  const { data: m, error: e0 } = await supabaseAdmin.from('payroll_periods').select('*').eq('id', ensured.period.id).single();
  if (e0 || !m) throw new Error(e0?.message ?? 'Okres nie znaleziony');

  if (m.status === 'CLOSED') {
    return { ok: true, alreadyClosed: true };
  }

  await recomputePayrollRollup(supabaseAdmin, m as PayrollPeriodRow);

  let billingStartDay = 1;
  if (params.branchId) {
    const { data: b } = await supabaseAdmin.from('branches').select('billing_cycle_start_day').eq('id', params.branchId).single();
    if (b) billingStartDay = b.billing_cycle_start_day || 1;
  } else if (params.shopId) {
    const { data: s } = await supabaseAdmin.from('shops').select('billing_cycle_start_day').eq('id', params.shopId).single();
    if (s) billingStartDay = s.billing_cycle_start_day || 1;
  }
  const { startDateIso, endDateIso } = getBillingRangeForPeriod(params.year, params.month, billingStartDay);
  const totals = await buildPeriodTotalsJson(supabaseAdmin, m as PayrollPeriodRow, startDateIso, endDateIso);

  const { error } = await supabaseAdmin
    .from('payroll_periods')
    .update({
      status: 'CLOSED',
      closed_at: new Date().toISOString(),
      closed_by_user_id: authUser.id,
      totals: totals as unknown as Record<string, unknown>,
      updated_at: new Date().toISOString(),
    })
    .eq('id', (m as PayrollPeriodRow).id);

  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function listPayrollDayEmployeeRollupAction(params: {
  branchId?: string | null;
  shopId?: string | null;
  year: number;
  month: number;
  userId?: string | null;
}) {
  const authUser = await requireAuth();
  assertPayrollViewer({ authUser, branchId: params.branchId, shopId: params.shopId });

  const meta = await getPayrollPeriodMetaAction({
    branchId: params.branchId,
    shopId: params.shopId,
    year: params.year,
    month: params.month,
  });
  if (!meta) return [];

  let q = supabaseAdmin.from('payroll_day_employee').select('*').eq('period_id', meta.id).order('calendar_date');
  if (params.userId) q = q.eq('user_id', params.userId);

  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data ?? [];
}
