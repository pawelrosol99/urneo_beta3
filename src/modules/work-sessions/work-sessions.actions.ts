'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { dayOfWeekMon0FromIsoDate } from '@/modules/shift-schemes/shift-resolver';
import { getShiftDayForUserAction, getAbsenceForDateAction } from '@/modules/shift-schemes/shift-schemes.actions';

export interface WorkSession {
  id: string;
  user_id: string;
  branch_id: string;
  company_id: string;
  started_at: string;
  ended_at: string | null;
  updated_at: string;
  hourly_rate_multiplier?: number | null;
  premium_percent?: number | null;
  expected_start_time?: string | null;
  expected_end_time?: string | null;
  shift_scheme_id?: string | null;
  shift_scheme_week_index?: number | null;
  shift_day_of_week?: number | null;
  absence_type?: string | null;
  absence_leave_request_id?: string | null;
  started_despite_absence?: boolean | null;
}

function warsawTodayIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Warsaw' });
}

async function buildSessionInsertPayload(
  userId: string,
  branchId: string,
  companyId: string,
  forceDespiteAbsence: boolean
) {
  const today = warsawTodayIso();
  const [shift, absence, activePeriodRes] = await Promise.all([
    getShiftDayForUserAction(userId, branchId, today),
    getAbsenceForDateAction(userId, branchId, today),
    supabase.from('payroll_periods').select('id').eq('branch_id', branchId).eq('status', 'OPEN').maybeSingle(),
  ]);

  if (absence && !forceDespiteAbsence) {
    return {
      blocked: true as const,
      absence,
      shift,
    };
  }

  const dow = dayOfWeekMon0FromIsoDate(today);
  const activePeriodId = activePeriodRes?.data?.id ?? null;

  const base: Record<string, unknown> = {
    user_id: userId,
    company_id: companyId,
    branch_id: branchId,
    period_id: activePeriodId,
    started_at: new Date().toISOString(),
    hourly_rate_multiplier: 1,
    premium_percent: null,
    expected_start_time: null,
    expected_end_time: null,
    shift_scheme_id: null,
    shift_scheme_week_index: null,
    shift_day_of_week: null,
    absence_type: absence ? absence.type : null,
    absence_leave_request_id: absence ? absence.leaveRequestId : null,
    started_despite_absence: !!(absence && forceDespiteAbsence),
  };

  if (shift.hasRule) {
    base.hourly_rate_multiplier = shift.hourly_rate_multiplier;
    base.premium_percent = shift.premium_percent;
    base.expected_start_time = shift.start_time.length === 5 ? `${shift.start_time}:00` : shift.start_time;
    base.expected_end_time = shift.end_time.length === 5 ? `${shift.end_time}:00` : shift.end_time;
    base.shift_scheme_id = shift.scheme_id;
    base.shift_scheme_week_index = shift.week_index;
    base.shift_day_of_week = dow;
  }

  return { blocked: false as const, insert: base, shift, absence };
}

export async function previewWorkSessionStartAction(branchId: string) {
  const authUser = await requireAuth();
  const { data: role } = await supabase
    .from('user_company_roles')
    .select('company_id')
    .eq('user_id', authUser.id)
    .eq('branch_id', branchId)
    .maybeSingle();

  if (!role) throw new Error('Nie jesteĹ› przypisany do tego oddziaĹ‚u');

  const today = warsawTodayIso();
  const [shift, absence] = await Promise.all([
    getShiftDayForUserAction(authUser.id, branchId, today),
    getAbsenceForDateAction(authUser.id, branchId, today),
  ]);

  return { shift, absence, today };
}

export async function getWorkSessionsAction(branchId: string): Promise<{ active: WorkSession | null; sessions: WorkSession[] }> {
  const authUser = await requireAuth();

  const { data: roles } = await supabase
    .from('user_company_roles')
    .select('company_id')
    .eq('user_id', authUser.id)
    .eq('branch_id', branchId)
    .limit(1);

  if (!roles?.length) throw new Error('Nie jesteĹ› przypisany do tego oddziaĹ‚u');

  const { data: sessions, error } = await supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', authUser.id)
    .eq('branch_id', branchId)
    .order('started_at', { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);

  const active = (sessions ?? []).find((s: WorkSession) => !s.ended_at) ?? null;
  const list = (sessions ?? []).filter((s: WorkSession) => s.ended_at);

  return { active, sessions: list };
}

export async function startWorkSessionAction(branchId: string, options?: { forceDespiteAbsence?: boolean }) {
  const authUser = await requireAuth();

  const { data: role } = await supabase
    .from('user_company_roles')
    .select('company_id')
    .eq('user_id', authUser.id)
    .eq('branch_id', branchId)
    .maybeSingle();

  if (!role) throw new Error('Nie jesteĹ› przypisany do tego oddziaĹ‚u');

  const { data: active } = await supabase
    .from('work_sessions')
    .select('id')
    .eq('user_id', authUser.id)
    .eq('branch_id', branchId)
    .is('ended_at', null)
    .maybeSingle();

  if (active) throw new Error('Masz juĹĽ aktywnÄ… sesjÄ™. ZakoĹ„cz jÄ… przed rozpoczÄ™ciem nowej.');

  const payload = await buildSessionInsertPayload(authUser.id, branchId, role.company_id, !!options?.forceDespiteAbsence);
  if (payload.blocked) {
    const t = payload.absence?.type === 'SICK_LEAVE' ? 'zwolnienie lekarskie' : 'urlop';
    const err = new Error(
      `Na dziĹ› masz zaplanowany ${t}. Oznacz, czy mimo to rozpoczÄ…Ä‡ pracÄ™.`
    ) as Error & { code?: string; absenceType?: string; leaveRequestId?: string };
    err.code = 'ABSENCE';
    err.absenceType = payload.absence?.type;
    err.leaveRequestId = payload.absence?.leaveRequestId;
    throw err;
  }

  const { data: inserted, error } = await supabase
    .from('work_sessions')
    .insert(payload.insert as never)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted;
}

export async function endWorkSessionAction(branchId: string) {
  const authUser = await requireAuth();

  const { data: active } = await supabase
    .from('work_sessions')
    .select('id')
    .eq('user_id', authUser.id)
    .eq('branch_id', branchId)
    .is('ended_at', null)
    .maybeSingle();

  if (!active) throw new Error('Brak aktywnej sesji');

  const now = new Date().toISOString();
  const { data: updated, error } = await supabase
    .from('work_sessions')
    .update({ ended_at: now, updated_at: now })
    .eq('id', active.id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return updated;
}

export async function getMyGlobalActiveWorkSessionAction() {
  const authUser = await requireAuth();
  const { data, error } = await supabase
    .from('work_sessions')
    .select('id, started_at, branch:branches(id, name)')
    .eq('user_id', authUser.id)
    .is('ended_at', null)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function toggleGlobalWorkSessionAction(options?: { forceDespiteAbsence?: boolean }) {
  const authUser = await requireAuth();

  const { data: active } = await supabase
    .from('work_sessions')
    .select('id, branch_id')
    .eq('user_id', authUser.id)
    .is('ended_at', null)
    .maybeSingle();

  if (active) {
    const now = new Date().toISOString();
    const { error } = await supabase.from('work_sessions').update({ ended_at: now, updated_at: now }).eq('id', active.id);
    if (error) throw new Error(error.message);
    return null;
  }

  const { data: roles } = await supabase
    .from('user_company_roles')
    .select('branch_id, company_id')
    .eq('user_id', authUser.id)
    .not('branch_id', 'is', null)
    .limit(1);

  if (!roles || roles.length === 0) throw new Error('Nie jesteĹ› pracownikiem ĹĽadnego oddziaĹ‚u.');
  const role = roles[0];
  const branchId = role.branch_id as string;

  const payload = await buildSessionInsertPayload(authUser.id, branchId, role.company_id as string, !!options?.forceDespiteAbsence);
  if (payload.blocked) {
    const t = payload.absence?.type === 'SICK_LEAVE' ? 'zwolnienie lekarskie' : 'urlop';
    const err = new Error(
      `Na dziĹ› masz zaplanowany ${t}. Oznacz, czy mimo to rozpoczÄ…Ä‡ pracÄ™.`
    ) as Error & { code?: string; absenceType?: string; leaveRequestId?: string };
    err.code = 'ABSENCE';
    err.absenceType = payload.absence?.type;
    err.leaveRequestId = payload.absence?.leaveRequestId;
    throw err;
  }

  const { data: inserted, error } = await supabase
    .from('work_sessions')
    .insert(payload.insert as never)
    .select('id, started_at, branch:branches(id, name)')
    .single();

  if (error) throw new Error(error.message);
  return inserted;
}
