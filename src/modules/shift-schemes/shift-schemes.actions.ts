'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import type { AuthUser } from '@/types';
import {
  resolveRuleForDate,
  multiplierFromRule,
  type SchemeWeekRow,
  type ShiftDayRuleRow,
} from '@/modules/shift-schemes/shift-resolver';

export type ShiftDayResolved = {
  hasRule: true;
  start_time: string;
  end_time: string;
  rate_kind: 'NORMAL' | 'PREMIUM';
  premium_percent: number | null;
  hourly_rate_multiplier: number;
  week_index: number;
  scheme_id: string;
  scheme_name: string;
  scheme_color: string;
};

export type ShiftDayResult = ShiftDayResolved | { hasRule: false };

async function assertBranchAdmin(authUser: AuthUser, branchId: string) {
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('OddziaĹ‚ nie znaleziony');
  const isBranchAdminRole = authUser.companyRoles.some(
    (r: { branch_id: string | null; role?: string }) => r.branch_id === branchId && r.role === 'ADMIN'
  );
  const isCompanyAdmin = authUser.companyRoles.some(
    (r: { company_id: string; branch_id: string | null; role?: string }) =>
      r.company_id === branch.company_id && r.branch_id === null && r.role === 'ADMIN'
  );
  if (!isBranchAdminRole && !isCompanyAdmin && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Brak uprawnieĹ„');
  }
}

export async function listShiftSchemesForBranchAction(branchId: string) {
  const authUser = await requireAuth();
  await assertBranchAdmin(authUser, branchId);

  const { data, error } = await supabase
    .from('shift_schemes')
    .select('id, branch_id, name, color, created_at, updated_at')
    .eq('branch_id', branchId)
    .order('name');

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getShiftSchemeDetailAction(schemeId: string) {
  const authUser = await requireAuth();

  const { data: scheme, error: e1 } = await supabase
    .from('shift_schemes')
    .select('id, branch_id, name, color')
    .eq('id', schemeId)
    .single();
  if (e1 || !scheme) throw new Error('Nie znaleziono schematu');
  await assertBranchAdmin(authUser, scheme.branch_id);

  const { data: weeks, error: e2 } = await supabase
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
  if (e2) throw new Error(e2.message);

  return { scheme, weeks: weeks ?? [] };
}

export async function upsertShiftSchemeFullAction(payload: {
  branchId: string;
  schemeId?: string | null;
  name: string;
  color: string;
  weeks: Array<{
    week_index: number;
    days: Array<{
      day_of_week: number;
      start_time: string;
      end_time: string;
      rate_kind: 'NORMAL' | 'PREMIUM';
      premium_percent: number | null;
      is_day_off?: boolean;
    }>;
  }>;
}) {
  const authUser = await requireAuth();
  await assertBranchAdmin(authUser, payload.branchId);

  const name = payload.name?.trim();
  if (!name) throw new Error('Nazwa jest wymagana');

  if (payload.schemeId) {
    const { data: existing } = await supabase
      .from('shift_schemes')
      .select('id, branch_id')
      .eq('id', payload.schemeId)
      .single();
    if (!existing || existing.branch_id !== payload.branchId) throw new Error('Nie znaleziono schematu');
  }

  const schemeId =
    payload.schemeId ||
    (
      await supabase
        .from('shift_schemes')
        .insert({
          branch_id: payload.branchId,
          name,
          color: payload.color || '#64748b',
          created_by: authUser.id,
        })
        .select('id')
        .single()
    ).data?.id;

  if (!schemeId) throw new Error('Nie udaĹ‚o siÄ™ zapisaÄ‡ schematu');

  if (payload.schemeId) {
    const { error } = await supabase
      .from('shift_schemes')
      .update({ name, color: payload.color || '#64748b', updated_at: new Date().toISOString() })
      .eq('id', schemeId);
    if (error) throw new Error(error.message);
  }

  const { data: oldWeeks } = await supabase.from('shift_scheme_weeks').select('id').eq('scheme_id', schemeId);
  if (oldWeeks?.length) {
    await supabase.from('shift_scheme_weeks').delete().in(
      'id',
      oldWeeks.map((w: any) => w.id)
    );
  }

  for (const w of payload.weeks) {
    const { data: wRow, error: we } = await supabase
      .from('shift_scheme_weeks')
      .insert({ scheme_id: schemeId, week_index: w.week_index })
      .select('id')
      .single();
    if (we || !wRow) throw new Error(we?.message ?? 'BĹ‚Ä…d tygodnia');

    // Only save days that are NOT marked as days off
    const workDays = w.days.filter((d) => !d.is_day_off);
    if (workDays.length) {
      const rows = workDays.map((d) => ({
        scheme_week_id: wRow.id,
        day_of_week: d.day_of_week,
        start_time: d.start_time.length === 5 ? `${d.start_time}:00` : d.start_time,
        end_time: d.end_time.length === 5 ? `${d.end_time}:00` : d.end_time,
        rate_kind: d.rate_kind,
        premium_percent: d.rate_kind === 'PREMIUM' ? d.premium_percent : null,
      }));
      const { error: de } = await supabase.from('shift_scheme_day_rules').insert(rows);
      if (de) throw new Error(de.message);
    }
  }

  return { id: schemeId };
}

export async function deleteShiftSchemeAction(schemeId: string) {
  const authUser = await requireAuth();
  const { data: scheme } = await supabase.from('shift_schemes').select('branch_id').eq('id', schemeId).single();
  if (!scheme) throw new Error('Nie znaleziono');
  await assertBranchAdmin(authUser, scheme.branch_id);

  const { error } = await supabase.from('shift_schemes').delete().eq('id', schemeId);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function upsertEmployeeShiftAssignmentAction(payload: {
  branchId: string;
  userId: string;
  schemeId: string | null;
  anchorDate: string;
}) {
  const authUser = await requireAuth();
  await assertBranchAdmin(authUser, payload.branchId);

  if (!payload.schemeId) {
    const { error } = await supabase
      .from('employee_shift_assignments')
      .delete()
      .eq('user_id', payload.userId)
      .eq('branch_id', payload.branchId);
    if (error) throw new Error(error.message);
    return { ok: true };
  }

  const { data: scheme } = await supabase
    .from('shift_schemes')
    .select('id, branch_id')
    .eq('id', payload.schemeId)
    .single();
  if (!scheme || scheme.branch_id !== payload.branchId) throw new Error('NieprawidĹ‚owy schemat');

  const { error } = await supabase.from('employee_shift_assignments').upsert(
    {
      user_id: payload.userId,
      branch_id: payload.branchId,
      scheme_id: payload.schemeId,
      anchor_date: payload.anchorDate,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,branch_id' }
  );
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function getEmployeeShiftAssignmentAction(branchId: string, userId: string) {
  const authUser = await requireAuth();
  if (userId !== authUser.id) {
    await assertBranchAdmin(authUser, branchId);
  } else {
    const ok = authUser.companyRoles.some((r: { branch_id: string | null }) => r.branch_id === branchId);
    if (!ok && authUser.global_role !== 'SUPERADMIN') throw new Error('Forbidden');
  }
  const { data } = await supabase
    .from('employee_shift_assignments')
    .select('id, scheme_id, anchor_date, scheme:shift_schemes(id, name, color)')
    .eq('branch_id', branchId)
    .eq('user_id', userId)
    .maybeSingle();
  return data;
}

function warsawTodayIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Warsaw' });
}

function addCalendarDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d) + delta * 86400000;
  const u = new Date(t);
  return `${u.getUTCFullYear()}-${String(u.getUTCMonth() + 1).padStart(2, '0')}-${String(u.getUTCDate()).padStart(2, '0')}`;
}

async function loadWeeksForScheme(schemeId: string): Promise<SchemeWeekRow[]> {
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

export async function getShiftDayForUserAction(userId: string, branchId: string, dateIso: string): Promise<ShiftDayResult> {
  const authUser = await requireAuth();
  if (userId !== authUser.id) {
    await assertBranchAdmin(authUser, branchId);
  } else {
    const ok = authUser.companyRoles.some((r: { branch_id: string | null }) => r.branch_id === branchId);
    if (!ok && authUser.global_role !== 'SUPERADMIN') throw new Error('Forbidden');
  }

  const { data: assignment } = await supabase
    .from('employee_shift_assignments')
    .select('scheme_id, anchor_date, scheme:shift_schemes(id, name, color)')
    .eq('user_id', userId)
    .eq('branch_id', branchId)
    .maybeSingle();

  if (!assignment?.scheme_id) return { hasRule: false };

  const rawScheme = assignment.scheme as { id: string; name: string; color: string } | { id: string; name: string; color: string }[] | null;
  const scheme = Array.isArray(rawScheme) ? rawScheme[0] ?? null : rawScheme;
  const weeks = await loadWeeksForScheme(assignment.scheme_id);
  if (weeks.length === 0) return { hasRule: false };

  const anchor = assignment.anchor_date as string;
  const rule = resolveRuleForDate({
    weeks,
    anchorDateIso: anchor,
    targetDateIso: dateIso,
  });
  if (!rule) return { hasRule: false };

  const mult = multiplierFromRule(rule as ShiftDayRuleRow);

  return {
    hasRule: true,
    start_time: rule.start_time,
    end_time: rule.end_time,
    rate_kind: rule.rate_kind,
    premium_percent: rule.premium_percent,
    hourly_rate_multiplier: mult,
    week_index: rule.week_index,
    scheme_id: assignment.scheme_id,
    scheme_name: scheme?.name ?? '',
    scheme_color: scheme?.color ?? '#64748b',
  };
}

function iterDaysInclusive(startIso: string, endIso: string): string[] {
  const out: string[] = [];
  const [sy, sm, sd] = startIso.slice(0, 10).split('-').map(Number);
  const [ey, em, ed] = endIso.slice(0, 10).split('-').map(Number);
  let t = Date.UTC(sy, sm - 1, sd);
  const endT = Date.UTC(ey, em - 1, ed);
  while (t <= endT) {
    const d = new Date(t);
    out.push(
      `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
    );
    t += 86400000;
  }
  return out;
}

/** PodglÄ…d grafiku wg przypisanego schematu zmian (np. widok w Pracownicy). */
export async function getShiftDaysInRangeForUserAction(
  branchId: string,
  userId: string,
  startIso: string,
  endIso: string
): Promise<Array<{ date: string; shift: ShiftDayResult }>> {
  const authUser = await requireAuth();
  if (userId !== authUser.id) {
    await assertBranchAdmin(authUser, branchId);
  } else {
    const ok = authUser.companyRoles.some((r: { branch_id: string | null }) => r.branch_id === branchId);
    if (!ok && authUser.global_role !== 'SUPERADMIN') throw new Error('Forbidden');
  }

  const { data: assignment } = await supabase
    .from('employee_shift_assignments')
    .select('scheme_id, anchor_date, scheme:shift_schemes(id, name, color)')
    .eq('user_id', userId)
    .eq('branch_id', branchId)
    .maybeSingle();

  const days = iterDaysInclusive(startIso, endIso);

  if (!assignment?.scheme_id) {
    return days.map((date) => ({ date, shift: { hasRule: false } as ShiftDayResult }));
  }

  const rawScheme = assignment.scheme as { id: string; name: string; color: string } | { id: string; name: string; color: string }[] | null;
  const scheme = Array.isArray(rawScheme) ? rawScheme[0] ?? null : rawScheme;
  const weeks = await loadWeeksForScheme(assignment.scheme_id);
  const anchor = assignment.anchor_date as string;

  if (weeks.length === 0) {
    return days.map((date) => ({ date, shift: { hasRule: false } as ShiftDayResult }));
  }

  return days.map((dateIso) => {
    const rule = resolveRuleForDate({
      weeks,
      anchorDateIso: anchor,
      targetDateIso: dateIso,
    });
    if (!rule) return { date: dateIso, shift: { hasRule: false } as ShiftDayResult };
    const mult = multiplierFromRule(rule as ShiftDayRuleRow);
    return {
      date: dateIso,
      shift: {
        hasRule: true,
        start_time: rule.start_time,
        end_time: rule.end_time,
        rate_kind: rule.rate_kind,
        premium_percent: rule.premium_percent,
        hourly_rate_multiplier: mult,
        week_index: rule.week_index,
        scheme_id: assignment.scheme_id,
        scheme_name: scheme?.name ?? '',
        scheme_color: scheme?.color ?? '#64748b',
      } as ShiftDayResult,
    };
  });
}

/** Pobiera w batchu grafik dla WIELU uĹĽytkownikĂłw - zmniejsza N zapytaĹ„ do 1 (RozwiÄ…zanie N+1). */
export async function getShiftDaysInRangeForUsersBatchAction(
  branchId: string,
  userIds: string[],
  startIso: string,
  endIso: string
): Promise<Record<string, Array<{ date: string; shift: ShiftDayResult }>>> {
  const authUser = await requireAuth();
  const isAdmin = authUser.global_role === 'SUPERADMIN' || authUser.companyRoles.some((r: { branch_id: string | null }) => r.branch_id === branchId);
  if (!isAdmin) throw new Error('Forbidden');

  const { data: assignments } = await supabase
    .from('employee_shift_assignments')
    .select('user_id, scheme_id, anchor_date, scheme:shift_schemes(id, name, color)')
    .eq('branch_id', branchId)
    .in('user_id', userIds);

  const days = iterDaysInclusive(startIso, endIso);
  const out: Record<string, Array<{ date: string; shift: ShiftDayResult }>> = {};
  for (const uid of userIds) {
    out[uid] = days.map((date) => ({ date, shift: { hasRule: false } as ShiftDayResult }));
  }

  const assignmentMap = new Map<string, any>((assignments ?? []).map((a: any) => [a.user_id, a]));
  const allSchemeIds = Array.from(new Set<string>((assignments ?? []).map((a: any) => a.scheme_id)));
  
  const weekMap = new Map<string, SchemeWeekRow[]>();
  for (const schemeId of allSchemeIds) {
    weekMap.set(schemeId, await loadWeeksForScheme(schemeId));
  }

  for (const uid of userIds) {
    const assignment = assignmentMap.get(uid);
    if (!assignment?.scheme_id) continue;

    const rawScheme = assignment.scheme as { id: string; name: string; color: string } | { id: string; name: string; color: string }[] | null;
    const scheme = Array.isArray(rawScheme) ? rawScheme[0] ?? null : rawScheme;
    const weeks = weekMap.get(assignment.scheme_id) || [];
    const anchor = assignment.anchor_date as string;

    if (weeks.length === 0) continue;

    out[uid] = days.map((dateIso) => {
      const rule = resolveRuleForDate({
        weeks,
        anchorDateIso: anchor,
        targetDateIso: dateIso,
      });
      if (!rule) return { date: dateIso, shift: { hasRule: false } as ShiftDayResult };
      const mult = multiplierFromRule(rule as ShiftDayRuleRow);
      return {
        date: dateIso,
        shift: {
          hasRule: true,
          start_time: rule.start_time,
          end_time: rule.end_time,
          rate_kind: rule.rate_kind,
          premium_percent: rule.premium_percent,
          hourly_rate_multiplier: mult,
          week_index: rule.week_index,
          scheme_id: assignment.scheme_id,
          scheme_name: scheme?.name ?? '',
          scheme_color: scheme?.color ?? '#64748b',
        } as ShiftDayResult,
      };
    });
  }

  return out;
}

export type AbsenceInfo = {
  type: 'VACATION' | 'SICK_LEAVE';
  leaveRequestId: string;
};

export async function getAbsenceForDateAction(userId: string, branchId: string, dateIso: string): Promise<AbsenceInfo | null> {
  await requireAuth();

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
        type: (r.request_type as 'VACATION' | 'SICK_LEAVE') || 'VACATION',
        leaveRequestId: r.id as string,
      };
    }
  }
  return null;
}

export async function getMyShiftPreviewAction(branchId?: string | null) {
  const authUser = await requireAuth();
  const bid =
    branchId ||
    authUser.companyRoles.find((r: { branch_id: string | null }) => r.branch_id)?.branch_id ||
    null;
  if (!bid) return { today: null as ShiftDayResult | null, tomorrow: null as ShiftDayResult | null };

  const today = warsawTodayIso();
  const tomorrow = addCalendarDaysIso(today, 1);

  const [t1, t2] = await Promise.all([
    getShiftDayForUserAction(authUser.id, bid, today),
    getShiftDayForUserAction(authUser.id, bid, tomorrow),
  ]);

  return { today: t1, tomorrow: t2 };
}
