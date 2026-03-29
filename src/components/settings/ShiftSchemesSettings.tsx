'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CalendarClock, Plus, LayoutGrid, List } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  listShiftSchemesForBranchAction,
  upsertShiftSchemeFullAction,
  deleteShiftSchemeAction,
  getShiftSchemeDetailAction,
} from '@/modules/shift-schemes/shift-schemes.actions';
import type { DayDraft, WeekDraft } from './shift-schemes/shift-schemes-editor.types';
import { emptyWeek } from './shift-schemes/shift-schemes-editor.types';
import { ShiftSchemeEditorClassic } from './shift-schemes/ShiftSchemeEditorClassic';
import { ShiftSchemeEditorVisual } from './shift-schemes/ShiftSchemeEditorVisual';

const STORAGE_KEY = 'urneo-shift-scheme-editor-mode';

type EditorMode = 'classic' | 'visual';

function readStoredMode(): EditorMode {
  if (typeof window === 'undefined') return 'visual';
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'classic' || v === 'visual') return v;
  } catch {
    /* ignore */
  }
  return 'visual';
}

export function ShiftSchemesSettings({ branchId, isAdmin }: { branchId: string; isAdmin: boolean }) {
  const [list, setList] = useState<Array<{ id: string; name: string; color: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#64748b');
  const [weeks, setWeeks] = useState<WeekDraft[]>([emptyWeek(0)]);
  const [editorMode, setEditorMode] = useState<EditorMode>('visual');

  useEffect(() => {
    setEditorMode(readStoredMode());
  }, []);

  function setModeAndStore(m: EditorMode) {
    setEditorMode(m);
    try {
      localStorage.setItem(STORAGE_KEY, m);
    } catch {
      /* ignore */
    }
  }

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const rows = await listShiftSchemesForBranchAction(branchId);
      setList(rows as { id: string; name: string; color: string }[]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Błąd');
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    load();
  }, [load]);

  async function openEdit(id: string | 'new') {
    setShowForm(true);
    if (id === 'new') {
      setEditingId(null);
      setName('');
      setColor('#64748b');
      setWeeks([emptyWeek(0)]);
      return;
    }
    try {
      const detail = await getShiftSchemeDetailAction(id);
      setEditingId(id);
      setName(detail.scheme.name);
      setColor(detail.scheme.color || '#64748b');
      const wks = (detail.weeks as any[]).map((w: any, i: number) => ({
        week_index: w.week_index ?? i,
        savedDays: (w.shift_scheme_day_rules || []).map((r: any) => ({
          day_of_week: r.day_of_week,
          start_time: String(r.start_time).slice(0, 5),
          end_time: String(r.end_time).slice(0, 5),
          rate_kind: r.rate_kind as 'NORMAL' | 'PREMIUM',
          premium_percent: r.premium_percent != null ? Number(r.premium_percent) : null,
          is_day_off: false,
        })),
      }));
      if (wks.length === 0) setWeeks([emptyWeek(0)]);
      else {
        const merged = wks.map((wk, idx) => {
          const full = emptyWeek(idx);
          const savedDaySet = new Set(wk.savedDays.map((d: DayDraft) => d.day_of_week));
          for (let di = 0; di < full.days.length; di++) {
            const dow = full.days[di].day_of_week;
            const savedDay = wk.savedDays.find((d: DayDraft) => d.day_of_week === dow);
            if (savedDay) {
              full.days[di] = savedDay;
            } else if (savedDaySet.size > 0) {
              // If any rules were saved but this day has none → it's a day off
              full.days[di] = { ...full.days[di], is_day_off: true };
            }
          }
          return { week_index: wk.week_index, days: full.days };
        });
        setWeeks(merged);
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Błąd');
    }
  }

  function addWeek() {
    setWeeks((prev) => [...prev, emptyWeek(prev.length)]);
  }

  function removeWeek(wi: number) {
    setWeeks((prev) => prev.filter((_, i) => i !== wi));
  }

  function updateDay(wi: number, di: number, patch: Partial<DayDraft>) {
    setWeeks((prev) => {
      const next = [...prev];
      const days = [...next[wi].days];
      days[di] = { ...days[di], ...patch };
      if (patch.rate_kind === 'NORMAL') days[di].premium_percent = null;
      next[wi] = { ...next[wi], days };
      return next;
    });
  }

  async function handleSave() {
    if (!name.trim()) {
      toast.error('Podaj nazwę');
      return;
    }
    try {
      setSaving(true);
      await upsertShiftSchemeFullAction({
        branchId,
        schemeId: editingId,
        name: name.trim(),
        color,
        weeks: weeks.map((w, i) => ({
          week_index: i,
          days: w.days.map((d) => ({
            day_of_week: d.day_of_week,
            start_time: d.start_time,
            end_time: d.end_time,
            rate_kind: d.rate_kind,
            premium_percent: d.rate_kind === 'PREMIUM' ? d.premium_percent ?? 0 : null,
            is_day_off: d.is_day_off,
          })),
        })),
      });
      toast.success('Zapisano schemat');
      await load();
      setEditingId(null);
      setShowForm(false);
      setName('');
      setWeeks([emptyWeek(0)]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Błąd zapisu');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editingId) return;
    if (!confirm('Usunąć schemat?')) return;
    try {
      await deleteShiftSchemeAction(editingId);
      toast.success('Usunięto');
      await load();
      setEditingId(null);
      setShowForm(false);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Błąd');
    }
  }

  if (!isAdmin) {
    return <p className="text-sm text-muted-foreground p-6">Tylko administrator oddziału może zarządzać schematami zmian.</p>;
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin text-muted-foreground" />
      </div>
    );
  }

  const editorProps = {
    name,
    setName,
    color,
    setColor,
    weeks,
    addWeek,
    removeWeek,
    updateDay,
    onSave: handleSave,
    saving,
    editingId,
    onDelete: handleDelete,
  };

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Schematy zmian pracowniczych</h3>
            <p className="text-xs text-muted-foreground max-w-xl">
              Zdefiniuj tygodnie cyklu, godziny i stawki (normalna / premia %). Oba edytory zapisują ten sam schemat — wybierz wygodny widok.
            </p>
          </div>
        </div>

        <div
          className="inline-flex rounded-xl border border-border bg-muted/30 p-1 flex-shrink-0"
          role="group"
          aria-label="Tryb edycji schematu"
        >
          <button
            type="button"
            onClick={() => setModeAndStore('visual')}
            className={[
              'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
              editorMode === 'visual' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            ].join(' ')}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Widok graficzny
          </button>
          <button
            type="button"
            onClick={() => setModeAndStore('classic')}
            className={[
              'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
              editorMode === 'classic' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            ].join(' ')}
          >
            <List className="w-3.5 h-3.5" />
            Lista (klasyczna)
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {list.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => openEdit(s.id)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card hover:border-primary/30 text-sm"
          >
            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
            {s.name}
          </button>
        ))}
        <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => openEdit('new')}>
          <Plus className="w-4 h-4" />
          Nowy schemat
        </Button>
      </div>

      {showForm && (
        <>
          {editorMode === 'classic' ? <ShiftSchemeEditorClassic {...editorProps} /> : <ShiftSchemeEditorVisual {...editorProps} />}
        </>
      )}
    </div>
  );
}
