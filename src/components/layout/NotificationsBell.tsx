'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { getNotificationsBellSnapshotAction, markNotificationReadAction, respondToInvitationAction } from '@/modules/notifications/notifications.actions';
import { Bell, ShoppingCart, ExternalLink, Building2, MapPin, Check, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { toast } from 'sonner';
import { runDeduped } from '@/lib/inflight-promise';
import { supabase } from '@/lib/supabase';

interface CompanyInvitation {
  id: string;
  company_id: string;
  company_role: string;
  status: string;
  created_at: string;
  company: { id: string; name: string } | null;
  invited_by: { id: string; first_name: string; last_name: string; email: string } | null;
}

interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

const STATUS_LABELS: Record<string, string> = {
  WAITING: 'Oczekujące',
  IN_PREPARATION: 'Potwierdzone',
  SENT: 'Wysłane',
};

export function NotificationsBell() {
  const { user, refresh } = useAuth();
  const [open, setOpen] = useState(false);
  const [invitations, setInvitations] = useState<CompanyInvitation[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const userId = user?.id ?? null;
  const branchIdsStr = user?.companyRoles?.map((r) => r.branch_id).filter(Boolean).join(',') ?? '';
  const shopIdsStr = user?.shopRoles?.map((r) => r.shop_id).filter(Boolean).join(',') ?? '';

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);

    try {
      const branchIds = branchIdsStr ? branchIdsStr.split(',').filter(Boolean) : [];
      const shopIds = shopIdsStr ? shopIdsStr.split(',').filter(Boolean) : [];

      const key = `${userId}\t${branchIdsStr}\t${shopIdsStr}`;
      const snap = await runDeduped('notifications-bell', key, () =>
        getNotificationsBellSnapshotAction(branchIds, shopIds)
      );
      setInvitations((snap.invitations as CompanyInvitation[]) || []);
      setNotifications((snap.notifications as AppNotification[]) || []);
    } catch (err) {
      console.error('Błąd pobierania powiadomień (sesja mogła wygasnąć)', err);
    } finally {
      setLoading(false);
    }
  }, [userId, branchIdsStr, shopIdsStr]);

  useEffect(() => {
    if (!userId) return;
    
    // Initial fetch on mount or visibility
    const loadIfVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    const t = window.setTimeout(loadIfVisible, 200);

    const onVisible = () => {
      if (document.visibilityState === 'visible') loadIfVisible();
    };
    document.addEventListener('visibilitychange', onVisible);

    // Supabase Realtime Subscription
    const channel = supabase
      .channel('public:notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          const newNotif = payload.new as AppNotification;
          setNotifications((prev) => [newNotif, ...prev]);
        }
      )
      .subscribe();

    return () => {
      clearTimeout(t);
      document.removeEventListener('visibilitychange', onVisible);
      supabase.removeChannel(channel);
    };
  }, [userId, load]);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadNotifs = notifications.filter((n) => !n.read_at);
  const unreadCount = invitations.length + unreadNotifs.length;

  async function markNotificationRead(id: string) {
    try {
      await markNotificationReadAction(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n)));
    } catch (err) {
      console.error(err);
    }
  }

  function markAllRead() {
    unreadNotifs.forEach((n) => markNotificationRead(n.id));
  }

  const { update } = useSession();

  async function respondToInvitation(invitationId: string, action: 'ACCEPT' | 'REJECT') {
    setRespondingId(invitationId);
    try {
      await respondToInvitationAction(invitationId, action);
      if (action === 'ACCEPT') {
        toast.success('Zaproszenie zaakceptowane. Jesteś teraz w firmie.');
        await update();
        await refresh();
      } else {
        toast.success('Zaproszenie odrzucone.');
      }
      setInvitations((prev) => prev.filter((i) => i.id !== invitationId));
    } catch (err: any) {
      toast.error(err.message || 'Błąd');
    } finally {
      setRespondingId(null);
    }
  }

  function getOrderLink(payload: any) {
    if (!payload) return '#';
    const branchIds = branchIdsStr ? branchIdsStr.split(',').filter(Boolean) : [];
    const shopIds = shopIdsStr ? shopIdsStr.split(',').filter(Boolean) : [];

    if (payload.branch_id && branchIds.includes(payload.branch_id)) {
      return `/branch/${payload.branch_id}?tab=orders`;
    }
    if (payload.shop_id && shopIds.includes(payload.shop_id)) {
      return `/shop/${payload.shop_id}?tab=orders`;
    }
    
    if (payload.status === 'SENT' && payload.branch_id) return `/branch/${payload.branch_id}?tab=orders`;
    if (['WAITING', 'IN_PREPARATION'].includes(payload.status) && payload.shop_id) return `/shop/${payload.shop_id}?tab=orders`;
    
    return '#';
  }

  if (!user) return null;

  const hasAny = invitations.length > 0 || notifications.length > 0;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => { setOpen((o) => !o); if (!open) load(); }}
        className="relative w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-150"
        title="Powiadomienia"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-96 max-h-[85vh] flex flex-col bg-popover border border-border rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-semibold text-foreground">Powiadomienia</span>
              {unreadCount > 0 && (
                <span className="text-xs bg-destructive text-destructive-foreground rounded-full px-1.5 py-0.5 font-medium">
                  {unreadCount}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                Odczytaj wszystkie
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1 min-h-0">
            {loading && (
              <div className="flex justify-center py-8">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {!loading && !hasAny && (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
                <Bell className="w-8 h-8 opacity-30" />
                <p className="text-sm">Brak powiadomień</p>
              </div>
            )}

            {!loading && invitations.length > 0 && (
              <div className="border-b border-border">
                <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Zaproszenia do firmy</p>
                {invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-muted/50 border-b border-border last:border-b-0"
                  >
                    <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center shrink-0 mt-0.5">
                      <Building2 className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{inv.company?.name ?? 'Firma'} zaprasza Cię</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Rola: {inv.company_role === 'ADMIN' ? 'Admin' : 'Pracownik'}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => respondToInvitation(inv.id, 'ACCEPT')}
                          disabled={respondingId === inv.id}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50"
                        >
                          {respondingId === inv.id ? (
                            <span className="animate-pulse">…</span>
                          ) : (
                            <>
                              <Check className="w-3 h-3" />
                              Akceptuj
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => respondToInvitation(inv.id, 'REJECT')}
                          disabled={respondingId === inv.id}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg border border-border text-muted-foreground text-xs font-medium hover:bg-muted disabled:opacity-50"
                        >
                          <X className="w-3 h-3" />
                          Odrzuć
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && notifications.length > 0 && (
              <div className="border-b border-border">
                <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Powiadomienia</p>
                {notifications.map((n) => {
                  const isRead = !!n.read_at;
                  let link: string | null = null;
                  let content: React.ReactNode = null;

                  if (n.type === 'ORDER_STATUS_CHANGED' && n.payload) {
                    const payload = n.payload as any;
                    link = getOrderLink(payload);
                    const statusLabel = STATUS_LABELS[payload.status] || payload.status;
                    const isSent = payload.status === 'SENT';

                    content = (
                      <div className={[
                        'flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors border-b border-border last:border-none',
                        isRead ? 'opacity-60' : '',
                      ].join(' ')}>
                        <div className={[
                          'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                          isSent ? 'bg-primary/15' : 'bg-orange-50 dark:bg-orange-950',
                        ].join(' ')}>
                          <ShoppingCart className={['w-4 h-4', isSent ? 'text-primary' : 'text-orange-500'].join(' ')} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{n.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {isSent
                              ? `Do odbioru · ${payload.shop_name || 'Sklep'}`
                              : `${statusLabel} · ${payload.shop_name || payload.branch_name || ''}`
                            }
                          </p>
                          <p className="text-xs text-muted-foreground/60 mt-0.5">
                            {new Date(n.created_at).toLocaleString('pl-PL')}
                          </p>
                        </div>
                        {!isRead && <div className="w-2 h-2 bg-primary rounded-full shrink-0 mt-2" />}
                      </div>
                    );
                  } else {
                    link = n.type === 'BRANCH_ASSIGNMENT' && n.payload?.branch_id
                      ? `/branch/${n.payload.branch_id}`
                      : null;
                    content = (
                      <div className={[
                        'flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors border-b border-border last:border-none',
                        isRead ? 'opacity-60' : '',
                      ].join(' ')}>
                        <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center shrink-0 mt-0.5">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{n.title}</p>
                          {n.body && <p className="text-xs text-muted-foreground mt-0.5">{n.body}</p>}
                          <p className="text-xs text-muted-foreground/60 mt-0.5">
                            {new Date(n.created_at).toLocaleString('pl-PL')}
                          </p>
                        </div>
                        {!isRead && <div className="w-2 h-2 bg-primary rounded-full shrink-0 mt-2" />}
                      </div>
                    );
                  }

                  if (link && link !== '#') {
                    return (
                      <Link
                        key={n.id}
                        href={link}
                        onClick={() => { markNotificationRead(n.id); setOpen(false); }}
                        className="block w-full text-left"
                      >
                        {content}
                      </Link>
                    );
                  }

                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="w-full text-left"
                    >
                      {content}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          
          <div className="border-t border-border p-4 bg-muted/20 shrink-0">
            <Link 
              href="/profile?tab=notifications" 
              onClick={() => setOpen(false)}
              className="flex items-center justify-center w-full py-2.5 rounded-xl text-xs font-bold text-primary bg-primary/5 border border-primary/20 hover:bg-primary/10 transition-all shadow-sm"
            >
              Zobacz pełną historię powiadomień
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
