'use client';

import { Plus, Save, Loader2, Trash2, Moon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { DayDraft, WeekDraft } from './shift-schemes-editor.types';
import { DAY_LABELS_SHORT } from './shift-schemes-editor.types';

type Props = {
  name: string;
  setName: (v: string) => void;
  color: string;
  setColor: (v: string) => void;
  weeks: WeekDraft[];
  addWeek: () => void;
  removeWeek: (wi: number) => void;
  updateDay: (wi: number, di: number, patch: Partial<DayDraft>) => void;
  onSave: () => void;
  saving: boolean;
  editingId: string | null;
  onDelete: () => void;
};

export function ShiftSchemeEditorVisual({
  name,
  setName,
  color,
  setColor,
  weeks,
  addWeek,
  removeWeek,
  updateDay,
  onSave,
  saving,
  editingId,
  onDelete,
}: Props) {
  return (
    <div className="rounded-2xl border border-border/80 bg-card/50 overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-border/60 bg-muted/20">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1 min-w-0">
            <label className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">Nazwa schematu</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="np. Zmiana A"
              className="mt-1 w-full text-lg font-semibold text-foreground bg-transparent border-0 border-b border-transparent focus:border-primary focus:ring-0 outline-none pb-1 placeholder:text-muted-foreground/50"
            />
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">Kolor</span>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-10 w-12 rounded-xl border border-border cursor-pointer shadow-sm"
            />
            <input
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-28 rounded-xl border border-border bg-background px-2 py-2 text-xs font-mono"
            />
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-6">
        {weeks.map((week, wi) => (
          <div key={wi} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Cykl</span>
                <Badge variant="secondary" className="font-mono text-xs">
                  Tydzień {wi + 1} / {weeks.length}
                </Badge>
              </div>
              {weeks.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeWeek(wi)}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                >
                  Usuń ten tydzień
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {week.days.map((day, di) => (
                <div
                  key={day.day_of_week}
                  className={[
                    'group relative flex flex-col rounded-2xl border p-3 shadow-sm transition-all',
                    day.is_day_off
                      ? 'border-border/40 bg-muted/30 opacity-70'
                      : 'border-border/70 bg-background/80 hover:border-primary/40 hover:shadow-md',
                  ].join(' ')}
                  style={day.is_day_off ? {} : { borderTopColor: color, borderTopWidth: '3px' }}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 text-center">
                    {DAY_LABELS_SHORT[day.day_of_week]}
                  </p>

                  {day.is_day_off ? (
                    <div className="flex flex-col items-center justify-center flex-1 gap-1 py-3">
                      <Moon className="w-5 h-5 text-muted-foreground/50" />
                      <span className="text-[9px] uppercase tracking-wider text-muted-foreground/60 font-semibold">Wolny</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col items-center gap-1 mb-3">
                        <input
                          type="time"
                          value={day.start_time}
                          onChange={(e) => updateDay(wi, di, { start_time: e.target.value })}
                          className="w-full text-center text-sm font-semibold tabular-nums bg-muted/40 border-0 rounded-lg px-1 py-1.5 focus:ring-2 focus:ring-primary/30"
                        />
                        <span className="text-[10px] text-muted-foreground">—</span>
                        <input
                          type="time"
                          value={day.end_time}
                          onChange={(e) => updateDay(wi, di, { end_time: e.target.value })}
                          className="w-full text-center text-sm font-semibold tabular-nums bg-muted/40 border-0 rounded-lg px-1 py-1.5 focus:ring-2 focus:ring-primary/30"
                        />
                      </div>
                      <div className="mt-auto flex flex-col gap-1.5">
                        <div className="flex rounded-lg bg-muted/50 p-0.5">
                          <button
                            type="button"
                            onClick={() => updateDay(wi, di, { rate_kind: 'NORMAL', premium_percent: null })}
                            className={[
                              'flex-1 rounded-md py-1.5 text-[10px] font-medium transition-all',
                              day.rate_kind === 'NORMAL'
                                ? 'bg-background text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground',
                            ].join(' ')}
                          >
                            Norma
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateDay(wi, di, { rate_kind: 'PREMIUM', premium_percent: day.premium_percent ?? 25 })
                            }
                            className={[
                              'flex-1 rounded-md py-1.5 text-[10px] font-medium transition-all',
                              day.rate_kind === 'PREMIUM'
                                ? 'bg-background text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground',
                            ].join(' ')}
                          >
                            Premia
                          </button>
                        </div>
                        {day.rate_kind === 'PREMIUM' && (
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              value={day.premium_percent ?? ''}
                              onChange={(e) =>
                                updateDay(wi, di, {
                                  premium_percent: e.target.value === '' ? null : Number(e.target.value),
                                })
                              }
                              className="w-full text-center text-xs font-medium rounded-lg border border-border/80 bg-background py-1"
                            />
                            <span className="text-[10px] text-muted-foreground">%</span>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {/* Day-off toggle */}
                  <button
                    type="button"
                    onClick={() => updateDay(wi, di, {
                      is_day_off: !day.is_day_off,
                      rate_kind: 'NORMAL',
                      premium_percent: null,
                    })}
                    title={day.is_day_off ? 'Ustaw jako dzień roboczy' : 'Oznacz jako dzień wolny'}
                    className={[
                      'mt-2 w-full rounded-lg py-1 text-[9px] font-semibold uppercase tracking-wider transition-all',
                      day.is_day_off
                        ? 'bg-primary/10 text-primary hover:bg-primary/20'
                        : 'bg-muted/30 text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    ].join(' ')}
                  >
                    {day.is_day_off ? '✓ Wolny' : 'Wolny dzień'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/50">
          <Button type="button" variant="outline" size="sm" onClick={addWeek} className="gap-1.5 rounded-xl">
            <Plus className="w-4 h-4" />
            Kolejny tydzień cyklu
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={onSave} disabled={saving} className="gap-2 rounded-xl">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Zapisz schemat
            </Button>
            {editingId && (
              <Button type="button" variant="ghost" className="text-destructive rounded-xl" onClick={onDelete}>
                <Trash2 className="w-4 h-4" />
                Usuń
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
