'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import {
  ChevronLeft, ChevronRight, Banknote, CalendarDays, Loader2,
  Clock, TrendingUp, Zap, ArrowDownLeft, Plus, Minus, Timer,
  CheckCircle2, Circle, AlertCircle,
} from 'lucide-react';
import { getMyWorkSessionsForPeriodAction } from '@/modules/payroll/payroll.actions';
import { useAuth } from '@/contexts/AuthContext';

type SessionRow = {
  id: string;
  started_at: string;
  ended_at: string | null;
  durationMinutes: number;
  durationHours: number;
  multiplier: number;
  isPremium: boolean;
  earnedGross: number;
  expected_start_time: string | null;
  expected_end_time: string | null;
  absence_type: string | null;
  isActive: boolean;
};

type PayData = Awaited<ReturnType<typeof getMyWorkSessionsForPeriodAction>>;

const MONTH_NAMES = ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'];

function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0 min';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} godz`;
  return `${h} godz ${m} min`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', weekday: 'short', timeZone: 'Europe/Warsaw' });
}

export function MyPayrollView() {
  const { user } = useAuth();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [data, setData] = useState<PayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSessionTab, setActiveSessionTab] = useState<'sessions' | 'advances' | 'supplements'>('sessions');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const branchRole = user.companyRoles?.find((r) => r.branch_id);
    const shopRole = user.shopRoles?.[0];
    const branchId: string | null = branchRole?.branch_id ?? null;
    const shopId: string | null = !branchId ? (shopRole?.shop_id ?? null) : null;

    if (!branchId && !shopId) {
      setData(null);
      setLoading(false);
      return;
    }

    try {
      const result = await getMyWorkSessionsForPeriodAction({ branchId, shopId, year, month });
      setData(result);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd pobierania danych');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [user, year, month]);

  useEffect(() => { loadData(); }, [loadData]);

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  const s = data?.summary;
  const periodStr = data
    ? `${new Date(data.period.startDateIso).toLocaleDateString('pl-PL')} – ${new Date(data.period.endDateIso).toLocaleDateString('pl-PL')}`
    : '';

  const activeSession = data?.sessions.find((sess: SessionRow) => sess.isActive);

  return (
    <div className="flex flex-col gap-5 max-w-3xl mx-auto w-full">

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Banknote className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground">Panel Pracownika</h2>
          <p className="text-sm text-muted-foreground">Twoje centrum rozliczeniowe</p>
        </div>
      </div>

      {/* Month Selector */}
      <div className="flex items-center justify-between bg-card border border-border rounded-2xl px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <CalendarDays className="w-4 h-4 text-primary" />
          <div>
            <p className="text-sm font-semibold text-foreground">{MONTH_NAMES[month - 1]} {year}</p>
            {periodStr && <p className="text-xs text-muted-foreground">{periodStr}</p>}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={prevMonth} className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button type="button" onClick={nextMonth} className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : !data ? (
        <div className="bg-card rounded-2xl border border-border p-12 text-center text-muted-foreground text-sm">
          Brak danych za wybrany okres.
        </div>
      ) : (
        <>
          {/* Active session banner */}
          {activeSession && (
            <div className="flex items-center gap-3 bg-primary/ border border-primary rounded-2xl px-4 py-3">
              <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-primary dark:text-primary">Aktywna sesja pracy</p>
                <p className="text-xs text-muted-foreground">Rozpoczęta: {formatTime(activeSession.started_at)} · {formatDate(activeSession.started_at)}</p>
              </div>
              <Timer className="w-5 h-5 text-primary shrink-0" />
            </div>
          )}

          {/* Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                <Clock className="w-3.5 h-3.5" />
                <span className="text-[10px] uppercase tracking-wider font-semibold">Przepracowano</span>
              </div>
              <p className="text-2xl font-black text-foreground tabular-nums">{s?.totalHours ?? 0}<span className="text-sm font-medium text-muted-foreground ml-1">godz</span></p>
              <p className="text-[11px] text-muted-foreground">{s?.sessionCount ?? 0} sesji</p>
            </div>

            <div className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span className="text-[10px] uppercase tracking-wider font-semibold">Stawka</span>
              </div>
              <p className="text-2xl font-black text-foreground tabular-nums">{data.hourlyRate}<span className="text-sm font-medium text-muted-foreground ml-1">zł/h</span></p>
            </div>

            <div className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                <Plus className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] uppercase tracking-wider font-semibold">Dodatki</span>
              </div>
              <p className="text-2xl font-black text-primary tabular-nums">+{(s?.totalSupplements ?? 0).toFixed(2)}<span className="text-sm font-medium text-muted-foreground ml-1">zł</span></p>
            </div>

            <div className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                <Minus className="w-3.5 h-3.5 text-destructive" />
                <span className="text-[10px] uppercase tracking-wider font-semibold">Zaliczki</span>
              </div>
              <p className="text-2xl font-black text-destructive tabular-nums">-{(s?.totalAdvances ?? 0).toFixed(2)}<span className="text-sm font-medium text-muted-foreground ml-1">zł</span></p>
            </div>
          </div>

          {/* Net payout banner */}
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-5 flex items-center justify-between">
            <div className="flex items-center gap-3 text-primary">
              <Banknote className="w-7 h-7" />
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold opacity-80">Do wypłaty</p>
                <p className="text-xs text-muted-foreground">Zarobki + dodatki − zaliczki</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground mb-0.5">Podstawa: {(s?.basePay ?? 0).toFixed(2)} zł</p>
              <p className="text-3xl font-black text-foreground tabular-nums">{(s?.netPayout ?? 0).toFixed(2)} <span className="text-lg">zł</span></p>
            </div>
          </div>

          {/* Tabs: sessions / advances / supplements */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="flex border-b border-border">
              {[
                { id: 'sessions' as const, label: `Sesje pracy (${data.sessions.filter((s: SessionRow) => !s.isActive).length})`, icon: <Clock className="w-3.5 h-3.5" /> },
                { id: 'advances' as const, label: `Zaliczki (${data.advances.length})`, icon: <ArrowDownLeft className="w-3.5 h-3.5" /> },
                { id: 'supplements' as const, label: `Dodatki (${data.supplements.length})`, icon: <Zap className="w-3.5 h-3.5" /> },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSessionTab(tab.id)}
                  className={['flex items-center gap-1.5 px-4 py-3 text-xs font-semibold border-b-2 -mb-px transition-colors shrink-0', activeSessionTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'].join(' ')}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.label.split('(')[0].trim()}</span>
                </button>
              ))}
            </div>

            {/* Sessions list */}
            {activeSessionTab === 'sessions' && (
              <div className="divide-y divide-border/60 max-h-[460px] overflow-y-auto">
                {data.sessions.filter((s: SessionRow) => !s.isActive).length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-muted-foreground">Brak zakończonych sesji w tym okresie.</div>
                ) : (
                  data.sessions.filter((s: SessionRow) => !s.isActive).map((sess: SessionRow) => (
                    <div key={sess.id} className="px-4 py-3 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                      <div className="shrink-0">
                        {sess.isPremium
                          ? <div className="w-8 h-8 rounded-xl bg-amber-500/15 flex items-center justify-center"><Zap className="w-4 h-4 text-amber-500" /></div>
                          : <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center"><CheckCircle2 className="w-4 h-4 text-primary/60" /></div>
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{formatDate(sess.started_at)}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {formatTime(sess.started_at)} – {sess.ended_at ? formatTime(sess.ended_at) : '—'}
                          <span className="mx-1.5 text-border">·</span>
                          {formatDuration(sess.durationMinutes)}
                          {sess.isPremium && <span className="ml-1.5 text-amber-500 font-semibold">×{sess.multiplier.toFixed(2)}</span>}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-foreground tabular-nums">{sess.earnedGross.toFixed(2)} zł</p>
                        <p className="text-[10px] text-muted-foreground">{sess.durationHours.toFixed(2)} h</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Advances list */}
            {activeSessionTab === 'advances' && (
              <div className="divide-y divide-border/60 max-h-[460px] overflow-y-auto">
                {(data.advances as any[]).length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-muted-foreground">Brak zaliczek w tym okresie.</div>
                ) : (
                  (data.advances as any[]).map((adv) => (
                    <div key={adv.id} className="px-4 py-3 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                      <div className="w-8 h-8 rounded-xl bg-destructive/ flex items-center justify-center shrink-0">
                        <ArrowDownLeft className="w-4 h-4 text-destructive" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{adv.notes || 'Zaliczka'}</p>
                        <p className="text-xs text-muted-foreground">{new Date(adv.given_at).toLocaleDateString('pl-PL')}</p>
                      </div>
                      <p className="text-sm font-bold text-destructive tabular-nums shrink-0">-{Number(adv.amount).toFixed(2)} zł</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Supplements list */}
            {activeSessionTab === 'supplements' && (
              <div className="divide-y divide-border/60 max-h-[460px] overflow-y-auto">
                {data.supplements.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-muted-foreground">Brak dodatków w tym okresie.</div>
                ) : (
                  data.supplements.map((sup: any) => (
                    <div key={sup.id} className="px-4 py-3 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                      <div className="w-8 h-8 rounded-xl bg-primary/ flex items-center justify-center shrink-0">
                        <Zap className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{sup.name}</p>
                        <p className="text-xs text-muted-foreground">{new Date(sup.created_at).toLocaleDateString('pl-PL')}</p>
                      </div>
                      <p className="text-sm font-bold text-primary tabular-nums shrink-0">+{sup.amount.toFixed(2)} zł</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
