'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Banknote, CalendarDays, Loader2, Clock, TrendingUp } from 'lucide-react';
import { getPayrollSummaryAction } from '@/modules/payroll/payroll.actions';
import { runDeduped } from '@/lib/inflight-promise';
import { useAuth } from '@/contexts/AuthContext';

export function MyPayrollView() {
  const { user } = useAuth();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [periodStr, setPeriodStr] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    if (!user.companyRoles?.some((r) => r.branch_id) && !user.shopRoles?.length) {
      setSummary(null);
      setPeriodStr('');
      setLoading(false);
      return;
    }

    const branchRole = user.companyRoles?.find((r) => r.branch_id);
    const shopRole = user.shopRoles?.[0];

    const branchId: string | null = branchRole?.branch_id ?? null;
    let shopId: string | null = null;
    const companyId: string | null = branchRole?.company_id ?? user.company_id ?? null;

    if (!branchId && shopRole?.shop_id) {
      shopId = shopRole.shop_id;
    }

    try {
      const pk = `${branchId ?? ''}\t${shopId ?? ''}\t${companyId ?? ''}\t${year}\t${month}\t${user.id}`;
      const data = await runDeduped('my-payroll-summary', pk, () =>
        getPayrollSummaryAction({ branchId, shopId, companyId, year, month })
      );

      const myRow = data.find((r: { user: { id: string } }) => r.user.id === user.id);
      
      if (myRow) {
        setSummary(myRow);
        if (myRow.period) {
          const d1 = new Date(myRow.period.startDateIso);
          const d2 = new Date(myRow.period.endDateIso);
          setPeriodStr(`${d1.toLocaleDateString('pl-PL')}  -  ${d2.toLocaleDateString('pl-PL')}`);
        }
      } else {
        setSummary(null);
        setPeriodStr('');
      }
    } catch (err: any) {
      toast.error(err.message || 'Błąd pobierania raportu płac');
    } finally {
      setLoading(false);
    }
  }, [user, year, month]);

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

  const monthNames = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full">
      {/* Settings header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Banknote className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground">Twoje finanse</h2>
          <p className="text-sm text-muted-foreground">Podsumowanie godzin, stawki i zaliczek</p>
        </div>
      </div>

      {/* Month Selector */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card border border-border rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Okres rozliczeniowy</h2>
            <p className="text-xs text-muted-foreground">{periodStr || "obliczanie..."}</p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
          <button type="button" onClick={prevMonth} className="p-2 border border-border rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="w-32 text-center font-medium text-sm">
            {monthNames[month - 1]} {year}
          </div>
          <button type="button" onClick={nextMonth} className="p-2 border border-border rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : summary ? (
        <div className="bg-card rounded-2xl gap-4 border border-border p-6 shadow-sm flex flex-col">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-muted/40 rounded-xl p-4 flex flex-col justify-center border border-border/50">
               <div className="flex items-center gap-2 text-muted-foreground mb-1">
                 <Clock className="w-4 h-4" />
                 <p className="text-[10px] uppercase tracking-wider font-semibold">Przepracowano</p>
               </div>
               <p className="text-xl font-bold text-foreground">{summary.totalHours} godz</p>
               {typeof summary.sessionCount === 'number' && (
                 <p className="text-[11px] text-muted-foreground mt-1">{summary.sessionCount} sesji w okresie</p>
               )}
            </div>
            
            <div className="bg-muted/40 rounded-xl p-4 flex flex-col justify-center border border-border/50">
               <div className="flex items-center gap-2 text-muted-foreground mb-1">
                 <TrendingUp className="w-4 h-4" />
                 <p className="text-[10px] uppercase tracking-wider font-semibold">Stawka/h</p>
               </div>
               <p className="text-xl font-bold text-foreground">{summary.hourlyRate} zł</p>
            </div>
            
            <div className="bg-muted/40 rounded-xl p-4 col-span-2 flex flex-col justify-center border border-border/50">
               <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Kwota za przepracowane godziny</p>
               <p className="text-xl font-bold text-foreground">{summary.basePay.toFixed(2)} zł</p>
            </div>
          </div>

          <hr className="border-border my-2" />

          {Array.isArray(summary.supplementLines) && summary.supplementLines.length > 0 && (
            <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2 text-xs">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold mb-1.5">Dodatki w okresie</p>
              <ul className="space-y-1">
                {summary.supplementLines.map((line: { name: string; amount: number; created_at: string }, i: number) => (
                  <li key={i} className="flex justify-between gap-2">
                    <span className="text-foreground">{line.name}</span>
                    <span className="font-semibold text-green-600 tabular-nums">+{Number(line.amount).toFixed(2)} zł</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-between items-center px-2">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Dodatki (premie) — suma</p>
              <p className="text-lg font-bold text-green-600">+{summary.totalSupplements.toFixed(2)} zł</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground mb-0.5">Twoje Pobrane Zaliczki</p>
              <p className="text-lg font-bold text-red-500">-{summary.totalAdvances.toFixed(2)} zł</p>
            </div>
          </div>

          <div className="mt-2 bg-primary/5 border border-primary/20 rounded-2xl p-5 flex items-center justify-between">
            <div className="flex items-center gap-3 text-primary">
              <Banknote className="w-7 h-7" />
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold opacity-80">Do wypłaty</p>
                <p className="text-xs opacity-70">W tym miesiącu</p>
              </div>
            </div>
            <p className="text-3xl font-black text-foreground drop-shadow-sm">{summary.netPayout.toFixed(2)} zł</p>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-card rounded-2xl border border-border shadow-sm text-muted-foreground">
          Brak danych za wybrany okres.
        </div>
      )}

    </div>
  );
}
