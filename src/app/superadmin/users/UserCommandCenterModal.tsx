'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  X, User, Building2, Activity, FileText, Clock, LogIn, Shield,
  Mail, Phone, MapPin, Calendar, Key, Car, Edit3, Check,
  Loader2, Store, GitBranch, AlertCircle, CreditCard, Trash2
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { toast } from 'sonner';
import {
  getUserDetailAction,
  getUserWorkSessionsAction,
  getUserLoginHistoryAction,
  getUserPaySupplementsAction,
  getUserLeavesAction,
  updateUserByAdminAction,
  deleteUserByAdminAction,
} from '@/modules/superadmin/superadmin.actions';

// ─── Types ───────────────────────────────────────────────────────────────────

interface UserDetail {
  id: string; user_number: string; email: string;
  first_name: string; last_name: string; phone: string | null;
  birth_date: string | null; city: string | null;
  has_driving_license: boolean; global_role: string; photo_url: string | null;
  created_at: string; updated_at: string;
  notification_preferences: Record<string, boolean> | null;
  companyRoles: {
    id: string; role: string; branch_id: string | null; created_at: string;
    company: { id: string; name: string; company_number: string; nip: string; city: string } | null;
    branch: { id: string; name: string; branch_number: string; city: string } | null;
  }[];
  shopRoles: {
    id: string; role: string; created_at: string;
    shop: { id: string; name: string; shop_number: string } | null;
  }[];
}

type TabId = 'profil' | 'firma' | 'sesje' | 'rozliczenia' | 'urlopy' | 'logowania';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'profil',      label: 'Profil',       icon: <User className="w-3.5 h-3.5" /> },
  { id: 'firma',       label: 'Firma',        icon: <Building2 className="w-3.5 h-3.5" /> },
  { id: 'sesje',       label: 'Sesje pracy',  icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'rozliczenia', label: 'Rozliczenia',  icon: <CreditCard className="w-3.5 h-3.5" /> },
  { id: 'urlopy',      label: 'Urlopy',       icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'logowania',   label: 'Logowania',    icon: <LogIn className="w-3.5 h-3.5" /> },
];

function fmt(d: string | null | undefined) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('pl-PL');
}
function fmtDT(d: string) {
  return new Date(d).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' });
}
function sessionDuration(from: string, to: string | null) {
  if (!to) return <span className="text-primary font-semibold">Trwa</span>;
  const m = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}min`;
}

// ─── Lazy tab wrapper ─────────────────────────────────────────────────────────

function LazyTab<T>({ loader, children }: { loader: () => Promise<T>; children: (data: T) => React.ReactNode }) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    loader().then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-muted-foreground" /></div>;
  if (!data) return <p className="text-sm text-muted-foreground text-center py-10">Brak danych</p>;
  return <>{children(data)}</>;
}

// ─── Profile Tab ──────────────────────────────────────────────────────────────

function ProfileTab({ user, onSaved }: { user: UserDetail; onSaved: () => void }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    first_name: user.first_name, last_name: user.last_name,
    email: user.email, phone: user.phone ?? '',
    birth_date: user.birth_date ?? '', city: user.city ?? '',
    has_driving_license: user.has_driving_license,
    global_role: user.global_role,
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateUserByAdminAction(user.id, {
        ...form, phone: form.phone || null, birth_date: form.birth_date || null, city: form.city || null,
      });
      toast.success('Dane zaktualizowane');
      setEditing(false);
      onSaved();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const fields = [
    { icon: <Mail className="w-3.5 h-3.5" />, label: 'Email', val: user.email },
    { icon: <Phone className="w-3.5 h-3.5" />, label: 'Telefon', val: user.phone || '—' },
    { icon: <MapPin className="w-3.5 h-3.5" />, label: 'Miasto', val: user.city || '—' },
    { icon: <Calendar className="w-3.5 h-3.5" />, label: 'Urodziny', val: fmt(user.birth_date) },
    { icon: <Car className="w-3.5 h-3.5" />, label: 'Prawo jazdy', val: user.has_driving_license ? 'Tak' : 'Nie' },
    { icon: <Shield className="w-3.5 h-3.5" />, label: 'Rola', val: user.global_role === 'SUPERADMIN' ? 'Super Admin' : 'Użytkownik' },
    { icon: <Key className="w-3.5 h-3.5" />, label: 'Nr użytkownika', val: user.user_number },
    { icon: <Calendar className="w-3.5 h-3.5" />, label: 'Konto od', val: fmt(user.created_at) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground text-lg font-bold shrink-0 overflow-hidden">
            {user.photo_url ? <img src={user.photo_url} alt="" className="w-full h-full object-cover" /> : `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`}
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">{user.first_name} {user.last_name}</h3>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <Button size="sm" variant={editing ? 'ghost' : 'outline'} onClick={() => setEditing(e => !e)}>
          {editing ? <><X className="w-3.5 h-3.5 mr-1" />Anuluj</> : <><Edit3 className="w-3.5 h-3.5 mr-1" />Edytuj</>}
        </Button>
      </div>

      {editing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Imię" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
          <Input label="Nazwisko" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
          <Input label="Email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
          <Input label="Telefon" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
          <Input label="Data urodzenia" type="date" value={form.birth_date} onChange={e => setForm(f => ({ ...f, birth_date: e.target.value }))} />
          <Input label="Miasto" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer text-sm">
              <input type="checkbox" checked={form.has_driving_license} onChange={e => setForm(f => ({ ...f, has_driving_license: e.target.checked }))} className="w-4 h-4 accent-primary" />
              Prawo jazdy
            </label>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5">Rola globalna</p>
            <select value={form.global_role} onChange={e => setForm(f => ({ ...f, global_role: e.target.value }))}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
              <option value="USER">Użytkownik</option>
              <option value="SUPERADMIN">Super Admin</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex gap-3">
            <Button onClick={handleSave} loading={saving}><Check className="w-3.5 h-3.5 mr-1.5" /> Zapisz</Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>Anuluj</Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {fields.map(f => (
            <div key={f.label} className="bg-muted/30 rounded-xl p-3 border border-border">
              <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1">{f.icon}<span>{f.label}</span></div>
              <p className="text-sm font-medium text-foreground break-words">{f.val}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Firma Tab ────────────────────────────────────────────────────────────────

function FirmaTab({ user }: { user: UserDetail }) {
  if (user.companyRoles.length === 0 && user.shopRoles.length === 0) {
    return (
      <div className="flex flex-col items-center py-14 text-muted-foreground gap-3">
        <AlertCircle className="w-8 h-8 opacity-30" />
        <p className="text-sm">Użytkownik nie jest przypisany do żadnej firmy ani sklepu.</p>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {user.companyRoles.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2"><Building2 className="w-3.5 h-3.5" /> Role w Firmach</p>
          <div className="space-y-2">
            {user.companyRoles.map(cr => (
              <div key={cr.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{cr.company?.name ?? '—'}</p>
                    <p className="text-xs text-muted-foreground">{cr.company?.company_number} · NIP: {cr.company?.nip} · {cr.company?.city}</p>
                  </div>
                  <Badge variant={cr.role === 'ADMIN' ? 'primary' : 'default'}>{cr.role}</Badge>
                </div>
                {cr.branch && (
                  <div className="bg-muted/40 rounded-lg px-3 py-2 flex items-center gap-2">
                    <GitBranch className="w-3.5 h-3.5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{cr.branch.name}</p>
                      <p className="text-xs text-muted-foreground">{cr.branch.branch_number} · {cr.branch.city}</p>
                    </div>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">Przypisano: {fmt(cr.created_at)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {user.shopRoles.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2"><Store className="w-3.5 h-3.5" /> Role w Sklepach</p>
          <div className="space-y-2">
            {user.shopRoles.map(sr => (
              <div key={sr.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">{sr.shop?.name ?? '—'}</p>
                  <p className="text-xs text-muted-foreground">{sr.shop?.shop_number} · Przypisano: {fmt(sr.created_at)}</p>
                </div>
                <Badge variant={sr.role === 'ADMIN' ? 'primary' : 'default'}>{sr.role}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Modal ───────────────────────────────────────────────────────────────

interface Props {
  userId: string;
  onClose: () => void;
  onDeleted: () => void;
}

export default function UserCommandCenterModal({ userId, onClose, onDeleted }: Props) {
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('profil');
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadUser = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getUserDetailAction(userId);
      setUser(data as UserDetail);
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [userId]);

  useEffect(() => {
    loadUser();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [loadUser]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const handleDelete = async () => {
    if (!confirmDelete) { setConfirmDelete(true); return; }
    setDeleting(true);
    try {
      await deleteUserByAdminAction(userId);
      toast.success('Użytkownik usunięty');
      onDeleted();
      onClose();
    } catch (e: any) { toast.error(e.message); }
    finally { setDeleting(false); setConfirmDelete(false); }
  };

  return (
    // Full-width — modal zajmuje całą dostępną przestrzeń aplikacji (inset-0 bez max-w)
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-stretch justify-stretch" onClick={onClose}>
      <div
        className="relative w-full h-full bg-background flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-xl bg-muted hover:bg-muted/70 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {loading || !user ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* ── Header ── */}
            <div className="border-b border-border bg-muted/20 px-6 pt-5 pb-0 shrink-0">
              <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-4 mb-4 pr-12">
                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-bold text-base shrink-0 overflow-hidden">
                    {user.photo_url
                      ? <img src={user.photo_url} alt="" className="w-full h-full object-cover" />
                      : `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`}
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-semibold text-foreground">{user.first_name} {user.last_name}</h2>
                      <Badge variant={user.global_role === 'SUPERADMIN' ? 'primary' : 'secondary'} className="text-xs">
                        {user.global_role === 'SUPERADMIN' ? 'Super Admin' : 'Użytkownik'}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-3 flex-wrap">
                      <span>{user.email}</span>
                      <span className="font-mono text-xs border border-border rounded px-1.5 py-0.5 bg-muted">{user.user_number}</span>
                    </p>
                  </div>
                  {/* Delete */}
                  <div className="shrink-0 mr-8">
                    {confirmDelete ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-rose-500 font-medium">Na pewno?</span>
                        <Button size="sm" variant="danger" onClick={handleDelete} loading={deleting}>Tak, usuń</Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>Nie</Button>
                      </div>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={handleDelete} className="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10">
                        <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Usuń konto
                      </Button>
                    )}
                  </div>
                </div>

                {/* ── Tabs ── */}
                <div className="flex gap-0.5 overflow-x-auto">
                  {TABS.map(t => (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab(t.id)}
                      className={[
                        'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all',
                        activeTab === t.id
                          ? 'border-primary text-primary'
                          : 'border-transparent text-muted-foreground hover:text-foreground',
                      ].join(' ')}
                    >
                      {t.icon} {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Content ── */}
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-7xl mx-auto px-6 py-6">
                {activeTab === 'profil' && <ProfileTab user={user} onSaved={loadUser} />}
                {activeTab === 'firma' && <FirmaTab user={user} />}

                {activeTab === 'sesje' && (
                  <LazyTab loader={() => getUserWorkSessionsAction(userId)}>
                    {(sessions: any[]) => sessions.length === 0
                      ? <p className="text-sm text-muted-foreground text-center py-10">Brak zarejestrowanych sesji pracy.</p>
                      : (
                        <div className="space-y-2">
                          {sessions.map((s: any) => (
                            <div key={s.id} className="flex items-center justify-between rounded-xl bg-card border border-border px-4 py-3 gap-4">
                              <div>
                                <p className="text-sm font-medium text-foreground">{s.company?.name ?? '—'} {s.branch?.name ? `→ ${s.branch.name}` : ''}</p>
                                <p className="text-xs text-muted-foreground">{fmtDT(s.started_at)}</p>
                              </div>
                              <div className="text-right text-sm shrink-0">
                                <p className="font-medium text-foreground">{sessionDuration(s.started_at, s.ended_at)}</p>
                                <p className="text-xs text-muted-foreground">{s.ended_at ? fmtDT(s.ended_at) : 'W trakcie'}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )
                    }
                  </LazyTab>
                )}

                {activeTab === 'rozliczenia' && (
                  <LazyTab loader={() => getUserPaySupplementsAction(userId)}>
                    {(items: any[]) => items.length === 0
                      ? <p className="text-sm text-muted-foreground text-center py-10">Brak zapisanych rozliczeń.</p>
                      : (
                        <div className="space-y-2">
                          {items.map((item: any) => (
                            <div key={item.id} className="flex items-center justify-between rounded-xl bg-card border border-border px-4 py-3">
                              <div>
                                <p className="text-sm font-medium text-foreground">{item.pay_supplement?.name ?? item.description ?? '—'}</p>
                                <p className="text-xs text-muted-foreground">{item.pay_supplement?.type} · {fmt(item.created_at)}</p>
                              </div>
                              <p className="text-sm font-semibold text-foreground tabular-nums">{Number(item.amount).toFixed(2)} zł</p>
                            </div>
                          ))}
                        </div>
                      )
                    }
                  </LazyTab>
                )}

                {activeTab === 'urlopy' && (
                  <LazyTab loader={() => getUserLeavesAction(userId)}>
                    {(leaves: any[]) => leaves.length === 0
                      ? <p className="text-sm text-muted-foreground text-center py-10">Brak wniosków urlopowych.</p>
                      : (
                        <div className="space-y-2">
                          {leaves.map((l: any) => (
                            <div key={l.id} className="flex items-center justify-between rounded-xl bg-card border border-border px-4 py-3">
                              <div>
                                <p className="text-sm font-medium text-foreground">{l.type}</p>
                                <p className="text-xs text-muted-foreground">{fmt(l.date_from)} – {fmt(l.date_to)}</p>
                                {l.reason && <p className="text-xs text-muted-foreground italic">„{l.reason}"</p>}
                              </div>
                              <Badge variant={l.status === 'APPROVED' ? 'green' : l.status === 'REJECTED' ? 'orange' : 'secondary'}>{l.status}</Badge>
                            </div>
                          ))}
                        </div>
                      )
                    }
                  </LazyTab>
                )}

                {activeTab === 'logowania' && (
                  <LazyTab loader={() => getUserLoginHistoryAction(userId)}>
                    {(logs: any[]) => logs.length === 0
                      ? <p className="text-sm text-muted-foreground text-center py-10">Brak historii logowań.</p>
                      : (
                        <div className="space-y-2">
                          {logs.map((log: any) => (
                            <div key={log.id} className="rounded-xl bg-card border border-border px-4 py-3 space-y-0.5">
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-mono text-foreground">{log.ip_address ?? '—'}</p>
                                <div className="flex items-center gap-2">
                                  <Badge variant={log.status === 'SUCCESS' ? 'green' : 'orange'}>{log.status}</Badge>
                                  <span className="text-xs text-muted-foreground">{fmtDT(log.created_at)}</span>
                                </div>
                              </div>
                              {log.user_agent && <p className="text-xs text-muted-foreground truncate">{log.user_agent}</p>}
                            </div>
                          ))}
                        </div>
                      )
                    }
                  </LazyTab>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
