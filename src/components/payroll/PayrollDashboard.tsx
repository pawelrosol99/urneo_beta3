'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Banknote, CalendarDays, Loader2, Plus, Clock, TrendingUp, Calendar } from 'lucide-react';
import { getPayrollSummaryAction, addSalaryAdvanceAction } from '@/modules/payroll/payroll.actions';
import {
  getPayrollPeriodMetaAction,
  recomputePayrollRollupAction,
  closePayrollPeriodAction,
} from '@/modules/payroll/payroll-periods.actions';
import type { PayrollPeriodRow } from '@/modules/payroll/payroll-periods.service';
import { runDeduped } from '@/lib/inflight-promise';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { SchedulesCalendar } from './SchedulesCalendar';

interface Props {
  branchId?: string | null;
  shopId?: string | null;
  companyId?: string | null;
  isAdmin: boolean;
}

export function PayrollDashboard({ branchId, shopId, companyId, isAdmin }: Props) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [summary, setSummary] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [periodStr, setPeriodStr] = useState('');
  const [mode, setMode] = useState<'FINANCES' | 'SCHEDULES'>('FINANCES');
  const [isoDates, setIsoDates] = useState({ start: '', end: '' });
  const [periodMeta, setPeriodMeta] = useState<PayrollPeriodRow | null>(null);
  const [periodActionLoading, setPeriodActionLoading] = useState(false);

  // Advance Modal
  const [advanceModalUser, setAdvanceModalUser] = useState<any>(null);
  const [advanceAmount, setAdvanceAmount] = useState('');
  const [advanceNotes, setAdvanceNotes] = useState('');
  const [savingAdvance, setSavingAdvance] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const payrollKey = `${branchId ?? ''}\t${shopId ?? ''}\t${companyId ?? ''}\t${year}\t${month}`;
      const [data, meta] = await Promise.all([
        runDeduped('payroll-summary', payrollKey, () =>
          getPayrollSummaryAction({ branchId, shopId, companyId, year, month })
        ),
        getPayrollPeriodMetaAction({ branchId, shopId, year, month }).catch(() => null),
      ]);
      setSummary(data);
      setPeriodMeta(meta);
      if (data.length > 0 && data[0].period) {
        const d1 = new Date(data[0].period.startDateIso);
        const d2 = new Date(data[0].period.endDateIso);
        // format nicely: '10 Feb 2026 - 9 Mar 2026'
        setPeriodStr(`${d1.toLocaleDateString('pl-PL')}  -  ${d2.toLocaleDateString('pl-PL')}`);
        setIsoDates({ start: data[0].period.startDateIso, end: data[0].period.endDateIso });
      } else {
        setPeriodStr('');
        setIsoDates({ start: '', end: '' });
      }
    } catch (err: any) {
      toast.error(err.message || 'Błąd ładowania danych płacowych');
    } finally {
      setLoading(false);
    }
  }, [branchId, shopId, companyId, year, month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else { setMonth(m => m - 1); }
  }

  function nextMonth() {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else { setMonth(m => m + 1); }
  }

  async function handleAddAdvance(e: React.FormEvent) {
    e.preventDefault();
    if (!advanceModalUser) return;
    const amt = parseFloat(advanceAmount);
    if (!amt || amt <= 0) {
      toast.error('Podaj poprawną kwotę');
      return;
    }

    setSavingAdvance(true);
    try {
      await addSalaryAdvanceAction({
        userId: advanceModalUser.id,
        branchId: branchId || null,
        shopId: shopId || null,
        amount: amt,
        notes: advanceNotes,
        givenAt: new Date().toISOString()
      });
      toast.success('Zaliczka dodana pomyślnie!');
      setAdvanceModalUser(null);
      setAdvanceAmount('');
      setAdvanceNotes('');
      await loadData(); // refresh amounts
    } catch (err: any) {
      toast.error(err.message || 'Błąd dodawania zaliczki');
    } finally {
      setSavingAdvance(false);
    }
  }

  const monthNames = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];

  const periodLocked = periodMeta?.status === 'CLOSED';

  const viewTabs = [
    { id: 'FINANCES' as const, label: 'Lista płac', icon: <Banknote className="w-3.5 h-3.5" /> },
    { id: 'SCHEDULES' as const, label: 'Grafik pracowniczy', icon: <Calendar className="w-3.5 h-3.5" /> },
  ];

  async function handleRecomputeRollup() {
    if (!branchId && !shopId) return;
    setPeriodActionLoading(true);
    try {
      await recomputePayrollRollupAction({ branchId, shopId, year, month });
      toast.success('Przeliczono zestawienie dzienne');
      await loadData();
    } catch (e: any) {
      toast.error(e.message || 'Błąd przeliczenia');
    } finally {
      setPeriodActionLoading(false);
    }
  }

  async function handleClosePeriod() {
    if (!branchId && !shopId) return;
    if (!confirm('Zamknąć okres rozliczeniowy? Lista płac zostanie zapisana jako migawka (do wglądu).')) return;
    setPeriodActionLoading(true);
    try {
      await closePayrollPeriodAction({ branchId, shopId, year, month });
      toast.success('Okres zamknięty');
      await loadData();
    } catch (e: any) {
      toast.error(e.message || 'Błąd zamykania okresu');
    } finally {
      setPeriodActionLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Banknote className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground">Księgowość</h2>
          <p className="text-sm text-muted-foreground">Lista płac i grafik pracowniczy dla zespołu</p>
        </div>
      </div>

      <div className="flex gap-2 bg-card p-1.5 rounded-2xl border border-border overflow-x-auto shadow-sm">
        {viewTabs.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={[
              'flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all',
              mode === id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted',
            ].join(' ')}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card border border-border rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-foreground">Okres rozliczeniowy</h2>
            <p className="text-xs text-muted-foreground">{periodStr || 'obliczanie…'}</p>
            {periodMeta && (
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Status okresu:{' '}
                <span className={periodLocked ? 'text-amber-600 font-medium' : 'text-emerald-600 font-medium'}>
                  {periodLocked ? 'Zamknięty (migawka)' : 'Otwarty'}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-stretch sm:items-end gap-2 w-full sm:w-auto">
          {isAdmin && mode === 'FINANCES' && (branchId || shopId) && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={periodActionLoading || periodLocked}
                onClick={handleRecomputeRollup}
              >
                {periodActionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                Przelicz dzienne
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={periodActionLoading || periodLocked}
                onClick={handleClosePeriod}
              >
                Zamknij okres
              </Button>
            </div>
          )}
          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={prevMonth}
              className="p-2 border border-border rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="w-32 text-center font-medium text-sm">
              {monthNames[month - 1]} {year}
            </div>
            <button
              type="button"
              onClick={nextMonth}
              className="p-2 border border-border rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : summary.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-border text-muted-foreground">
          Brak pracowników przypisanych do tego podmiotu.
        </div>
      ) : mode === 'FINANCES' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {summary.map((row) => (
            <div key={row.user.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
              {/* User Header */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden font-bold text-primary text-sm shrink-0">
                  {row.user.photo_url ? (
                    <img src={row.user.photo_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    `${row.user.first_name?.[0] || ''}${row.user.last_name?.[0] || ''}`
                  )}
                </div>
                <div className="flex-1 truncate">
                  <p className="text-sm font-semibold text-foreground truncate">{row.user.first_name} {row.user.last_name}</p>
                  <p className="text-xs text-muted-foreground truncate">{row.user.email}</p>
                </div>
                {isAdmin && !periodLocked && (
                  <button 
                    onClick={() => setAdvanceModalUser(row.user)}
                    className="p-1.5 bg-yellow-500/10 text-yellow-600 rounded-lg hover:bg-yellow-500/20 transition-colors shrink-0"
                    title="Dodaj zaliczkę"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-2 mt-2">
                <div className="bg-muted/30 rounded-xl p-3 flex border border-border/50 items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Zegar (Godz.)</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">{row.totalHours}</p>
                    {typeof row.sessionCount === 'number' && (
                      <p className="text-[10px] text-muted-foreground mt-0.5">{row.sessionCount} sesji</p>
                    )}
                  </div>
                  <Clock className="w-4 h-4 text-muted-foreground opacity-50" />
                </div>
                <div className="bg-muted/30 rounded-xl p-3 flex border border-border/50 items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Stawka/h</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">{row.hourlyRate} zł</p>
                  </div>
                  <TrendingUp className="w-4 h-4 text-muted-foreground opacity-50" />
                </div>

                <div className="bg-muted/30 rounded-xl p-3 flex border border-border/50 items-center justify-between col-span-2 mt-1">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Podstawa (Brutto)</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">{row.basePay.toFixed(2)} zł</p>
                  </div>
                </div>
              </div>

              <hr className="border-border" />

              {Array.isArray(row.supplementLines) && row.supplementLines.length > 0 && (
                <div className="rounded-lg border border-border/50 bg-muted/15 px-2 py-1.5 text-[10px]">
                  <p className="text-muted-foreground font-medium mb-1">Dodatki (pozycje)</p>
                  <ul className="space-y-0.5">
                    {row.supplementLines.map(
                      (line: { name: string; amount: number }, i: number) => (
                        <li key={i} className="flex justify-between gap-2 text-foreground">
                          <span className="truncate">{line.name}</span>
                          <span className="text-green-600 font-medium shrink-0">+{Number(line.amount).toFixed(2)} zł</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}

              {/* Extras & Minus */}
              <div className="flex justify-between items-center px-1">
                <div>
                  <p className="text-xs text-muted-foreground">Dodatki — suma</p>
                  <p className="text-sm font-semibold text-green-600">+{row.totalSupplements.toFixed(2)} zł</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Zaliczki w okresie</p>
                  <p className="text-sm font-semibold text-red-500">-{row.totalAdvances.toFixed(2)} zł</p>
                </div>
              </div>

              {/* Total Payout */}
              <div className="mt-1 bg-primary/5 border border-primary/20 rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-primary">
                  <Banknote className="w-5 h-5" />
                  <span className="text-sm font-bold uppercase tracking-wide">Do Wypłaty</span>
                </div>
                <p className="text-lg font-black text-foreground">{row.netPayout.toFixed(2)} zł</p>
              </div>

            </div>
          ))}
        </div>
      ) : mode === 'SCHEDULES' && isoDates.start ? (
        <SchedulesCalendar 
          branchId={branchId || null} 
          shopId={shopId || null} 
          startDateIso={isoDates.start} 
          endDateIso={isoDates.end} 
          users={summary.map(s => s.user)} 
          isAdmin={isAdmin} 
        />
      ) : null}

      {/* Advance Modal */}
      <Modal open={!!advanceModalUser} onClose={() => setAdvanceModalUser(null)} title="Dodaj Zaliczkę Pieniężną">
        {advanceModalUser && (
          <form onSubmit={handleAddAdvance} className="flex flex-col gap-4">
            <div className="p-3 bg-muted rounded-xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center font-bold text-primary-foreground text-xs">
                {advanceModalUser.first_name[0]}{advanceModalUser.last_name[0]}
              </div>
              <div>
                <p className="text-sm font-semibold">{advanceModalUser.first_name} {advanceModalUser.last_name}</p>
                <p className="text-xs text-muted-foreground">Wybierz kwotę dla pracownika</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Kwota zaliczki (PLN)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={advanceAmount}
                onChange={e => setAdvanceAmount(e.target.value)}
                placeholder="np. 500.00"
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Notatka (opcjonalnie)</label>
              <input
                type="text"
                value={advanceNotes}
                onChange={e => setAdvanceNotes(e.target.value)}
                placeholder="np. na poczet wyjazdu"
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="flex justify-end gap-2 mt-2">
              <Button type="button" variant="outline" onClick={() => setAdvanceModalUser(null)}>Anuluj</Button>
              <Button type="submit" disabled={savingAdvance}>
                {savingAdvance ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Przyznaj zaliczkę
              </Button>
            </div>
          </form>
        )}
      </Modal>

    </div>
  );
}
