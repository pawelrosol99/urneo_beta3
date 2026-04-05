'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getCompanyDetailAction,
  updateCompanySubscriptionAction2,
  changeBranchIsCrematoriumAction,
} from '@/modules/superadmin/superadmin.actions';
import {
  X, Building2, Users, GitBranch, Crown, Mail, Phone, MapPin,
  Calendar, Hash, Flame, Edit3, Check, Loader2, CreditCard, User, ChevronRight,
  Eye,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { toast } from 'sonner';

// ─── Types ────────────────────────────────────────────────────────────────────
interface CompanyDetail {
  id: string; company_number: string; nip: string; name: string;
  email: string; phone: string; city: string; street: string;
  subscription: string; created_at: string;
  subscription_start_date: string | null; subscription_end_date: string | null;
  subscription_plan_id: string | null;
  creator: { id: string; first_name: string; last_name: string; email: string; user_number: string } | null;
  branches: { id: string; name: string; city: string; street: string; branch_number: string; is_crematorium: boolean; created_at: string }[];
  roles: {
    id: string; user_id: string; role: string; branch_id: string | null; created_at: string;
    user: { id: string; first_name: string; last_name: string; email: string; photo_url: string | null; user_number: string };
    branch: { id: string; name: string } | null;
  }[];
  plan: { id: string; name: string; code: string; price_per_year: number; plan_type: string } | null;
}

type TabId = 'info' | 'subscription' | 'branches' | 'employees' | 'creator';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'info',         label: 'Dane firmy',   icon: <Building2 className="w-3.5 h-3.5" /> },
  { id: 'subscription', label: 'Subskrypcja',  icon: <Crown className="w-3.5 h-3.5" /> },
  { id: 'branches',     label: 'Oddziały',     icon: <GitBranch className="w-3.5 h-3.5" /> },
  { id: 'employees',    label: 'Pracownicy',   icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'creator',      label: 'Założyciel',   icon: <User className="w-3.5 h-3.5" /> },
];

function fmt(d: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('pl-PL');
}

function daysLeft(endDate: string | null): { days: number; status: 'ok' | 'warning' | 'expired' } | null {
  if (!endDate) return null;
  const d = Math.floor((new Date(endDate).getTime() - Date.now()) / 86400000);
  return { days: d, status: d < 0 ? 'expired' : d <= 30 ? 'warning' : 'ok' };
}

// ─── Modal ────────────────────────────────────────────────────────────────────
interface Props {
  companyId: string;
  onClose: () => void;
  onEnterBranch: (b: { id: string; name: string }) => void;
  onRefresh: () => void;
}

export default function CompanyCommandCenter({ companyId, onClose, onEnterBranch, onRefresh }: Props) {
  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('info');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCompany(await getCompanyDetailAction(companyId) as any);
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [companyId]);

  useEffect(() => {
    load();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [load]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="absolute inset-0 w-full h-full bg-background flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 z-20 w-8 h-8 rounded-xl bg-muted hover:bg-muted/70 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-4 h-4" />
        </button>

        {loading || !company ? (
          <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin text-muted-foreground" /></div>
        ) : (
          <>
            {/* ── Header bg stripe ── */}
            <div className="border-b border-border bg-muted/20 px-6 pt-5 pb-0 shrink-0">
              <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-4 mb-4 pr-12">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <Building2 className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-semibold text-foreground">{company.name}</h2>
                      <Badge variant="primary" className="text-xs">{company.subscription}</Badge>
                      {company.plan && <Badge variant="secondary" className="text-xs">{company.plan.plan_type}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-3 flex-wrap">
                      <span>{company.email}</span>
                      <span className="font-mono text-xs border border-border rounded px-1.5 py-0.5 bg-muted">{company.company_number}</span>
                      <span className="text-xs">NIP: {company.nip}</span>
                    </p>
                  </div>
                </div>
                {/* Tabs */}
                <div className="flex gap-0.5 overflow-x-auto">
                  {TABS.map(t => (
                    <button key={t.id} onClick={() => setActiveTab(t.id)}
                      className={['flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all',
                        activeTab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
                      ].join(' ')}
                    >{t.icon} {t.label}</button>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Content ── */}
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-7xl mx-auto px-6 py-6">
                {activeTab === 'info'         && <InfoTab company={company} />}
                {activeTab === 'subscription' && <SubscriptionTab company={company} onSaved={() => { load(); onRefresh(); }} />}
                {activeTab === 'branches'     && <BranchesTab company={company} onEnterBranch={onEnterBranch} onToggleCrematorium={async (id, val) => { await changeBranchIsCrematoriumAction(id, val); load(); }} />}
                {activeTab === 'employees'    && <EmployeesTab company={company} />}
                {activeTab === 'creator'      && <CreatorTab company={company} />}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Info ─────────────────────────────────────────────────────────────────────
function InfoTab({ company }: { company: CompanyDetail }) {
  const fields = [
    { icon: <Hash className="w-3.5 h-3.5" />, label: 'NIP',       val: company.nip },
    { icon: <Hash className="w-3.5 h-3.5" />, label: 'Nr w systemie', val: company.company_number },
    { icon: <Mail className="w-3.5 h-3.5" />, label: 'E-mail',    val: company.email },
    { icon: <Phone className="w-3.5 h-3.5" />, label: 'Telefon',  val: company.phone },
    { icon: <MapPin className="w-3.5 h-3.5" />, label: 'Adres',   val: `${company.street}, ${company.city}` },
    { icon: <Calendar className="w-3.5 h-3.5" />, label: 'Zarejestrowano', val: fmt(company.created_at) },
    { icon: <GitBranch className="w-3.5 h-3.5" />, label: 'Oddziały', val: String(company.branches.length) },
    { icon: <Users className="w-3.5 h-3.5" />, label: 'Pracownicy', val: String([...new Set(company.roles.map(r => r.user_id))].length) },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {fields.map(f => (
        <div key={f.label} className="bg-muted/30 rounded-xl p-3 border border-border">
          <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1">{f.icon}<span>{f.label}</span></div>
          <p className="text-sm font-medium text-foreground break-words">{f.val}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Subscription ─────────────────────────────────────────────────────────────
function SubscriptionTab({ company, onSaved }: { company: CompanyDetail; onSaved: () => void }) {
  const [form, setForm] = useState({
    subscription: company.subscription || 'FIRMA',
    subscription_start_date: company.subscription_start_date || '',
    subscription_end_date: company.subscription_end_date || '',
  });
  const [saving, setSaving] = useState(false);
  const dl = daysLeft(company.subscription_end_date);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateCompanySubscriptionAction2(company.id, {
        subscription: form.subscription,
        subscription_start_date: form.subscription_start_date || null,
        subscription_end_date: form.subscription_end_date || null,
      });
      toast.success('Subskrypcja zaktualizowana');
      onSaved();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6 max-w-xl">
      {/* Status card */}
      {dl && (
        <div className={[
          'rounded-xl p-4 border flex items-center gap-3',
          dl.status === 'ok' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
          : dl.status === 'warning' ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400'
          : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400',
        ].join(' ')}>
          <CreditCard className="w-5 h-5 shrink-0" />
          <div>
            <p className="text-sm font-semibold">
              {dl.status === 'expired' ? `Subskrypcja wygasła ${Math.abs(dl.days)} dni temu`
              : dl.status === 'warning' ? `Wygasa za ${dl.days} dni`
              : `Aktywna – ${dl.days} dni do wygaśnięcia`}
            </p>
            <p className="text-xs opacity-70 mt-0.5">
              {fmt(company.subscription_start_date)} → {fmt(company.subscription_end_date)}
            </p>
          </div>
        </div>
      )}

      {company.plan && (
        <div className="bg-muted/30 rounded-xl p-4 border border-border grid grid-cols-2 gap-4">
          <div><p className="text-xs text-muted-foreground mb-1">Plan</p><p className="text-sm font-semibold">{company.plan.name}</p></div>
          <div><p className="text-xs text-muted-foreground mb-1">Typ</p><p className="text-sm font-semibold">{company.plan.plan_type}</p></div>
          <div><p className="text-xs text-muted-foreground mb-1">Cena / rok</p><p className="text-sm font-semibold">{company.plan.price_per_year?.toFixed(2)} zł</p></div>
          <div><p className="text-xs text-muted-foreground mb-1">Kod</p><p className="text-sm font-mono">{company.plan.code}</p></div>
        </div>
      )}

      {/* Edit form */}
      <div className="space-y-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1.5">Typ subskrypcji</p>
          <select value={form.subscription} onChange={e => setForm(f => ({ ...f, subscription: e.target.value }))}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
            <option value="FIRMA">FIRMA</option>
            <option value="KREMATORIUM">KREMATORIUM</option>
            <option value="FIRMA+KREMATORIUM">FIRMA + KREMATORIUM</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Data rozpoczęcia" type="date" value={form.subscription_start_date} onChange={e => setForm(f => ({ ...f, subscription_start_date: e.target.value }))} />
          <Input label="Data zakończenia" type="date" value={form.subscription_end_date} onChange={e => setForm(f => ({ ...f, subscription_end_date: e.target.value }))} />
        </div>
        <Button onClick={handleSave} loading={saving}><Check className="w-3.5 h-3.5 mr-1.5" />Zapisz subskrypcję</Button>
      </div>
    </div>
  );
}

// ─── Branches ─────────────────────────────────────────────────────────────────
function BranchesTab({ company, onEnterBranch, onToggleCrematorium }: {
  company: CompanyDetail;
  onEnterBranch: (b: { id: string; name: string }) => void;
  onToggleCrematorium: (id: string, val: boolean) => Promise<void>;
}) {
  if (!company.branches.length) return (
    <p className="text-sm text-muted-foreground text-center py-10">Brak oddziałów</p>
  );
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {company.branches.map(b => (
        <div key={b.id} className="rounded-xl border border-border bg-card p-4 space-y-3 hover:border-primary/40 transition-colors">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-foreground">{b.name}</p>
              <p className="text-xs font-mono text-muted-foreground">{b.branch_number}</p>
            </div>
            {b.is_crematorium && <Badge variant="orange" className="text-[10px] shrink-0"><Flame className="w-3 h-3 mr-0.5" />Krematorium</Badge>}
          </div>
          <div className="text-xs text-muted-foreground space-y-0.5">
            <p className="flex items-center gap-1.5"><MapPin className="w-3 h-3" />{b.city}</p>
            <p className="flex items-center gap-1.5"><Calendar className="w-3 h-3" />Dodano: {fmt(b.created_at)}</p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            {/* Toggle krematorium */}
            <label className="flex items-center gap-1.5 cursor-pointer text-xs text-muted-foreground" onClick={e => e.stopPropagation()}>
              <input type="checkbox" checked={b.is_crematorium || false} onChange={e => onToggleCrematorium(b.id, e.target.checked)} className="w-3.5 h-3.5 accent-orange-500" />
              Krematorium
            </label>
            <div className="flex-1" />
            <Button size="sm" variant="outline" onClick={() => onEnterBranch({ id: b.id, name: b.name })}>
              <Eye className="w-3.5 h-3.5 mr-1" /> Wejdź
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Employees ────────────────────────────────────────────────────────────────
function EmployeesTab({ company }: { company: CompanyDetail }) {
  const uniqueUsers = company.roles.reduce<Record<string, typeof company.roles[0] & { allRoles: string[] }>>((acc, r) => {
    if (!acc[r.user_id]) acc[r.user_id] = { ...r, allRoles: [r.role] };
    else acc[r.user_id].allRoles.push(r.role);
    return acc;
  }, {});

  return (
    <div className="space-y-2">
      {Object.values(uniqueUsers).map(r => (
        <div key={r.user_id} className="flex items-center gap-4 p-3 rounded-xl border border-border bg-card hover:bg-muted/20 transition-colors">
          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
            {r.user?.photo_url ? <img src={r.user.photo_url} alt="" className="w-full h-full object-cover" /> : `${r.user?.first_name?.[0]}${r.user?.last_name?.[0]}`}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground">{r.user?.first_name} {r.user?.last_name}</p>
            <p className="text-xs text-muted-foreground">{r.user?.email}</p>
          </div>
          <div className="text-right shrink-0 space-y-1">
            <p className="font-mono text-xs text-muted-foreground">{r.user?.user_number}</p>
            <div className="flex gap-1 justify-end">
              {[...new Set(r.allRoles)].map(role => (
                <Badge key={role} variant={role === 'ADMIN' ? 'primary' : 'default'} className="text-[10px] h-4 px-1.5">{role}</Badge>
              ))}
            </div>
          </div>
          {r.branch && <div className="hidden md:block text-xs text-muted-foreground shrink-0"><ChevronRight className="w-3 h-3 inline" /> {r.branch.name}</div>}
        </div>
      ))}
      {!Object.keys(uniqueUsers).length && <p className="text-sm text-muted-foreground text-center py-10">Brak pracowników</p>}
    </div>
  );
}

// ─── Creator ──────────────────────────────────────────────────────────────────
function CreatorTab({ company }: { company: CompanyDetail }) {
  if (!company.creator) return <p className="text-sm text-muted-foreground text-center py-10">Brak danych o założycielu</p>;
  const c = company.creator;
  return (
    <div className="max-w-sm">
      <div className="bg-card rounded-xl border border-border p-5 space-y-3">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-xl font-bold">
            {c.first_name[0]}{c.last_name[0]}
          </div>
          <div>
            <p className="text-base font-semibold text-foreground">{c.first_name} {c.last_name}</p>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><Crown className="w-3 h-3 text-amber-500" />Założyciel konta</p>
          </div>
        </div>
        <div className="space-y-2 pt-2 border-t border-border">
          {[
            { label: 'Email', val: c.email },
            { label: 'Nr użytkownika', val: c.user_number },
          ].map(f => (
            <div key={f.label}>
              <p className="text-xs text-muted-foreground">{f.label}</p>
              <p className="text-sm font-medium text-foreground">{f.val}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
