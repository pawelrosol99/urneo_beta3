'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Camera, Car, User, LayoutDashboard, FileText, Calendar, Banknote, Building2, Play, Square, Bell } from 'lucide-react';
import { formatDatePL, formatDateTimePL } from '@/lib/format';
import { toast } from 'sonner';
import { updateMeAction } from '@/modules/users/users.actions';
import { getLeaveRequestsAction, createLeaveRequestAction } from '@/modules/leave-requests/leave-requests.actions';
import {
  getWorkSessionsAction,
  startWorkSessionAction,
  endWorkSessionAction,
  type WorkSession,
} from '@/modules/work-sessions/work-sessions.actions';
import { getMyShiftPreviewAction } from '@/modules/shift-schemes/shift-schemes.actions';
import { getPaySupplementsAction, getUserAddedSupplementsAction, addUserPaySupplementAction, type PaySupplement, type UserPaySupplement } from '@/modules/supplements/supplements.actions';
import { getPayrollSummaryAction } from '@/modules/payroll/payroll.actions';
import { uploadAvatarAction } from '@/modules/upload/upload.actions';
import { MyPayrollView } from '@/components/payroll/MyPayrollView';

type ProfileTab = 'panel' | 'personal' | 'payroll' | 'notifications';

type ProfileForm = {
  first_name: string;
  last_name: string;
  birth_date: string;
  city: string;
  phone: string;
  has_driving_license: boolean;
};

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<ProfileTab>(
    (searchParams.get('tab') as ProfileTab) || 'panel'
  );
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<ProfileForm>({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    birth_date: user?.birth_date || '',
    city: user?.city || '',
    phone: user?.phone || '',
    has_driving_license: user?.has_driving_license || false,
  });

  if (!user) return null;

  const fullName = `${user.first_name} ${user.last_name}`;
  const initials = `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      await updateMeAction(form);
      await refresh();
      setEditing(false);
    } catch (err: any  ) {
      setError(err.message || 'Błąd zapisu');
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      await uploadAvatarAction(fd);
      await refresh();
    } finally {
      setUploading(false);
    }
  }

  function startEdit() {
    setForm({
      first_name: user!.first_name,
      last_name: user!.last_name,
      birth_date: user!.birth_date || '',
      city: user!.city || '',
      phone: user!.phone || '',
      has_driving_license: user!.has_driving_license,
    });
    setEditing(true);
  }

  const tabs = [
    { id: 'panel' as const, label: 'Panel pracownika', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { id: 'payroll' as const, label: 'Twoje finanse', icon: <Banknote className="w-3.5 h-3.5" /> },
    { id: 'notifications' as const, label: 'Powiadomienia', icon: <Bell className="w-3.5 h-3.5" /> },
    { id: 'personal' as const, label: 'Dane osobowe', icon: <FileText className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center overflow-hidden">
            {user.photo_url ? (
              <img src={user.photo_url} alt={fullName} className="w-full h-full object-cover" />
            ) : (
              <span className="text-primary-foreground text-2xl font-semibold">{initials}</span>
            )}
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors shadow-sm"
          >
            {uploading ? <div className="w-3 h-3 border border-primary-foreground border-t-transparent rounded-full animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">{fullName}</h1>
          <p className="text-muted-foreground text-sm">{user.user_number}</p>
          <div className="flex flex-wrap gap-1.5 mt-1">
            <Badge variant="primary">{user.global_role}</Badge>
            {user.has_driving_license && <Badge variant="green" className="flex items-center gap-1"><Car className="w-3 h-3" /> Prawo jazdy</Badge>}
          </div>
        </div>
      </div>

      <div className="flex gap-2 bg-card p-1.5 rounded-2xl border border-border overflow-x-auto shadow-sm">
        {tabs.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={[
              'flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all',
              tab === id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted',
            ].join(' ')}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {tab === 'panel' && (
        <EmployeePanelTab user={user} />
      )}

      {tab === 'payroll' && (
        <MyPayrollView />
      )}

      {tab === 'notifications' && (
        <div className="text-center py-20 bg-card rounded-2xl border border-border shadow-sm text-muted-foreground">
          Historia powiadomień zostanie wyświetlona tutaj.
        </div>
      )}

      {tab === 'personal' && (
        <PersonalDataTab
          user={user}
          form={form}
          setForm={setForm}
          editing={editing}
          startEdit={startEdit}
          onCancelEdit={() => setEditing(false)}
          handleSave={handleSave}
          saving={saving}
          error={error}
        />
      )}
    </div>
  );
}

function formatDurationMs(ms: number): string {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function EmployeePanelTab({ user }: { user: { id: string; companyRoles: Array<{
  id: string;
  company_id: string;
  branch_id: string | null;
  role?: string;
  company?: { name: string };
  branch?: { name: string };
  vacation_days_total?: number | null;
  vacation_days_used?: number | null;
  hourly_rate?: number | null;
  contract_start?: string | null;
  contract_end?: string | null;
  added_at?: string | null;
}> } }) {
  const firstRole = user.companyRoles.find((r) => r.branch_id);
  const branchId = firstRole?.branch_id ?? undefined;
  const targetCompanyId = firstRole?.company_id ?? undefined;
  const [leaveRequests, setLeaveRequests] = useState<Array<{ id: string; request_number: string; date_from: string; date_to: string; days_count: number; status: string; created_at: string }>>([]);
  const [leaveForm, setLeaveForm] = useState({ date_from: '', date_to: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const [workActive, setWorkActive] = useState<WorkSession | null>(null);
  const [workSessions, setWorkSessions] = useState<WorkSession[]>([]);
  const [panelLoading, setPanelLoading] = useState(true);
  const [workAction, setWorkAction] = useState(false);

  const [paySupplements, setPaySupplements] = useState<PaySupplement[]>([]);
  const [userSupplements, setUserSupplements] = useState<UserPaySupplement[]>([]);
  const [addingSupplement, setAddingSupplement] = useState(false);
  const [shiftPreview, setShiftPreview] = useState<Awaited<ReturnType<typeof getMyShiftPreviewAction>> | null>(null);

  const [monthSummary, setMonthSummary] = useState<any>(null);

  const loadPanelData = useCallback(async (silent = false) => {
    if (!branchId) {
      setPanelLoading(false);
      return;
    }
    try {
      if (!silent) setPanelLoading(true);
      const now = new Date();
      const [workData, supps, userSupps, leaveData, shifts, payData] = await Promise.all([
        getWorkSessionsAction(branchId),
        getPaySupplementsAction(branchId, targetCompanyId),
        getUserAddedSupplementsAction(branchId),
        getLeaveRequestsAction(branchId),
        getMyShiftPreviewAction(branchId).catch(() => ({ today: null, tomorrow: null })),
        getPayrollSummaryAction({ 
          branchId, 
          year: now.getFullYear(), 
          month: now.getMonth() + 1 
        }).catch(() => [])
      ]);
      setWorkActive(workData.active);
      setWorkSessions(workData.sessions);
      setPaySupplements(supps);
      setUserSupplements(userSupps);
      setLeaveRequests(leaveData.filter((r: { user_id: string }) => r.user_id === user.id));
      setShiftPreview(shifts);
      
      const mySummary = payData.find((r: any) => r.user.id === user.id);
      setMonthSummary(mySummary || null);
    } catch (err: any) {
      toast.error('Błąd pobierania danych');
    } finally {
      if (!silent) setPanelLoading(false);
    }
  }, [branchId, targetCompanyId, user.id]);

  useEffect(() => { 
    loadPanelData(); 
  }, [loadPanelData]);

  useEffect(() => {
    const handleRefresh = () => loadPanelData(true);
    window.addEventListener('refresh-work-session', handleRefresh);
    return () => window.removeEventListener('refresh-work-session', handleRefresh);
  }, [loadPanelData]);

  const [elapsedDisplay, setElapsedDisplay] = useState('00:00');
  useEffect(() => {
    if (!workActive?.started_at) return;
    const tick = () => {
      const start = new Date(workActive.started_at).getTime();
      setElapsedDisplay(formatDurationMs(Date.now() - start));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [workActive?.id, workActive?.started_at]);

  async function startWork() {
    if (!branchId) return;
    try {
      setWorkAction(true);
      let session;
      try {
        session = await startWorkSessionAction(branchId);
      } catch (err: unknown) {
        const e = err as Error & { code?: string };
        if (e.code === 'ABSENCE') {
          const ok = window.confirm(
            `${e.message || 'Masz urlop/L4 w tym dniu.'}\n\nCzy mimo to rozpocząć sesję pracy?`
          );
          if (!ok) return;
          session = await startWorkSessionAction(branchId, { forceDespiteAbsence: true });
        } else {
          throw err;
        }
      }
      setWorkActive(session);
      window.dispatchEvent(new Event('refresh-work-session'));
      toast.success('Rozpoczęto pracę');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd');
    } finally {
      setWorkAction(false);
    }
  }
  async function endWork() {
    if (!branchId) return;
    try {
      setWorkAction(true);
      await endWorkSessionAction(branchId);
      setWorkActive(null);
      window.dispatchEvent(new Event('refresh-work-session'));
      toast.success('Zakończono pracę');
    } catch (err: any) {
      toast.error(err.message || 'Błąd');
    } finally {
      setWorkAction(false);
    }
  }

  async function handleAddSupplement(suppId: string) {
    if (!branchId) return;
    try {
      setAddingSupplement(true);
      const added = await addUserPaySupplementAction({
        branch_id: branchId,
        supplement_id: suppId,
        work_session_id: workActive?.id ?? null
      });
      if (added) {
        setUserSupplements((prev) => [added, ...prev]);
        toast.success('Dodano dodatek');
      }
    } catch (err: any) {
      toast.error(err.message || 'Błąd dodawania dodatku');
    } finally {
      setAddingSupplement(false);
    }
  }

  const loadLeave = useCallback(async () => {
    if (!branchId) return;
    try {
      const data = await getLeaveRequestsAction(branchId);
      setLeaveRequests(data.filter((r: { user_id: string }) => r.user_id === user.id));
    } catch (err: any) {
      toast.error('Błąd pobierania wniosków');
    }
  }, [branchId, user.id]);

  async function submitLeave(e: React.FormEvent) {
    e.preventDefault();
    if (!branchId || !leaveForm.date_from || !leaveForm.date_to) return;
    try {
      setSubmitting(true);
      await createLeaveRequestAction({
        branchId,
        date_from: leaveForm.date_from,
        date_to: leaveForm.date_to,
        description: leaveForm.description
      });
      toast.success('Wniosek złożony');
      setLeaveForm({ date_from: '', date_to: '', description: '' });
      loadLeave();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    } finally {
      setSubmitting(false);
    }
  }

  const total = firstRole?.vacation_days_total ?? 0;
  const used = firstRole?.vacation_days_used ?? 0;
  const pending = leaveRequests.filter((r) => r.status === 'PENDING').reduce((s, r) => s + r.days_count, 0);
  const available = total - used - pending;

  return (
    <div className="flex flex-col gap-4">
      {firstRole && (
        <>
          {panelLoading ? (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i} className="p-4 animate-pulse">
                    <div className="h-3 w-20 rounded bg-muted" />
                    <div className="h-8 w-16 rounded bg-muted mt-2" />
                  </Card>
                ))}
              </div>
              <Card className="p-6">
                <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground text-sm">
                  <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  Ładowanie sesji pracy i dodatków…
                </div>
              </Card>
            </div>
          ) : (
            <>
              {shiftPreview && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Card className="p-4 border-primary/20">
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5 flex-wrap">
                      Dziś {shiftPreview.today && 'hasRule' in shiftPreview.today && shiftPreview.today.hasRule ? (
                        <span className="flex items-center gap-1.5 font-bold" style={{ color: shiftPreview.today.scheme_color || 'var(--primary)' }}>
                          — {shiftPreview.today.scheme_name || 'Schemat'}
                        </span>
                      ) : (
                        <span className="text-muted-foreground opacity-50">— brak schematu</span>
                      )}
                    </p>
                    {shiftPreview.today && 'hasRule' in shiftPreview.today && shiftPreview.today.hasRule ? (
                      <>
                        <p className="text-xl font-bold text-foreground mt-1 tabular-nums">
                          {shiftPreview.today.start_time} – {shiftPreview.today.end_time}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {shiftPreview.today.rate_kind === 'PREMIUM'
                            ? `Premia ${shiftPreview.today.premium_percent ?? 0}%`
                            : 'Stawka normalna'}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground mt-1">Brak wpisu w schemacie</p>
                    )}
                  </Card>
                  <Card className="p-4 border-primary/20">
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5 flex-wrap">
                      Jutro {shiftPreview.tomorrow && 'hasRule' in shiftPreview.tomorrow && shiftPreview.tomorrow.hasRule ? (
                        <span className="flex items-center gap-1.5 font-bold" style={{ color: shiftPreview.tomorrow.scheme_color || 'var(--primary)' }}>
                          — {shiftPreview.tomorrow.scheme_name || 'Schemat'}
                        </span>
                      ) : (
                        <span className="text-muted-foreground opacity-50">— brak schematu</span>
                      )}
                    </p>
                    {shiftPreview.tomorrow && 'hasRule' in shiftPreview.tomorrow && shiftPreview.tomorrow.hasRule ? (
                      <>
                        <p className="text-xl font-bold text-foreground mt-1 tabular-nums">
                          {shiftPreview.tomorrow.start_time} – {shiftPreview.tomorrow.end_time}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {shiftPreview.tomorrow.rate_kind === 'PREMIUM'
                            ? `Premia ${shiftPreview.tomorrow.premium_percent ?? 0}%`
                            : 'Stawka normalna'}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground mt-1">Brak wpisu w schemacie</p>
                    )}
                  </Card>
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                <Card className="p-4">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Dni przysługujące</p>
                  <p className="text-xl font-bold text-foreground mt-1">{total}</p>
                </Card>
                <Card className="p-4">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Do wykorzystania</p>
                  <p className="text-xl font-bold text-primary mt-1">{available}</p>
                </Card>
                <Card className="p-4">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Stawka godzinowa</p>
                  <p className="text-lg font-semibold text-foreground mt-1">{firstRole.hourly_rate != null ? `${firstRole.hourly_rate} zł/h` : '—'}</p>
                </Card>
                <Card className="p-4 bg-primary/5 border-primary/20">
                  <p className="text-[10px] text-primary uppercase tracking-wider font-bold">Przepracowano</p>
                  <p className="text-xl font-black text-foreground mt-1">{monthSummary?.totalHours ?? 0}h</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">w tym miesiącu</p>
                </Card>
                <Card className="p-4 bg-emerald-500/5 border-emerald-500/20">
                  <p className="text-[10px] text-emerald-600 uppercase tracking-wider font-bold">Kwota (brutto)</p>
                  <p className="text-xl font-black text-foreground mt-1">{(monthSummary?.basePay ?? 0).toFixed(2)} zł</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">bez dodatków</p>
                </Card>
                <Card className="p-4">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Do wypłaty</p>
                  <p className="text-xl font-bold text-foreground mt-1">{(monthSummary?.netPayout ?? 0).toFixed(2)} zł</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">netto szac.</p>
                </Card>
              </div>

              {branchId && (
                <Card>
                  <CardHeader title="Czas pracy i dodatki" subtitle="Rozpocznij sesję pracy i dodawaj dodatki" />
                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-4">
                      <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Czas pracy</p>
                      {workActive ? (
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-mono font-semibold tabular-nums text-foreground">{elapsedDisplay}</span>
                        <span className="text-sm text-muted-foreground">(HH:mm)</span>
                      </div>
                      <Button onClick={endWork} disabled={workAction} variant="outline" className="gap-2">
                        <Square className="w-4 h-4" />
                        Zakończ pracę
                      </Button>
                    </div>
                  ) : (
                    <Button onClick={startWork} disabled={workAction} className="gap-2 w-fit">
                      <Play className="w-4 h-4" />
                      Rozpocznij pracę
                    </Button>
                  )}
                  {workSessions.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Ostatnie sesje</p>
                      <ul className="space-y-1.5 text-sm">
                        {workSessions.slice(0, 5).map((s: any) => {
                          const start = new Date(s.started_at);
                          const end = s.ended_at ? new Date(s.ended_at) : null;
                          const durMs = end ? end.getTime() - start.getTime() : 0;
                          const durHours = end ? +(durMs / 3600000).toFixed(2) : 0;
                          const dur = end ? formatDurationMs(durMs) : '—';
                          const mult = s.hourly_rate_multiplier ?? 1;
                          const rate = firstRole?.hourly_rate || 0;
                          const earned = end && rate > 0 ? (durHours * rate * mult).toFixed(2) + ' zł' : '—';
                          
                          return (
                            <li key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between py-2 px-3 rounded-xl bg-muted/30 gap-1 border border-border/50">
                              <span className="text-muted-foreground font-medium">{formatDateTimePL(s.started_at)}</span>
                              <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                                <span className="text-foreground bg-background px-2 py-0.5 rounded shadow-sm border border-border/50">
                                  {durHours}h ({dur})
                                </span>
                                <span className="text-emerald-600 font-bold bg-emerald-500/10 px-2 py-0.5 rounded shadow-sm border border-emerald-500/20">
                                  {earned !== '—' ? `+${earned}` : '—'}
                                </span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                      {workSessions.length > 5 && (
                        <p className="text-[10px] text-muted-foreground mt-2 text-center">Widoczne tylko 5 ostatnich sesji. Pełna historia w zakładce Finanse.</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-4 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-8">
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Dodatki płacowe</p>
                  <div className="flex flex-wrap gap-2">
                    {paySupplements.length === 0 && <span className="text-sm text-muted-foreground">Brak dostępnych dodatków w oddziale</span>}
                    {paySupplements.map(supp => (
                      <Button 
                        key={supp.id} 
                        variant="secondary" 
                        size="sm" 
                        onClick={() => handleAddSupplement(supp.id)}
                        disabled={addingSupplement}
                      >
                        + {supp.name} ({supp.amount} zł)
                      </Button>
                    ))}
                  </div>
                  
                  {userSupplements.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Ostatnio dodane</p>
                      <ul className="space-y-1.5 text-sm">
                        {userSupplements.slice(0, 10).map((us) => (
                          <li key={us.id} className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-muted/30">
                            <span className="text-foreground font-medium">{us.pay_supplements?.name || 'Dodatek'}</span>
                            <div className="flex items-center gap-3">
                              <span className="text-primary font-semibold">+{us.pay_supplements?.amount || 0} zł</span>
                              <span className="text-xs text-muted-foreground">{formatDateTimePL(us.created_at)}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}

          {branchId && (
            <Card>
              <CardHeader title="Wniosek urlopowy" subtitle="Składanie wniosku dla oddziału" />
              <form onSubmit={submitLeave} className="p-4 flex flex-wrap items-end gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Od *</label>
                  <input type="date" value={leaveForm.date_from} onChange={(e) => setLeaveForm((f) => ({ ...f, date_from: e.target.value }))} required className="rounded-xl border border-border bg-input px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Do *</label>
                  <input type="date" value={leaveForm.date_to} onChange={(e) => setLeaveForm((f) => ({ ...f, date_to: e.target.value }))} required className="rounded-xl border border-border bg-input px-3 py-2 text-sm" />
                </div>
                <div className="flex-1 min-w-48">
                  <label className="block text-xs text-muted-foreground mb-1">Opis (opcjonalnie)</label>
                  <input value={leaveForm.description} onChange={(e) => setLeaveForm((f) => ({ ...f, description: e.target.value }))} placeholder="Opis" className="rounded-xl border border-border bg-input px-3 py-2 text-sm w-full" />
                </div>
                <Button type="submit" disabled={submitting}>Złóż wniosek</Button>
              </form>
            </Card>
          )}

          {leaveRequests.length > 0 && (
            <Card>
              <CardHeader title="Twoje wnioski urlopowe" />
              <div className="p-4 flex flex-col gap-2">
                {leaveRequests.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/50 border border-border">
                    <div>
                      <p className="text-sm font-medium">{r.request_number} · {r.days_count} dni</p>
                      <p className="text-xs text-muted-foreground">{formatDatePL(r.date_from)} – {formatDatePL(r.date_to)} · {formatDateTimePL(r.created_at)}</p>
                    </div>
                    <Badge variant={r.status === 'PENDING' ? 'orange' : r.status === 'ACCEPTED' ? 'green' : 'red'}>
                      {r.status === 'PENDING' ? 'Oczekujący' : r.status === 'ACCEPTED' ? 'Zaakceptowany' : 'Odrzucony'}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
        </>
      )}

      {!firstRole && (
        <Card className="p-8 text-center text-muted-foreground">
          <Banknote className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>Nie jesteś przypisany do oddziału. Panel pracownika pojawi się po przypisaniu przez administratora.</p>
        </Card>
      )}
    </div>
  );
}

function PersonalDataTab({
  user,
  form,
  setForm,
  editing,
  startEdit,
  onCancelEdit,
  handleSave,
  saving,
  error,
}: {
  user: { first_name: string; last_name: string; email: string; user_number: string; birth_date?: string | null; city?: string | null; phone?: string | null; has_driving_license: boolean };
  form: ProfileForm;
  setForm: React.Dispatch<React.SetStateAction<ProfileForm>>;
  editing: boolean;
  startEdit: () => void;
  onCancelEdit: () => void;
  handleSave: () => void;
  saving: boolean;
  error: string;
}) {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title="Dane osobowe"
          action={!editing ? <Button variant="ghost" size="sm" onClick={startEdit}>Edytuj</Button> : null}
        />
        {error && <div className="mx-4 mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">{error}</div>}
        {editing ? (
          <div className="p-4 flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Imię" value={form.first_name as string} onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))} />
              <Input label="Nazwisko" value={form.last_name as string} onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))} />
            </div>
            <Input label="Data urodzenia" type="date" value={form.birth_date as string} onChange={(e) => setForm((f) => ({ ...f, birth_date: e.target.value }))} />
            <Input label="Miejscowość" value={form.city as string} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
            <Input label="Nr telefonu" type="tel" value={form.phone as string} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={form.has_driving_license as boolean} onChange={(e) => setForm((f) => ({ ...f, has_driving_license: e.target.checked }))} className="w-4 h-4 rounded accent-primary" />
              <span className="text-sm text-foreground">Posiadam prawo jazdy</span>
            </label>
            <div className="flex gap-3 pt-2">
              <Button onClick={handleSave} loading={saving}>Zapisz</Button>
              <Button variant="ghost" onClick={onCancelEdit}>Anuluj</Button>
            </div>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Imię', value: user.first_name },
              { label: 'Nazwisko', value: user.last_name },
              { label: 'E-mail', value: user.email },
              { label: 'Nr użytkownika', value: user.user_number },
              { label: 'Data urodzenia', value: user.birth_date || '—' },
              { label: 'Miejscowość', value: user.city || '—' },
              { label: 'Nr telefonu', value: user.phone || '—' },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                <p className="text-sm font-medium text-foreground">{value}</p>
              </div>
            ))}
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Prawo jazdy</p>
              <p className="text-sm font-medium text-foreground">{user.has_driving_license ? 'Tak' : 'Nie'}</p>
            </div>
          </div>
        )}
      </Card>

      {(user as { companyRoles?: Array<{
        id: string;
        branch_id: string | null;
        role?: string;
        company?: { name: string };
        branch?: { name: string };
        contract_start?: string | null;
        contract_end?: string | null;
        hourly_rate?: number | null;
        vacation_days_total?: number | null;
        vacation_days_used?: number | null;
        added_at?: string | null;
      }> }).companyRoles?.length ? (
        <Card>
          <CardHeader title="Przypisanie do firmy / oddziału" subtitle="Dane umowy i stawki uzupełniane przez administratora" />
          <div className="p-4 flex flex-col gap-4">
            {((user as unknown) as { companyRoles: Array<{
              id: string;
              branch_id: string | null;
              role?: string;
              company?: { name: string };
              branch?: { name: string };
              contract_start?: string | null;
              contract_end?: string | null;
              hourly_rate?: number | null;
              vacation_days_total?: number | null;
              vacation_days_used?: number | null;
              added_at?: string | null;
            }> }).companyRoles.map((cr) => (
              <div key={cr.id} className="p-4 rounded-xl border border-border bg-muted/20">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{cr.company?.name}</p>
                    <p className="text-xs text-muted-foreground">{cr.branch?.name || 'Brak oddziału'}</p>
                  </div>
                  <Badge variant={cr.role === 'ADMIN' ? 'primary' : 'default'} className="ml-auto">{cr.role}</Badge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
                  <div><span className="text-muted-foreground">Umowa od:</span> {cr.contract_start ? formatDatePL(cr.contract_start) : '—'}</div>
                  <div><span className="text-muted-foreground">Umowa do:</span> {cr.contract_end ? formatDatePL(cr.contract_end) : '—'}</div>
                  <div><span className="text-muted-foreground">Stawka:</span> {cr.hourly_rate != null ? `${cr.hourly_rate} zł/h` : '—'}</div>
                  <div><span className="text-muted-foreground">Urlop:</span> {cr.vacation_days_used ?? 0} / {cr.vacation_days_total ?? 0} dni</div>
                </div>
                {cr.added_at && <p className="text-xs text-muted-foreground mt-2">Przypisanie: {formatDateTimePL(cr.added_at)}</p>}
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {(user as { shopRoles?: Array<{ id: string; shop?: { name: string; shop_number: string }; role?: string }> }).shopRoles?.length ? (
        <Card>
          <CardHeader title="Przypisanie do sklepów" />
          <div className="p-4 flex flex-col gap-2">
            {((user as unknown) as { shopRoles: Array<{ id: string; shop?: { name: string; shop_number: string }; role?: string }> }).shopRoles.map((sr) => (
              <div key={sr.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                <div>
                  <p className="text-sm font-medium">{sr.shop?.name}</p>
                  <p className="text-xs text-muted-foreground">{sr.shop?.shop_number}</p>
                </div>
                <Badge variant={sr.role === 'ADMIN' ? 'primary' : 'default'}>{sr.role}</Badge>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
