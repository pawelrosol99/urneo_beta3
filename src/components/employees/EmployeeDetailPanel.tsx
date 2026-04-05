'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import {
  User, Calendar, CalendarDays, FileText, Banknote, X, Loader2, Car, MapPin, Phone, Mail, CalendarClock, Lock, Shield
} from 'lucide-react';
import { formatDateTimePL, formatDatePL } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { updateBranchUserRoleAction } from '@/modules/branches/branches.actions';
import type { BranchEmployeeRow, ModalTab } from './types';
import type { CompanyRole, UserPermissions, AccessLevel } from '@/types';
import { getLeaveRequestsAction, decideLeaveRequestAction } from '@/modules/leave-requests/leave-requests.actions';
import {
  listShiftSchemesForBranchAction,
  getEmployeeShiftAssignmentAction,
  upsertEmployeeShiftAssignmentAction,
  getShiftDaysInRangeForUserAction,
} from '@/modules/shift-schemes/shift-schemes.actions';
import type { ShiftDayResult } from '@/modules/shift-schemes/shift-schemes.actions';
import { getMyWorkSessionsForPeriodAction } from '@/modules/payroll/payroll.actions';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface LeaveRequestRow {
  id: string;
  request_number: string;
  user_id: string;
  date_from: string;
  date_to: string;
  days_count: number;
  description?: string | null;
  status: string;
  request_type?: string | null;
  created_at: string;
  decided_at?: string | null;
}

interface Props {
  employee: BranchEmployeeRow;
  branchId: string;
  companyId: string;
  isAdmin: boolean;
  activeTab: ModalTab;
  onTabChange: (t: ModalTab) => void;
  onClose: () => void;
  onSaved: () => void;
}

export function EmployeeDetailPanel({
  employee,
  branchId,
  isAdmin,
  activeTab,
  onTabChange,
  onClose,
  onSaved,
}: Props) {
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestRow[]>([]);
  const [loadingLeave, setLoadingLeave] = useState(false);
  const [savingRole, setSavingRole] = useState(false);
  const [savingContract, setSavingContract] = useState(false);
  const [savingAccess, setSavingAccess] = useState(false);

  const [role, setRole] = useState(employee.role);
  const [accessPermissions, setAccessPermissions] = useState<UserPermissions>(employee.permissions || {});
  const [contract, setContract] = useState({
    contract_start: employee.contract_start ?? '',
    contract_end: employee.contract_end ?? '',
    hourly_rate: employee.hourly_rate ?? '',
    vacation_days_total: employee.vacation_days_total ?? '',
    vacation_days_used: employee.vacation_days_used ?? '',
  });

  const [schemes, setSchemes] = useState<Array<{ id: string; name: string; color: string }>>([]);
  const [assignSchemeId, setAssignSchemeId] = useState<string>('');
  const [anchorDate, setAnchorDate] = useState('');
  const [loadingShift, setLoadingShift] = useState(false);
  const [savingShift, setSavingShift] = useState(false);

  const [scheduleDays, setScheduleDays] = useState<Array<{ date: string; shift: ShiftDayResult }>>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  // Billing / Payroll tab state
  const [billingYear, setBillingYear] = useState(() => new Date().getFullYear());
  const [billingMonth, setBillingMonth] = useState(() => new Date().getMonth() + 1);
  const [billingData, setBillingData] = useState<Awaited<ReturnType<typeof getMyWorkSessionsForPeriodAction>> | null>(null);
  const [loadingBilling, setLoadingBilling] = useState(false);
  const [billingSessionTab, setBillingSessionTab] = useState<'sessions' | 'advances'>('sessions');

  const tabs: { id: ModalTab; label: string; icon: React.ReactNode }[] = [
    { id: 'summary', label: 'Podsumowanie', icon: <User className="w-3.5 h-3.5" /> },
    { id: 'personal', label: 'Dane personalne', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'leave', label: 'Urlopy', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'contract', label: 'Umowa i Stawka', icon: <Banknote className="w-3.5 h-3.5" /> },
    { id: 'schedule', label: 'Grafik (schemat)', icon: <CalendarDays className="w-3.5 h-3.5" /> },
    ...(isAdmin ? [{ id: 'shift_scheme' as ModalTab, label: 'Przypisanie schematu', icon: <CalendarClock className="w-3.5 h-3.5" /> }] : []),
    ...(isAdmin ? [{ id: 'billing' as ModalTab, label: 'Rozliczenie', icon: <Banknote className="w-3.5 h-3.5" /> }] : []),
    ...(isAdmin ? [{ id: 'access' as ModalTab, label: 'Dostęp', icon: <Lock className="w-3.5 h-3.5" /> }] : []),
  ];

  const loadLeaveRequests = useCallback(async () => {
    try {
      setLoadingLeave(true);
      const data = await getLeaveRequestsAction(branchId);
      setLeaveRequests((data as LeaveRequestRow[]).filter((r) => r.user_id === employee.user_id));
    } catch {
      toast.error('Błąd pobierania wniosków urlopowych');
    } finally {
      setLoadingLeave(false);
    }
  }, [branchId, employee.user_id]);

  const loadShiftData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setLoadingShift(true);
      const [sList, asg] = await Promise.all([
        listShiftSchemesForBranchAction(branchId),
        getEmployeeShiftAssignmentAction(branchId, employee.user_id),
      ]);
      setSchemes(sList as { id: string; name: string; color: string }[]);
      if (asg && typeof asg === 'object' && 'scheme_id' in asg && asg.scheme_id) {
        setAssignSchemeId(asg.scheme_id as string);
        setAnchorDate(String((asg as { anchor_date: string }).anchor_date).slice(0, 10));
      } else {
        setAssignSchemeId('');
        setAnchorDate(new Date().toISOString().slice(0, 10));
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Błąd schematu');
    } finally {
      setLoadingShift(false);
    }
  }, [branchId, employee.user_id, isAdmin]);

  useEffect(() => {
    if (activeTab === 'leave') loadLeaveRequests();
  }, [activeTab, loadLeaveRequests]);

  useEffect(() => {
    if (activeTab === 'shift_scheme') loadShiftData();
  }, [activeTab, loadShiftData]);

  useEffect(() => {
    if (activeTab !== 'schedule') return;
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const start = new Date(y, m, 1);
    const end = new Date(y, m + 1, 0);
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let cancelled = false;
    setLoadingSchedule(true);
    getShiftDaysInRangeForUserAction(branchId, employee.user_id, fmt(start), fmt(end))
      .then((rows) => {
        if (!cancelled) setScheduleDays(rows);
      })
      .catch(() => {
        toast.error('Nie udało się wczytać grafiku ze schematu');
        if (!cancelled) setScheduleDays([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSchedule(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, branchId, employee.user_id]);

  // Load billing data when admin opens the billing tab
  useEffect(() => {
    if (activeTab !== 'billing' || !isAdmin) return;
    let cancelled = false;
    setLoadingBilling(true);
    getMyWorkSessionsForPeriodAction({ branchId, year: billingYear, month: billingMonth })
      .then((result) => { if (!cancelled) setBillingData(result); })
      .catch(() => { if (!cancelled) setBillingData(null); })
      .finally(() => { if (!cancelled) setLoadingBilling(false); });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, branchId, billingYear, billingMonth, isAdmin]);

  async function handleSaveRole() {
    if (!employee.id) return;
    setSavingRole(true);
    try {
      await updateBranchUserRoleAction(employee.branch_id, employee.id, { role: role as CompanyRole });
      toast.success('Rola zaktualizowana');
      onSaved();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd');
    } finally {
      setSavingRole(false);
    }
  }

  async function handleSaveContract() {
    if (!employee.id) return;
    setSavingContract(true);
    try {
      await updateBranchUserRoleAction(employee.branch_id, employee.id, {
        contract_start: contract.contract_start || null,
        contract_end: contract.contract_end || null,
        hourly_rate: contract.hourly_rate === '' ? null : Number(contract.hourly_rate),
        vacation_days_total: contract.vacation_days_total === '' ? 0 : Number(contract.vacation_days_total),
        vacation_days_used: contract.vacation_days_used === '' ? 0 : Number(contract.vacation_days_used),
      });
      toast.success('Zapisano');
      onSaved();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd');
    } finally {
      setSavingContract(false);
    }
  }

  async function handleSaveAccess() {
    if (!employee.id) return;
    setSavingAccess(true);
    try {
      await updateBranchUserRoleAction(employee.branch_id, employee.id, {
        permissions: accessPermissions,
      });
      toast.success('Prawa dostępu zostały zaktualizowane');
      onSaved();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd zapisu dostępu');
    } finally {
      setSavingAccess(false);
    }
  }

  async function handleSaveShift() {
    setSavingShift(true);
    try {
      await upsertEmployeeShiftAssignmentAction({
        branchId,
        userId: employee.user_id,
        schemeId: assignSchemeId || null,
        anchorDate: anchorDate || new Date().toISOString().slice(0, 10),
      });
      toast.success('Zapisano przypisanie schematu');
      onSaved();
      loadShiftData();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Błąd');
    } finally {
      setSavingShift(false);
    }
  }

  async function handleDecideLeave(requestId: string, status: 'ACCEPTED' | 'REJECTED') {
    try {
      await decideLeaveRequestAction(requestId, status);
      toast.success(status === 'ACCEPTED' ? 'Wniosek zaakceptowany' : 'Wniosek odrzucony');
      loadLeaveRequests();
      onSaved();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd');
    }
  }

  const pendingRequests = leaveRequests.filter((r) => r.status === 'PENDING');
  const decidedRequests = leaveRequests.filter((r) => r.status !== 'PENDING');
  const inp = 'rounded-xl border border-border bg-input px-3 py-2 text-sm w-full';

  return (
    <div className="bg-card rounded-2xl border border-border shadow-sm flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center overflow-hidden">
            {employee.photo_url ? <img src={employee.photo_url} alt="" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-primary" />}
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{employee.first_name} {employee.last_name}</h3>
            <p className="text-xs text-muted-foreground">{employee.user_number} · {employee.email}</p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="p-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors" aria-label="Zamknij">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex border-b border-border overflow-x-auto">
        {tabs.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            className={['flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors shrink-0', activeTab === id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'].join(' ')}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      <div className="p-5 overflow-y-auto flex-1 min-h-0 max-h-[70vh]">
        {activeTab === 'summary' && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm pb-4 border-b border-border">
              <div>
                <span className="text-muted-foreground">Imię i nazwisko</span>
                <p className="font-medium text-foreground mt-0.5">{employee.first_name} {employee.last_name}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Prawo jazdy</span>
                <p className="font-medium text-foreground mt-0.5 flex items-center gap-1.5">
                  {employee.has_driving_license ? <><Car className="w-4 h-4 text-primary" /> Tak</> : 'Nie'}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Data dodania do oddziału</span>
                <p className="font-medium text-foreground mt-0.5">{employee.added_at ? formatDateTimePL(employee.added_at) : '—'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Oddział</span>
                <p className="font-medium text-foreground mt-0.5">{employee.branch_name ?? '—'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Rola</span>
                <p className="font-medium text-foreground mt-0.5"><Badge variant={employee.role === 'ADMIN' ? 'primary' : 'default'}>{employee.role}</Badge></p>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap pt-2">
              <span className="text-sm text-muted-foreground">Rola w oddziale:</span>
              {isAdmin ? (
                <>
                  <select value={role} onChange={(e) => setRole(e.target.value)} className={inp + ' w-32'}>
                    <option value="WORKER">Pracownik</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                  <button type="button" onClick={handleSaveRole} disabled={savingRole} className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50">
                    {savingRole ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Zapisz'}
                  </button>
                </>
              ) : (
                <Badge variant={employee.role === 'ADMIN' ? 'primary' : 'default'}>{employee.role}</Badge>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm mt-2">
              <div><span className="text-muted-foreground">Umowa od:</span> {employee.contract_start ? formatDatePL(employee.contract_start) : '—'}</div>
              <div><span className="text-muted-foreground">Umowa do:</span> {employee.contract_end ? formatDatePL(employee.contract_end) : '—'}</div>
              <div><span className="text-muted-foreground">Stawka:</span> {employee.hourly_rate != null ? `${employee.hourly_rate} zł/h` : '—'}</div>
              <div><span className="text-muted-foreground">Urlop:</span> {employee.vacation_days_used ?? 0} / {employee.vacation_days_total ?? 0} dni</div>
            </div>
          </div>
        )}

        {activeTab === 'personal' && (
          <div className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              <div>
                <span className="text-muted-foreground block mb-0.5">Imię</span>
                <p className="font-medium text-foreground">{employee.first_name ?? '—'}</p>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5">Nazwisko</span>
                <p className="font-medium text-foreground">{employee.last_name ?? '—'}</p>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                <div>
                  <span className="text-muted-foreground block text-xs">E-mail</span>
                  <p className="font-medium text-foreground">{employee.email ?? '—'}</p>
                </div>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5">Nr użytkownika</span>
                <p className="font-medium text-foreground">{employee.user_number ?? '—'}</p>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5">Data urodzenia</span>
                <p className="font-medium text-foreground">{employee.birth_date ? formatDatePL(employee.birth_date) : '—'}</p>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                <div>
                  <span className="text-muted-foreground block text-xs">Miejscowość</span>
                  <p className="font-medium text-foreground">{employee.city ?? '—'}</p>
                </div>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                <div>
                  <span className="text-muted-foreground block text-xs">Telefon</span>
                  <p className="font-medium text-foreground">{employee.phone ?? '—'}</p>
                </div>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5">Prawo jazdy</span>
                <p className="font-medium text-foreground flex items-center gap-1.5">
                  {employee.has_driving_license ? <><Car className="w-4 h-4 text-primary" /> Tak</> : 'Nie'}
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground pt-2 border-t border-border">Dane personalne są zarządzane przez pracownika w zakładce Mój profil.</p>
          </div>
        )}

        {activeTab === 'leave' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-foreground/70 uppercase tracking-wide mb-2">Oczekujące</p>
              {loadingLeave ? <Loader2 className="w-5 h-5 animate-spin" /> : pendingRequests.length === 0 ? <p className="text-sm text-muted-foreground">Brak</p> : (
                <div className="flex flex-col gap-2">
                  {pendingRequests.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5">
                      <p className="text-xs font-medium">{r.request_number} · {r.days_count} dni {r.request_type === 'SICK_LEAVE' ? '(L4)' : ''}</p>
                      <p className="text-xs text-muted-foreground">{formatDatePL(r.date_from)} – {formatDatePL(r.date_to)}</p>
                      {isAdmin && (
                        <div className="flex gap-1 mt-2">
                          <button type="button" onClick={() => handleDecideLeave(r.id, 'ACCEPTED')} className="px-2 py-1 rounded-lg bg-primary/ text-primary text-xs font-medium">Akceptuj</button>
                          <button type="button" onClick={() => handleDecideLeave(r.id, 'REJECTED')} className="px-2 py-1 rounded-lg bg-destructive/10 text-destructive text-xs font-medium">Odrzuć</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground/70 uppercase tracking-wide mb-2">Historia</p>
              {loadingLeave ? null : decidedRequests.length === 0 ? <p className="text-sm text-muted-foreground">Brak</p> : (
                <div className="flex flex-col gap-2">
                  {decidedRequests.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl border border-border bg-muted/20">
                      <p className="text-xs font-medium">{r.request_number} · {r.days_count} dni · <Badge variant={r.status === 'ACCEPTED' ? 'green' : 'red'} className="text-[10px]">{r.status === 'ACCEPTED' ? 'Zaakceptowany' : 'Odrzucony'}</Badge> {r.request_type === 'SICK_LEAVE' ? 'L4' : ''}</p>
                      <p className="text-xs text-muted-foreground">{formatDatePL(r.date_from)} – {formatDatePL(r.date_to)} · {r.decided_at && formatDateTimePL(r.decided_at)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'contract' && isAdmin && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-foreground/60 mb-1">Data rozpoczęcia umowy</label>
                <input type="date" value={contract.contract_start} onChange={(e) => setContract((c) => ({ ...c, contract_start: e.target.value }))} className={inp} />
              </div>
              <div>
                <label className="block text-xs text-foreground/60 mb-1">Data zakończenia umowy</label>
                <input type="date" value={contract.contract_end} onChange={(e) => setContract((c) => ({ ...c, contract_end: e.target.value }))} className={inp} />
              </div>
              <div>
                <label className="block text-xs text-foreground/60 mb-1">Stawka godzinowa (zł)</label>
                <input type="number" step="0.01" value={contract.hourly_rate} onChange={(e) => setContract((c) => ({ ...c, hourly_rate: e.target.value }))} className={inp} />
              </div>
              <div>
                <label className="block text-xs text-foreground/60 mb-1">Przysługujące dni urlopu</label>
                <input type="number" min="0" value={contract.vacation_days_total} onChange={(e) => setContract((c) => ({ ...c, vacation_days_total: e.target.value }))} className={inp} />
              </div>
              <div>
                <label className="block text-xs text-foreground/60 mb-1">Wykorzystane dni urlopu</label>
                <input type="number" min="0" value={contract.vacation_days_used} onChange={(e) => setContract((c) => ({ ...c, vacation_days_used: e.target.value }))} className={inp} />
              </div>
            </div>
            <button type="button" onClick={handleSaveContract} disabled={savingContract} className="self-start px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50">
              {savingContract ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Zapisz'}
            </button>
          </div>
        )}

        {activeTab === 'contract' && !isAdmin && (
          <div className="text-sm text-muted-foreground">Tylko administrator może edytować umowę i stawkę.</div>
        )}

        {activeTab === 'schedule' && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted-foreground">
              Godziny wynikają z przypisanego schematu zmian i daty kotwicy (zakładka „Przypisanie schematu”). Bieżący miesiąc kalendarzowy.
            </p>
            {loadingSchedule ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : scheduleDays.length === 0 ? (
              <p className="text-sm text-muted-foreground">Brak danych.</p>
            ) : (
              <>
                {(() => {
                  const named = scheduleDays.find((x) => x.shift.hasRule);
                  return named && named.shift.hasRule ? (
                    <div className="flex items-center gap-2 text-sm">
                      <span
                        className="inline-block w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: named.shift.scheme_color || '#64748b' }}
                      />
                      <span className="font-medium text-foreground">{named.shift.scheme_name}</span>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Brak przypisanego schematu — ustaw w „Przypisanie schematu”.</p>
                  );
                })()}
                <div className="rounded-xl border border-border overflow-hidden max-h-[min(55vh,420px)] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/40 border-b border-border text-left">
                        <th className="px-3 py-2 font-medium text-muted-foreground">Dzień</th>
                        <th className="px-3 py-2 font-medium text-muted-foreground">Data</th>
                        <th className="px-3 py-2 font-medium text-muted-foreground">Godziny (zakres)</th>
                        <th className="px-3 py-2 font-medium text-muted-foreground">Stawka</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scheduleDays.map(({ date, shift }) => {
                        const d = new Date(date + 'T12:00:00');
                        const weekday = d.toLocaleDateString('pl-PL', { weekday: 'short' });
                        const has = shift.hasRule;
                        return (
                          <tr key={date} className="border-b border-border/60 last:border-0">
                            <td className="px-3 py-1.5 text-muted-foreground capitalize">{weekday}</td>
                            <td className="px-3 py-1.5 tabular-nums">{date}</td>
                            <td className="px-3 py-1.5 font-medium text-foreground">
                              {has ? `${shift.start_time} – ${shift.end_time}` : '—'}
                            </td>
                            <td className="px-3 py-1.5 text-xs text-muted-foreground">
                              {has && shift.hasRule
                                ? shift.rate_kind === 'PREMIUM'
                                  ? `Premia ${shift.premium_percent ?? 0}%`
                                  : 'Normalna'
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'shift_scheme' && isAdmin && (
          <div className="flex flex-col gap-4 max-w-md">
            <p className="text-sm text-muted-foreground">Przypisz schemat zmian i dzień początku cyklu (kotwica tygodnia względem schematu).</p>
            {loadingShift ? <Loader2 className="w-6 h-6 animate-spin" /> : (
              <>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Schemat</label>
                  <select className={inp} value={assignSchemeId} onChange={(e) => setAssignSchemeId(e.target.value)}>
                    <option value="">— Brak —</option>
                    {schemes.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Data kotwicy (start cyklu)</label>
                  <input type="date" className={inp} value={anchorDate} onChange={(e) => setAnchorDate(e.target.value)} />
                </div>
                <Button type="button" onClick={handleSaveShift} disabled={savingShift} className="gap-2 w-fit">
                  {savingShift ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Zapisz przypisanie
                </Button>
              </>
            )}
          </div>
        )}

        {activeTab === 'billing' && isAdmin && (
          <div className="flex flex-col gap-4">
            {/* Period selector */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground font-medium">
                Rozliczenie: <span className="text-foreground font-semibold">{employee.first_name} {employee.last_name}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { if (billingMonth === 1) { setBillingMonth(12); setBillingYear(y => y - 1); } else setBillingMonth(m => m - 1); }}
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-medium w-28 text-center">
                  {['Sty','Lut','Mar','Kwi','Maj','Cze','Lip','Sie','Wrz','Paź','Lis','Gru'][billingMonth - 1]} {billingYear}
                </span>
                <button
                  type="button"
                  onClick={() => { if (billingMonth === 12) { setBillingMonth(1); setBillingYear(y => y + 1); } else setBillingMonth(m => m + 1); }}
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {loadingBilling ? (
              <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : !billingData ? (
              <p className="text-sm text-muted-foreground text-center py-8">Brak danych za wybrany okres.</p>
            ) : (
              <>
                {/* KPI row */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-muted/40 border border-border/50 rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Przepracowano</p>
                    <p className="text-xl font-black text-foreground tabular-nums">{billingData.summary.totalHours}<span className="text-xs font-medium text-muted-foreground ml-1">godz</span></p>
                    <p className="text-[11px] text-muted-foreground">{billingData.summary.sessionCount} sesji</p>
                  </div>
                  <div className="bg-muted/40 border border-border/50 rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Kwota bazowa</p>
                    <p className="text-xl font-black text-foreground tabular-nums">{billingData.summary.basePay.toFixed(2)}<span className="text-xs font-medium text-muted-foreground ml-1">zł</span></p>
                    <p className="text-[11px] text-muted-foreground">Stawka: {billingData.hourlyRate} zł/h</p>
                  </div>
                  <div className="bg-primary/ border border-primary rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Dodatki</p>
                    <p className="text-xl font-black text-primary tabular-nums">+{billingData.summary.totalSupplements.toFixed(2)}<span className="text-xs font-medium text-muted-foreground ml-1">zł</span></p>
                  </div>
                  <div className="bg-destructive/ border border-destructive rounded-xl p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Zaliczki</p>
                    <p className="text-xl font-black text-destructive tabular-nums">-{billingData.summary.totalAdvances.toFixed(2)}<span className="text-xs font-medium text-muted-foreground ml-1">zł</span></p>
                  </div>
                </div>
                {/* Net payout */}
                <div className="bg-primary/5 border border-primary/20 rounded-xl px-4 py-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Do wypłaty</span>
                  <span className="text-2xl font-black text-foreground tabular-nums">{billingData.summary.netPayout.toFixed(2)} zł</span>
                </div>
                {/* Tabs: sessions / advances */}
                <div className="flex gap-2">
                  {(['sessions', 'advances'] as const).map(t => (
                    <button key={t} type="button" onClick={() => setBillingSessionTab(t)} className={['px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors', billingSessionTab === t ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:text-foreground'].join(' ')}>
                      {t === 'sessions' ? `Sesje (${billingData.sessions.filter((s: any) => !s.isActive).length})` : `Zaliczki (${billingData.advances.length})`}
                    </button>
                  ))}
                </div>
                {/* List */}
                <div className="rounded-xl border border-border overflow-hidden max-h-[300px] overflow-y-auto divide-y divide-border/60">
                  {billingSessionTab === 'sessions' && billingData.sessions.filter((s: any) => !s.isActive).length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-8">Brak sesji w tym okresie.</p>
                  )}
                  {billingSessionTab === 'sessions' && billingData.sessions.filter((s: any) => !s.isActive).map((sess: any) => {
                    const d = new Date(sess.started_at);
                    const dayStr = d.toLocaleDateString('pl-PL', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'Europe/Warsaw' });
                    const timeStr = d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw' });
                    const endStr = sess.ended_at ? new Date(sess.ended_at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw' }) : '—';
                    const hours = Math.floor(sess.durationMinutes / 60);
                    const mins = sess.durationMinutes % 60;
                    return (
                      <div key={sess.id} className="px-3 py-2.5 flex items-center gap-3 text-sm hover:bg-muted/20">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground">{dayStr}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">{timeStr} – {endStr} · {hours > 0 ? `${hours}h ` : ''}{mins > 0 ? `${mins}min` : ''}{sess.isPremium ? <span className="text-amber-500 ml-1">×{sess.multiplier.toFixed(2)}</span> : null}</p>
                        </div>
                        <p className="font-bold text-foreground tabular-nums shrink-0">{sess.earnedGross.toFixed(2)} zł</p>
                      </div>
                    );
                  })}
                  {billingSessionTab === 'advances' && (billingData.advances as any[]).length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-8">Brak zaliczek w tym okresie.</p>
                  )}
                  {billingSessionTab === 'advances' && (billingData.advances as any[]).map((adv) => (
                    <div key={adv.id} className="px-3 py-2.5 flex items-center gap-3 text-sm hover:bg-muted/20">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground">{adv.notes || 'Zaliczka'}</p>
                        <p className="text-xs text-muted-foreground">{new Date(adv.given_at).toLocaleDateString('pl-PL')}</p>
                      </div>
                      <p className="font-bold text-destructive tabular-nums shrink-0">-{Number(adv.amount).toFixed(2)} zł</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'access' && isAdmin && (
          <div className="flex flex-col gap-6 text-sm">
            <div className="bg-muted/30 border border-border rounded-xl p-4 flex gap-4 items-start">
              <div className="p-2 bg-primary/10 text-primary rounded-lg">
                <Shield className="w-5 h-5" />
              </div>
              <div className="flex-1 text-sm text-foreground/80 space-y-1">
                <p className="font-semibold text-foreground">Reguły Dostępu Modułowego</p>
                <p>Niedostępne - zakładka znika. Podgląd - widzi tylko w trybie Read-Only. Edycja - może wprowadzać/zmieniać wpisy ale nie usuwać (system to zablokuje z czasem). Pełny - wszystko pozwala.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              <div className="space-y-3">
                <h4 className="font-semibold border-b border-border pb-1">Moduły Główne</h4>
                {[
                  { key: 'partners', label: 'Firmy współpracujące' },
                  { key: 'documents', label: 'Dokumenty' },
                  { key: 'warehouse', label: 'Magazyn' },
                  { key: 'shops', label: 'Sklepy' },
                  { key: 'orders', label: 'Zamówienia' },
                  { key: 'employees', label: 'Pracownicy' },
                  { key: 'funerals', label: 'Pogrzeby' },
                  { key: 'cremations', label: 'Kremacje' },
                  { key: 'payroll', label: 'Księgowość (Płace)' },
                ].map((item) => (
                  <div key={item.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-foreground/80 font-medium">{item.label}</span>
                    <select
                      className={'rounded-lg border border-border bg-input px-2 py-1 text-xs w-full sm:w-32'}
                      value={accessPermissions[item.key as keyof UserPermissions] || 'NO_ACCESS'}
                      onChange={(e) => setAccessPermissions((prev) => ({ ...prev, [item.key]: e.target.value as AccessLevel }))}
                    >
                      <option value="NO_ACCESS">Brak dostępu</option>
                      <option value="VIEWER">Podgląd</option>
                      <option value="EDITOR">Edycja (bez usuwania)</option>
                      <option value="FULL">Pełny dostęp</option>
                    </select>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold border-b border-border pb-1">Ustawienia oddziału</h4>
                {[
                  { key: 'settings_branch', label: 'Dane oddziału' },
                  { key: 'settings_warehouse', label: 'Magazyn i kategorie' },
                  { key: 'settings_supplements', label: 'Dodatki płacowe' },
                  { key: 'settings_fleet', label: 'Flota' },
                  { key: 'settings_checklist', label: 'Check lista' },
                  { key: 'settings_shifts', label: 'Schematy zmian' },
                  { key: 'settings_other', label: 'Inne' },
                ].map((item) => (
                  <div key={item.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-foreground/80 font-medium">{item.label}</span>
                    <select
                      className={'rounded-lg border border-border bg-input px-2 py-1 text-xs w-full sm:w-32'}
                      value={accessPermissions[item.key as keyof UserPermissions] || 'NO_ACCESS'}
                      onChange={(e) => setAccessPermissions((prev) => ({ ...prev, [item.key]: e.target.value as AccessLevel }))}
                    >
                      <option value="NO_ACCESS">Brak dostępu</option>
                      <option value="VIEWER">Podgląd</option>
                      <option value="EDITOR">Edycja (bez usuwania)</option>
                      <option value="FULL">Pełny dostęp</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
            
            <button
              type="button"
              onClick={handleSaveAccess}
              disabled={savingAccess}
              className="mt-2 self-end px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {savingAccess ? <Loader2 className="w-4 h-4 animate-spin inline mr-1" /> : null}
              Zapisz dostęp
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

