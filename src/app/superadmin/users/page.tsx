'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { getAllUsersAction, getUserWorkSessionsAction } from '@/modules/superadmin/superadmin.actions';
import { Users as UsersIcon, Mail, Phone, Calendar, Search, Activity, Building2, Store, CalendarDays, Key, MapPin } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';

interface UserRole {
  role: string;
  company?: { name: string } | null;
  branch?: { name: string } | null;
  shop?: { name: string } | null;
}

interface AppUser {
  id: string;
  user_number: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  created_at: string;
  global_role: string;
  photo_url: string | null;
  companyRoles: { role: string; branch_id: string | null; company: { name: string } | null; branch: { name: string } | null }[];
  shopRoles: { role: string; shop: { name: string } | null }[];
}

interface WorkSession {
  id: string;
  started_at: string;
  ended_at: string | null;
  branch: { name: string } | null;
  company: { name: string } | null;
}

function UserSessionsList({ userId }: { userId: string }) {
  const [sessions, setSessions] = useState<WorkSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUserWorkSessionsAction(userId)
      .then((data: any[]) => {
        // Map data safely since Supabase might return relations as arrays
        const mapped = data.map(d => ({
          ...d,
          branch: Array.isArray(d.branch) ? d.branch[0] : d.branch,
          company: Array.isArray(d.company) ? d.company[0] : d.company,
        }));
        setSessions(mapped);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) return <div className="py-8 text-center"><div className="w-5 h-5 mx-auto border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!sessions.length) return <p className="text-sm text-muted-foreground py-6 text-center">Brak zarejestrowanych sesji pracy.</p>;

  return (
    <div className="space-y-3">
      {sessions.map((s) => (
        <div key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-muted/30 border border-border gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                {new Date(s.started_at).toLocaleDateString()}
              </p>
              <p className="text-xs text-muted-foreground">
                {s.company?.name} {s.branch ? `— ${s.branch.name}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm font-mono shrink-0">
            <div className="text-right">
              <p className="text-muted-foreground text-xs font-sans">Start</p>
              <p>{new Date(s.started_at).toLocaleTimeString().slice(0, 5)}</p>
            </div>
            <div className="w-4 h-[1px] bg-border" />
            <div className="text-right min-w-[3rem]">
              <p className="text-muted-foreground text-xs font-sans">Koniec</p>
              <p>{s.ended_at ? new Date(s.ended_at).toLocaleTimeString().slice(0, 5) : <span className="text-primary font-semibold">Trwa</span>}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SuperadminUsersPage() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'profil' | 'uprawnienia' | 'aktywnosc'>('profil');

  useEffect(() => {
    getAllUsersAction()
      .then((data) => setUsers(data as any))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const q = searchQuery.toLowerCase();
    return users.filter((u) => 
      u.first_name?.toLowerCase().includes(q) ||
      u.last_name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.user_number?.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <UsersIcon className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">Baza Użytkowników</h1>
          </div>
          <p className="text-muted-foreground text-sm">Zarządzaj i przeglądaj wszystkich użytkowników platformy.</p>
        </div>
        <div className="w-full sm:w-72 relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <Search className="w-4 h-4" />
          </div>
          <Input 
            placeholder="Szukaj użytkownika..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredUsers.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-2xl border border-border">
            <UsersIcon className="w-12 h-12 mx-auto text-muted-foreground opacity-30 mb-3" />
            <p className="text-muted-foreground font-medium">Brak użytkowników spełniających kryteria</p>
          </div>
        ) : (
          filteredUsers.map((user) => {
            const isExpanded = expandedUserId === user.id;

            return (
              <div 
                key={user.id} 
                className={['rounded-2xl border transition-all duration-200 overflow-hidden', isExpanded ? 'border-primary shadow-md' : 'border-border bg-card hover:border-primary/40 focus-within:border-primary/40'].join(' ')}
                style={!isExpanded ? { boxShadow: 'var(--shadow-card)' } : {}}
              >
                {/* Header row (always visible) */}
                <button 
                  onClick={() => {
                    setExpandedUserId(isExpanded ? null : user.id);
                    if (!isExpanded) setActiveTab('profil');
                  }}
                  className={['w-full flex items-center gap-4 p-4 text-left transition-colors', isExpanded ? 'bg-primary/[0.03]' : 'bg-transparent'].join(' ')}
                >
                  <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold shrink-0 overflow-hidden shadow-sm">
                    {user.photo_url ? (
                      <img src={user.photo_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}` || '?'
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-foreground truncate">
                        {user.first_name} {user.last_name}
                      </h3>
                      {user.global_role === 'SUPERADMIN' && (
                        <Badge variant="primary" className="text-[10px] px-1.5 py-0 h-4">SUPERADMIN</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate flex items-center gap-3">
                      <span>{user.email}</span>
                      <span className="hidden sm:inline-flex items-center gap-1"><Key className="w-3 h-3" /> {user.user_number}</span>
                    </p>
                  </div>
                </button>

                {/* Expanded content */}
                {isExpanded && (
                  <div className="border-t border-border bg-card">
                    {/* Tabs navigation */}
                    <div className="px-5 pt-5 pb-1">
                      <div className="flex gap-2 bg-muted/30 p-1.5 rounded-2xl border border-border shadow-none overflow-x-auto">
                        {[
                          { id: 'profil', label: 'Profil użytkownika', icon: <UsersIcon className="w-4 h-4" /> },
                          { id: 'uprawnienia', label: 'Uprawnienia firmowe', icon: <Building2 className="w-4 h-4" /> },
                          { id: 'aktywnosc', label: 'Zarejestrowana Aktywność', icon: <Activity className="w-4 h-4" /> },
                        ].map((t) => (
                          <button
                            key={t.id}
                            onClick={() => setActiveTab(t.id as any)}
                            className={['flex shrink-0 items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all', activeTab === t.id ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-muted'].join(' ')}
                          >
                            {t.icon}
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Tab content */}
                    <div className="p-5">
                      {activeTab === 'profil' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><Key className="w-3.5 h-3.5" /> Numer Użytkownika</p>
                            <p className="font-medium text-sm text-foreground">{user.user_number}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> Adres email</p>
                            <p className="font-medium text-sm text-foreground">{user.email}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Telefon</p>
                            <p className="font-medium text-sm text-foreground">{user.phone || '—'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Utworzono</p>
                            <p className="font-medium text-sm text-foreground">{new Date(user.created_at).toLocaleDateString()}</p>
                          </div>
                        </div>
                      )}

                      {activeTab === 'uprawnienia' && (
                        <div className="space-y-4">
                          {user.companyRoles.length === 0 && user.shopRoles.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Użytkownik nie posiada przypisanych ról.</p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Company Roles */}
                              {user.companyRoles.length > 0 && (
                                <Card>
                                  <CardHeader title="Role w Firmach i Oddziałach" />
                                  <div className="p-3 pt-0 space-y-2">
                                    {user.companyRoles.map((cr, idx) => (
                                      <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-muted/50 gap-2">
                                        <div>
                                          <p className="text-sm font-semibold flex items-center gap-1.5">
                                            <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                                            {cr.company?.name || 'Nieznana Firma'}
                                          </p>
                                          {cr.branch && (
                                            <p className="text-xs text-muted-foreground mt-0.5 ml-5 flex items-center gap-1">
                                              <MapPin className="w-3 h-3" />
                                              Oddział: {cr.branch.name}
                                            </p>
                                          )}
                                        </div>
                                        <Badge variant={cr.role === 'ADMIN' ? 'primary' : 'default'} className="w-fit">{cr.role}</Badge>
                                      </div>
                                    ))}
                                  </div>
                                </Card>
                              )}

                              {/* Shop Roles */}
                              {user.shopRoles.length > 0 && (
                                <Card>
                                  <CardHeader title="Role w Sklepach" />
                                  <div className="p-3 pt-0 space-y-2">
                                    {user.shopRoles.map((sr, idx) => (
                                      <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-muted/50 gap-2">
                                        <p className="text-sm font-semibold flex items-center gap-1.5">
                                          <Store className="w-3.5 h-3.5 text-muted-foreground" />
                                          {sr.shop?.name || 'Nieznany Sklep'}
                                        </p>
                                        <Badge variant={sr.role === 'ADMIN' ? 'primary' : 'default'} className="w-fit">{sr.role}</Badge>
                                      </div>
                                    ))}
                                  </div>
                                </Card>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {activeTab === 'aktywnosc' && (
                        <div className="max-w-2xl">
                          <UserSessionsList userId={user.id} />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
