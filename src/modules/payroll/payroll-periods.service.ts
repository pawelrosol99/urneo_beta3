import type { SupabaseClient } from '@supabase/supabase-js';
import {
  resolveRuleForDate,
  multiplierFromRule,
  type SchemeWeekRow,
  type ShiftDayRuleRow,
} from '@/modules/shift-schemes/shift-resolver';
import { getBillingCycleDates } from '@/modules/payroll/payroll.service';

export type PayrollPeriodRow = {
  id: string;
  branch_id: string | null;
  shop_id: string | null;
  period_year: number;
  period_month: number;
  date_from: string;
  date_to: string;
  status: 'OPEN' | 'CLOSED';
  closed_at: string | null;
  closed_by_user_id: string | null;
  totals: unknown;
  created_at: string;
  updated_at: string;
};

/** YYYY-MM-DD w strefie Europe/Warsaw */
export function warsawDateFromTimestamp(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Warsaw' });
}

export function eachCalendarDateInRangeInclusive(fromIso: string, toIso: string): string[] {
  const out: string[] = [];
  const [y0, m0, d0] = fromIso.slice(0, 10).split('-').map(Number);
  const [y1, m1, d1] = toIso.slice(0, 10).split('-').map(Number);
  let t = Date.UTC(y0, m0 - 1, d0);
  const end = Date.UTC(y1, m1 - 1, d1);
  while (t <= end) {
    const u = new Date(t);
    out.push(
      `${u.getUTCFullYear()}-${String(u.getUTCMonth() + 1).padStart(2, '0')}-${String(u.getUTCDate()).padStart(2, '0')}`
    );
    t += 86400000;
  }
  return out;
}

async function loadWeeksForScheme(
  supabase: SupabaseClient,
  schemeId: string
): Promise<SchemeWeekRow[]> {
  const { data: weeks, error } = await supabase
    .from('shift_scheme_weeks')
    .select(
      `
      id,
      week_index,
      shift_scheme_day_rules (
        day_of_week,
        start_time,
        end_time,
        rate_kind,
        premium_percent
      )
    `
    )
    .eq('scheme_id', schemeId)
    .order('week_index');
  if (error) throw new Error(error.message);

  return (weeks ?? []).map((w: any) => ({
    id: w.id,
    week_index: w.week_index,
    shift_scheme_day_rules: (w.shift_scheme_day_rules ?? []).map((r: any) => ({
      day_of_week: r.day_of_week,
      start_time: String(r.start_time).slice(0, 5),
      end_time: String(r.end_time).slice(0, 5),
      rate_kind: r.rate_kind as 'NORMAL' | 'PREMIUM',
      premium_percent: r.premium_percent != null ? Number(r.premium_percent) : null,
    })),
  }));
}

async function resolveShiftForUserDay(
  supabase: SupabaseClient,
  userId: string,
  branchId: string,
  dateIso: string
): Promise<{
  scheme_id: string | null;
  week_index: number | null;
  day_of_week: number | null;
  rate_kind: 'NORMAL' | 'PREMIUM' | null;
  premium_percent: number | null;
  hourly_rate_multiplier: number;
} | null> {
  const { data: assignment } = await supabase
    .from('employee_shift_assignments')
    .select('scheme_id, anchor_date')
    .eq('user_id', userId)
    .eq('branch_id', branchId)
    .maybeSingle();

  if (!assignment?.scheme_id) {
    return {
      scheme_id: null,
      week_index: null,
      day_of_week: null,
      rate_kind: null,
      premium_percent: null,
      hourly_rate_multiplier: 1,
    };
  }

  const weeks = await loadWeeksForScheme(supabase, assignment.scheme_id);
  if (weeks.length === 0) {
    return {
      scheme_id: assignment.scheme_id,
      week_index: null,
      day_of_week: null,
      rate_kind: null,
      premium_percent: null,
      hourly_rate_multiplier: 1,
    };
  }

  const rule = resolveRuleForDate({
    weeks,
    anchorDateIso: assignment.anchor_date as string,
    targetDateIso: dateIso,
  });
  if (!rule) {
    return {
      scheme_id: assignment.scheme_id,
      week_index: null,
      day_of_week: null,
      rate_kind: null,
      premium_percent: null,
      hourly_rate_multiplier: 1,
    };
  }

  const mult = multiplierFromRule(rule as ShiftDayRuleRow);
  return {
    scheme_id: assignment.scheme_id,
    week_index: rule.week_index,
    day_of_week: rule.day_of_week as number,
    rate_kind: rule.rate_kind,
    premium_percent: rule.premium_percent,
    hourly_rate_multiplier: mult,
  };
}

async function getAbsenceForDate(
  supabase: SupabaseClient,
  userId: string,
  branchId: string,
  dateIso: string
): Promise<{ type: 'VACATION' | 'SICK_LEAVE'; leaveRequestId: string } | null> {
  const { data: rows, error } = await supabase
    .from('leave_requests')
    .select('id, request_type, date_from, date_to, status')
    .eq('user_id', userId)
    .eq('branch_id', branchId)
    .eq('status', 'ACCEPTED')
    .in('request_type', ['VACATION', 'SICK_LEAVE']);

  if (error) throw new Error(error.message);

  for (const r of rows ?? []) {
    const from = (r.date_from as string).slice(0, 10);
    const to = (r.date_to as string).slice(0, 10);
    if (dateIso >= from && dateIso <= to) {
      return {
        type: ((r.request_type as string) || 'VACATION') as 'VACATION' | 'SICK_LEAVE',
        leaveRequestId: r.id as string,
      };
    }
  }
  return null;
}

type SessionRow = {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
  hourly_rate_multiplier: number | null;
};

function sessionMinutes(s: SessionRow): number {
  if (s.duration_minutes != null && Number.isFinite(s.duration_minutes)) return s.duration_minutes;
  if (!s.ended_at) return 0;
  const a = new Date(s.started_at).getTime();
  const b = new Date(s.ended_at).getTime();
  return Math.max(0, Math.round((b - a) / 60000));
}

/**
 * Przelicza rollup dla okresu: usuwa stare wiersze payroll_period_days / payroll_day_employee i wstawia na nowo.
 * branchIdForShift: do schematu zmian / urlopów (oddział); null przy sklepie — wtedy używamy branchId z roli użytkownika.
 */
export async function recomputePayrollRollup(
  supabase: SupabaseClient,
  period: PayrollPeriodRow,
  opts?: { branchIdForShift?: string | null }
): Promise<{ daysWritten: number; rowsWritten: number }> {
  const startIso = `${period.date_from}T00:00:00.000Z`;
  const endIso = `${period.date_to}T23:59:59.999Z`;

  let users: { user_id: string; hourly_rate: number | null; branch_id: string | null }[] = [];

  if (period.branch_id) {
    const { data, error } = await supabase
      .from('user_company_roles')
      .select('user_id, hourly_rate, branch_id')
      .eq('branch_id', period.branch_id);
    if (error) throw new Error(error.message);
    users = (data ?? []) as any;
  } else if (period.shop_id) {
    const { data, error } = await supabase
      .from('user_shop_roles')
      .select('user_id, hourly_rate')
      .eq('shop_id', period.shop_id);
    if (error) throw new Error(error.message);
    users = (data ?? []).map((r: any) => ({
      user_id: r.user_id,
      hourly_rate: r.hourly_rate,
      branch_id: null,
    }));
  }

  const userIds = users.map((u) => u.user_id);
  if (userIds.length === 0) {
    await supabase.from('payroll_day_employee').delete().eq('period_id', period.id);
    await supabase.from('payroll_period_days').delete().eq('period_id', period.id);
    return { daysWritten: 0, rowsWritten: 0 };
  }

  let sessionsQuery = supabase
    .from('work_sessions')
    .select(
      'id, user_id, started_at, ended_at, duration_minutes, hourly_rate_multiplier, branch_id'
    )
    .in('user_id', userIds)
    .gte('started_at', startIso)
    .lte('started_at', endIso);

  if (period.branch_id) {
    sessionsQuery = sessionsQuery.eq('branch_id', period.branch_id);
  }

  const { data: sessionsRaw = [], error: se } = await sessionsQuery;
  if (se) throw new Error(se.message);
  const sessions = (sessionsRaw ?? []) as SessionRow[];

  const dates = eachCalendarDateInRangeInclusive(period.date_from, period.date_to);

  await supabase.from('payroll_day_employee').delete().eq('period_id', period.id);
  await supabase.from('payroll_period_days').delete().eq('period_id', period.id);

  const dayRows = dates.map((calendar_date, i) => ({
    period_id: period.id,
    calendar_date,
    day_index: i + 1,
  }));
  if (dayRows.length) {
    const { error: de } = await supabase.from('payroll_period_days').insert(dayRows);
    if (de) throw new Error(de.message);
  }

  const sessionsByUserDay = new Map<string, SessionRow[]>();
  for (const s of sessions) {
    const d = warsawDateFromTimestamp(s.started_at);
    const key = `${s.user_id}|${d}`;
    if (!sessionsByUserDay.has(key)) sessionsByUserDay.set(key, []);
    sessionsByUserDay.get(key)!.push(s);
  }

  async function resolveBranchForShift(userId: string): Promise<string | null> {
    if (opts?.branchIdForShift) return opts.branchIdForShift;
    if (period.branch_id) return period.branch_id;
    const { data } = await supabase
      .from('user_company_roles')
      .select('branch_id')
      .eq('user_id', userId)
      .not('branch_id', 'is', null)
      .limit(1)
      .maybeSingle();
    return (data?.branch_id as string) ?? null;
  }

  const rollupRows: Record<string, unknown>[] = [];

  for (const u of users) {
    const baseRate = Number(u.hourly_rate ?? 0);
    const shiftBranch = await resolveBranchForShift(u.user_id);

    for (const calendar_date of dates) {
      let shift = null as Awaited<ReturnType<typeof resolveShiftForUserDay>>;
      let absence = null as Awaited<ReturnType<typeof getAbsenceForDate>>;

      if (shiftBranch) {
        [shift, absence] = await Promise.all([
          resolveShiftForUserDay(supabase, u.user_id, shiftBranch, calendar_date),
          getAbsenceForDate(supabase, u.user_id, shiftBranch, calendar_date),
        ]);
      }

      const key = `${u.user_id}|${calendar_date}`;
      const daySessions = sessionsByUserDay.get(key) ?? [];

      let minutes = 0;
      let basePay = 0;
      for (const s of daySessions) {
        const m = sessionMinutes(s);
        minutes += m;
        const mult = s.hourly_rate_multiplier != null ? Number(s.hourly_rate_multiplier) : shift?.hourly_rate_multiplier ?? 1;
        basePay += (m / 60) * baseRate * mult;
      }

      const multForRow =
        minutes > 0
          ? daySessions.reduce((acc, s) => {
              const m = sessionMinutes(s);
              const mu =
                s.hourly_rate_multiplier != null ? Number(s.hourly_rate_multiplier) : shift?.hourly_rate_multiplier ?? 1;
              return acc + m * mu;
            }, 0) / minutes
          : shift?.hourly_rate_multiplier ?? 1;

      rollupRows.push({
        period_id: period.id,
        calendar_date,
        user_id: u.user_id,
        branch_id: period.branch_id,
        shop_id: period.shop_id,
        shift_scheme_id: shift?.scheme_id ?? null,
        shift_scheme_week_index: shift?.week_index ?? null,
        day_of_week: shift?.day_of_week ?? null,
        rate_kind: shift?.rate_kind ?? null,
        premium_percent: shift?.premium_percent ?? null,
        base_hourly_rate: baseRate,
        hourly_rate_multiplier: Number(multForRow.toFixed(6)),
        effective_hourly_rate: Number((baseRate * (shift?.hourly_rate_multiplier ?? 1)).toFixed(4)),
        minutes_worked: minutes,
        base_pay_amount: Number(basePay.toFixed(2)),
        absence_type: absence?.type ?? null,
        absence_leave_request_id: absence?.leaveRequestId ?? null,
        computed_at: new Date().toISOString(),
      });
    }
  }

  const chunk = 200;
  for (let i = 0; i < rollupRows.length; i += chunk) {
    const { error: ie } = await supabase.from('payroll_day_employee').insert(rollupRows.slice(i, i + chunk));
    if (ie) throw new Error(ie.message);
  }

  return { daysWritten: dates.length, rowsWritten: rollupRows.length };
}

export async function buildPeriodTotalsJson(
  supabase: SupabaseClient,
  period: PayrollPeriodRow,
  startDateIso: string,
  endDateIso: string
): Promise<{ users: unknown[]; generatedAt: string }> {
  const { data: rollup } = await supabase
    .from('payroll_day_employee')
    .select('user_id, minutes_worked, base_pay_amount')
    .eq('period_id', period.id);

  const byUser = new Map<string, { minutes: number; basePay: number }>();
  for (const r of rollup ?? []) {
    const uid = (r as any).user_id as string;
    const prev = byUser.get(uid) ?? { minutes: 0, basePay: 0 };
    byUser.set(uid, {
      minutes: prev.minutes + Number((r as any).minutes_worked ?? 0),
      basePay: prev.basePay + Number((r as any).base_pay_amount ?? 0),
    });
  }

  let usersList: { user_id: string; hourly_rate: number | null }[] = [];
  if (period.branch_id) {
    const { data } = await supabase
      .from('user_company_roles')
      .select('user_id, hourly_rate, user:users!user_company_roles_user_id_fkey(id, first_name, last_name, email, photo_url)')
      .eq('branch_id', period.branch_id);
    usersList = (data ?? []) as any;
  } else if (period.shop_id) {
    const { data } = await supabase
      .from('user_shop_roles')
      .select('user_id, hourly_rate, user:users!user_shop_roles_user_id_fkey(id, first_name, last_name, email, photo_url)')
      .eq('shop_id', period.shop_id);
    usersList = (data ?? []) as any;
  }

  let supplementsQuery = supabase
    .from('user_pay_supplements')
    .select('user_id, created_at, pay_supplements(amount)')
    .gte('created_at', startDateIso)
    .lte('created_at', endDateIso);
  if (period.branch_id) {
    supplementsQuery = supplementsQuery.eq('branch_id', period.branch_id);
  } else if (period.shop_id) {
    const { data: shopRow } = await supabase.from('shops').select('branch_id').eq('id', period.shop_id).maybeSingle();
    if (shopRow?.branch_id) {
      supplementsQuery = supplementsQuery.eq('branch_id', shopRow.branch_id);
    }
  }
  const { data: rawSupplements } = await supplementsQuery;
  const supplementsList = rawSupplements ?? [];

  let advancesQuery = supabase
    .from('salary_advances')
    .select('user_id, amount, given_at')
    .gte('given_at', startDateIso)
    .lte('given_at', endDateIso);
  if (period.branch_id) advancesQuery = advancesQuery.eq('branch_id', period.branch_id);
  if (period.shop_id) advancesQuery = advancesQuery.eq('shop_id', period.shop_id);
  const { data: advancesRaw } = await advancesQuery;
  const advances = advancesRaw ?? [];

  const userIdSet = new Set(usersList.map((u) => u.user_id));
  const supplements = supplementsList.filter((s: any) => userIdSet.has(s.user_id));

  const users = usersList.map((row: any) => {
    const uid = row.user_id;
    const agg = byUser.get(uid) ?? { minutes: 0, basePay: 0 };
    const hourlyRate = Number(row.hourly_rate ?? 0);
    const totalMinutes = agg.minutes;
    const totalHours = +(totalMinutes / 60).toFixed(2);
    const basePayFromRollup = agg.basePay;
    const userSupplements = supplements.filter((s: any) => s.user_id === uid);
    const totalSupplements = userSupplements.reduce((sum: number, s: any) => {
      const ps = s.pay_supplements;
      const amt = Array.isArray(ps) ? Number(ps[0]?.amount ?? 0) : Number(ps?.amount ?? s.amount ?? 0);
      return sum + amt;
    }, 0);
    const userAdvances = advances.filter((a: any) => a.user_id === uid);
    const totalAdvances = userAdvances.reduce((sum: number, a: any) => sum + Number(a.amount || 0), 0);
    const netPayout = basePayFromRollup + totalSupplements - totalAdvances;

    return {
      user: row.user,
      hourlyRate,
      totalMinutes,
      totalHours,
      basePay: basePayFromRollup,
      totalSupplements,
      totalAdvances,
      netPayout,
      period: { startDateIso, endDateIso },
    };
  });

  return { users, generatedAt: new Date().toISOString() };
}

export function getBillingRangeForPeriod(
  year: number,
  month: number,
  billingStartDay: number
) {
  return getBillingCycleDates(year, month, billingStartDay);
}
