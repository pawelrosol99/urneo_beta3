/** Poniedziałek = 0 … niedziela = 6 (PL) */
export function dayOfWeekMon0FromIsoDate(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (dt.getDay() + 6) % 7;
}

/** Poniedziałek tygodnia zawierającego `isoDate` (YYYY-MM-DD, lokalna data kalendarzowa). */
export function mondayOfWeekIso(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - dow);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function diffWeeksBetweenMondays(anchorMondayIso: string, targetMondayIso: string): number {
  const a = new Date(anchorMondayIso + 'T12:00:00');
  const b = new Date(targetMondayIso + 'T12:00:00');
  return Math.round((b.getTime() - a.getTime()) / (7 * 24 * 60 * 60 * 1000));
}

export type ShiftDayRuleRow = {
  day_of_week: number;
  start_time: string;
  end_time: string;
  rate_kind: 'NORMAL' | 'PREMIUM';
  premium_percent: number | null;
};

export type SchemeWeekRow = {
  id: string;
  week_index: number;
  shift_scheme_day_rules: ShiftDayRuleRow[] | null;
};

export function pickWeekIndex(totalWeeks: number, weeksSinceAnchor: number): number {
  if (totalWeeks <= 0) return 0;
  const m = ((weeksSinceAnchor % totalWeeks) + totalWeeks) % totalWeeks;
  return m;
}

export function resolveRuleForDate(params: {
  weeks: SchemeWeekRow[];
  anchorDateIso: string;
  targetDateIso: string;
}): (ShiftDayRuleRow & { week_index: number }) | null {
  const sorted = [...params.weeks].sort((a, b) => a.week_index - b.week_index);
  if (sorted.length === 0) return null;

  const anchorMon = mondayOfWeekIso(params.anchorDateIso);
  const targetMon = mondayOfWeekIso(params.targetDateIso);
  const wdiff = diffWeeksBetweenMondays(anchorMon, targetMon);
  const wiSlot = pickWeekIndex(sorted.length, wdiff);
  const week = sorted[wiSlot];
  if (!week) return null;

  const dow = dayOfWeekMon0FromIsoDate(params.targetDateIso);
  const rules = week.shift_scheme_day_rules ?? [];
  const rule = rules.find((r) => r.day_of_week === dow);
  if (!rule) return null;

  return { ...rule, week_index: week.week_index };
}

export function multiplierFromRule(rule: ShiftDayRuleRow): number {
  if (rule.rate_kind === 'NORMAL' || rule.premium_percent == null) return 1;
  return 1 + Number(rule.premium_percent) / 100;
}
