export const DAY_LABELS = ['Pon.', 'Wt.', 'Śr.', 'Czw.', 'Pt.', 'Sob.', 'Niedz.'] as const;
export const DAY_LABELS_SHORT = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'] as const;

export type DayDraft = {
  day_of_week: number;
  start_time: string;
  end_time: string;
  rate_kind: 'NORMAL' | 'PREMIUM';
  premium_percent: number | null;
  is_day_off: boolean;
};

export type WeekDraft = {
  week_index: number;
  days: DayDraft[];
};

export function emptyWeek(idx: number): WeekDraft {
  const days: DayDraft[] = [];
  for (let d = 0; d < 7; d++) {
    days.push({
      day_of_week: d,
      start_time: '08:00',
      end_time: '16:00',
      rate_kind: 'NORMAL',
      premium_percent: null,
      is_day_off: false,
    });
  }
  return { week_index: idx, days };
}
