'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarDays, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface Props {
  entityId: string;
  initialDay: number;
  entityType: 'BRANCH' | 'SHOP';
  isAdmin: boolean;
  onUpdateAction: (id: string, day: number) => Promise<{ ok: boolean }>;
}

export function BillingCycleSettings({
  entityId,
  initialDay,
  entityType,
  isAdmin,
  onUpdateAction,
}: Props) {
  const [day, setDay] = useState<number>(initialDay || 1);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (day < 1 || day > 31) {
      toast.error('Wybierz dzień z zakresu 1-31');
      return;
    }

    setSaving(true);
    try {
      await onUpdateAction(entityId, day);
      toast.success('Pomyślnie zaktualizowano okres rozliczeniowy');
    } catch (err: any) {
      toast.error(err.message || 'Wystąpił błąd podczas zapisu');
    } finally {
      setSaving(false);
    }
  }

  const label =
    entityType === 'BRANCH' ? 'Ustawienia oddziału' : 'Ustawienia sklepu';

  return (
    <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-4">
      <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
        <CalendarDays className="w-5 h-5 text-primary" />
        Okres Rozliczeniowy
      </h2>
      <p className="text-sm text-muted-foreground">
        Ustal, od jakiego dnia miesiąca zaczyna się okres rozliczeniowy w tym{' '}
        {entityType === 'BRANCH' ? 'oddziale' : 'sklepie'}. Wszystkie sesje
        czasu pracy oraz dodatki płacowe będą księgowane na dany &quot;wirtualny&quot; miesiąc
        rozpoczynający się od tego dnia (np. okres 10 stycznia – 9 lutego należy
        do Stycznia).
      </p>

      <div className="rounded-xl border border-border bg-muted/10 p-4 max-w-sm flex items-end gap-4">
        <div className="flex-1">
          <label className="block text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">
            Pierwszy dzień cyklu
          </label>
          <input
            type="number"
            min="1"
            max="31"
            value={day}
            onChange={(e) => setDay(parseInt(e.target.value) || 1)}
            disabled={!isAdmin || saving}
            className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary disabled:opacity-40"
          />
        </div>

        {isAdmin && (
          <Button onClick={handleSave} disabled={saving || day === initialDay}>
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            Zapisz
          </Button>
        )}
      </div>
    </div>
  );
}
