'use client';

import { Plus, Save, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { DayDraft, WeekDraft } from './shift-schemes-editor.types';
import { DAY_LABELS } from './shift-schemes-editor.types';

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

export function ShiftSchemeEditorClassic({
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
    <Card className="p-4 sm:p-5 space-y-4 border-border/80">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label="Nazwa schematu" value={name} onChange={(e) => setName(e.target.value)} placeholder="np. Zmiana A" />
        <div>
          <label className="text-sm font-medium text-foreground">Kolor</label>
          <div className="flex gap-2 mt-1">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-10 w-14 rounded-lg border border-border cursor-pointer"
            />
            <input
              className="flex-1 rounded-xl border border-border bg-input px-3 py-2 text-sm"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
          </div>
        </div>
      </div>

      {weeks.map((week, wi) => (
        <div key={wi} className="border border-border rounded-xl p-4 space-y-3 bg-muted/5">
          <div className="flex items-center justify-between">
            <Badge variant="secondary">Tydzień {wi + 1}</Badge>
            {weeks.length > 1 && (
              <button type="button" className="text-xs text-destructive hover:underline" onClick={() => removeWeek(wi)}>
                Usuń tydzień
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {week.days.map((day, di) => (
              <div
                key={day.day_of_week}
                className={[
                  'rounded-lg border p-3 transition-all',
                  day.is_day_off ? 'border-border/40 bg-muted/20 opacity-70' : 'border-border/80 bg-muted/10',
                ].join(' ')}
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-foreground">{DAY_LABELS[day.day_of_week]}</p>
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={day.is_day_off}
                      onChange={(e) =>
                        updateDay(wi, di, {
                          is_day_off: e.target.checked,
                          rate_kind: 'NORMAL',
                          premium_percent: null,
                        })
                      }
                      className="rounded w-3.5 h-3.5"
                    />
                    Wolny
                  </label>
                </div>

                {!day.is_day_off && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="time"
                        className="rounded-lg border border-border bg-input px-2 py-1.5 text-sm"
                        value={day.start_time}
                        onChange={(e) => updateDay(wi, di, { start_time: e.target.value })}
                      />
                      <input
                        type="time"
                        className="rounded-lg border border-border bg-input px-2 py-1.5 text-sm"
                        value={day.end_time}
                        onChange={(e) => updateDay(wi, di, { end_time: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <input
                          type="radio"
                          checked={day.rate_kind === 'NORMAL'}
                          onChange={() => updateDay(wi, di, { rate_kind: 'NORMAL', premium_percent: null })}
                        />
                        Normalna
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <input
                          type="radio"
                          checked={day.rate_kind === 'PREMIUM'}
                          onChange={() =>
                            updateDay(wi, di, { rate_kind: 'PREMIUM', premium_percent: day.premium_percent ?? 0 })
                          }
                        />
                        Premia %
                      </label>
                      {day.rate_kind === 'PREMIUM' && (
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          className="w-20 rounded-lg border border-border bg-input px-2 py-1 text-xs"
                          value={day.premium_percent ?? ''}
                          onChange={(e) =>
                            updateDay(wi, di, { premium_percent: e.target.value === '' ? null : Number(e.target.value) })
                          }
                        />
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={addWeek} className="gap-1">
          <Plus className="w-4 h-4" />
          Dodaj kolejny tydzień
        </Button>
        <Button type="button" onClick={onSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Zapisz schemat
        </Button>
        {editingId && (
          <Button type="button" variant="ghost" className="text-destructive" onClick={onDelete}>
            <Trash2 className="w-4 h-4" />
            Usuń
          </Button>
        )}
      </div>
    </Card>
  );
}
