'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { getAllUsersAction } from '@/modules/superadmin/superadmin.actions';
import {
  Users as UsersIcon, Search, Building2, Store,
  ChevronRight, List, Table2, Shield
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import dynamic from 'next/dynamic';

const UserCommandCenterModal = dynamic(() => import('./UserCommandCenterModal'), { ssr: false });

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
  companyRoles: { role: string; company: { name: string } | null; branch: { name: string } | null }[];
  shopRoles: { role: string; shop: { name: string } | null }[];
}

type ViewMode = 'list' | 'table';

export default function SuperadminUsersPage() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>('list');

  const loadUsers = useCallback(() => {
    setLoading(true);
    getAllUsersAction()
      .then(data => setUsers(data as any))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const q = searchQuery.toLowerCase();
    return users.filter(u =>
      u.first_name?.toLowerCase().includes(q) ||
      u.last_name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.user_number?.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  const handleUserDeleted = useCallback(() => {
    setSelectedUserId(null);
    loadUsers();
  }, [loadUsers]);

  function getAssignment(user: AppUser) {
    const cr = user.companyRoles[0] ?? null;
    const sr = user.shopRoles[0] ?? null;
    if (cr) return { icon: <Building2 className="w-3.5 h-3.5" />, name: `${cr.company?.name ?? '—'}${cr.branch ? ` · ${cr.branch.name}` : ''}` };
    if (sr) return { icon: <Store className="w-3.5 h-3.5" />, name: sr.shop?.name ?? '—' };
    return null;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <UsersIcon className="w-5 h-5 text-primary" />
            <h1 className="text-xl font-semibold text-foreground">Baza Użytkowników</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            {users.length} użytkowników platformy
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center rounded-xl border border-border bg-muted/30 p-1">
            <button
              onClick={() => setView('list')}
              className={['p-1.5 rounded-lg transition-colors', view === 'list' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'].join(' ')}
              title="Widok listy"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView('table')}
              className={['p-1.5 rounded-lg transition-colors', view === 'table' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'].join(' ')}
              title="Widok tabeli"
            >
              <Table2 className="w-4 h-4" />
            </button>
          </div>
          {/* Search */}
          <div className="w-64 relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <Search className="w-3.5 h-3.5" />
            </div>
            <Input
              placeholder="Szukaj..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-8 text-sm"
            />
          </div>
        </div>
      </div>

      {/* ─── Stats ─── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Wszyscy', val: users.length },
          { label: 'Superadmini', val: users.filter(u => u.global_role === 'SUPERADMIN').length },
          { label: 'Bez przypisania', val: users.filter(u => u.companyRoles.length === 0 && u.shopRoles.length === 0).length },
        ].map(s => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{s.val}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ─── Empty ─── */}
      {filteredUsers.length === 0 && (
        <div className="text-center py-16 bg-card rounded-xl border border-border">
          <UsersIcon className="w-10 h-10 mx-auto text-muted-foreground opacity-30 mb-3" />
          <p className="text-sm text-muted-foreground">Brak użytkowników spełniających kryteria</p>
        </div>
      )}

      {/* ─── LIST VIEW ─── */}
      {view === 'list' && filteredUsers.length > 0 && (
        <div className="space-y-2">
          {filteredUsers.map(user => {
            const assignment = getAssignment(user);
            return (
              <button
                key={user.id}
                onClick={() => setSelectedUserId(user.id)}
                className="w-full flex items-center gap-4 p-3.5 rounded-xl border border-border bg-card hover:border-primary/40 hover:bg-primary/[0.02] transition-all text-left group"
              >
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-semibold shrink-0 overflow-hidden">
                  {user.photo_url
                    ? <img src={user.photo_url} alt="" className="w-full h-full object-cover" />
                    : `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}` || '?'}
                </div>
                {/* Name + email */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{user.first_name} {user.last_name}</span>
                    {user.global_role === 'SUPERADMIN' && (
                      <Badge variant="primary" className="text-[10px] px-1.5 h-4">SA</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
                {/* Assignment */}
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground shrink-0 max-w-[220px] truncate">
                  {assignment ? <>{assignment.icon}<span className="truncate">{assignment.name}</span></> : <span className="text-muted-foreground/40">Brak przypisania</span>}
                </div>
                {/* Nr + date */}
                <div className="hidden md:flex flex-col items-end shrink-0 text-right">
                  <span className="text-xs font-mono text-muted-foreground">{user.user_number}</span>
                  <span className="text-xs text-muted-foreground/50">{new Date(user.created_at).toLocaleDateString('pl-PL')}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
              </button>
            );
          })}
        </div>
      )}

      {/* ─── TABLE VIEW ─── */}
      {view === 'table' && filteredUsers.length > 0 && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Użytkownik</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Nr</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Przypisanie</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Rola</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Data</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map(user => {
                  const assignment = getAssignment(user);
                  return (
                    <tr
                      key={user.id}
                      onClick={() => setSelectedUserId(user.id)}
                      className="hover:bg-muted/30 cursor-pointer transition-colors group"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-semibold shrink-0 overflow-hidden">
                            {user.photo_url
                              ? <img src={user.photo_url} alt="" className="w-full h-full object-cover" />
                              : `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{user.first_name} {user.last_name}</p>
                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className="font-mono text-xs text-muted-foreground">{user.user_number}</span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        {assignment ? (
                          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            {assignment.icon}<span className="truncate max-w-[180px]">{assignment.name}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground/40">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <Badge variant={user.global_role === 'SUPERADMIN' ? 'primary' : 'secondary'} className="text-xs">
                          {user.global_role === 'SUPERADMIN' ? 'Super Admin' : 'Użytkownik'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <span className="text-xs text-muted-foreground">{new Date(user.created_at).toLocaleDateString('pl-PL')}</span>
                      </td>
                      <td className="px-4 py-3">
                        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Modal ─── */}
      {selectedUserId && (
        <UserCommandCenterModal
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
          onDeleted={handleUserDeleted}
        />
      )}
    </div>
  );
}
