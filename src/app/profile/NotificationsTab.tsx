'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { getGroupedNotificationHistoryAction, markAllNotificationsReadAction, markNotificationReadAction } from '@/modules/notifications/notifications.actions';
import { Bell, ShoppingCart, MapPin, CheckCircle2, Loader2 } from 'lucide-react';
import { formatDateTimePL } from '@/lib/format';
import { toast } from 'sonner';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

export function NotificationsTab() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);

  const load = useCallback(async () => {
    try {
      const data = await getGroupedNotificationHistoryAction();
      setNotifications(data);
    } catch (err) {
      console.error(err);
      toast.error('Błąd pobierania historii powiadomień.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markAllAsRead = async () => {
    try {
      await markAllNotificationsReadAction();
      setNotifications(prev => prev.map(n => n.read_at ? n : { ...n, read_at: new Date().toISOString() }));
      toast.success('Oznaczono wszystkie jako odczytane.');
    } catch (err) {
      toast.error('Wystąpił błąd.');
    }
  };

  const markAsRead = async (id: string, currentReadAt: string | null) => {
    if (currentReadAt) return;
    try {
      await markNotificationReadAction(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const branchIdsStr = user?.companyRoles?.map((r) => r.branch_id).filter(Boolean).join(',') ?? '';
  const shopIdsStr = user?.shopRoles?.map((r) => r.shop_id).filter(Boolean).join(',') ?? '';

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

  // Grupowanie
  const groups: Record<string, any[]> = {};
  
  notifications.forEach(n => {
    const d = new Date(n.created_at);
    // simplified grouping by date string
    const dateStr = d.toLocaleDateString('pl-PL', { year: 'numeric', month: 'long', day: 'numeric' });
    if (!groups[dateStr]) groups[dateStr] = [];
    groups[dateStr].push(n);
  });

  const unreadCount = notifications.filter(n => !n.read_at).length;

  if (loading) {
    return (
      <Card className="p-12 flex flex-col items-center justify-center gap-4 text-muted-foreground">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p>Ładowanie historii powiadomień...</p>
      </Card>
    );
  }

  if (notifications.length === 0) {
    return (
      <Card className="p-12 flex flex-col items-center justify-center gap-4 text-muted-foreground border-dashed">
        <Bell className="w-12 h-12 opacity-20" />
        <p className="font-medium text-foreground">Brak powiadomień</p>
        <p className="text-sm">Twoja historia powiadomień jest pusta.</p>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col h-[700px] max-h-[80vh]">
      <CardHeader 
        title="Historia powiadomień"
        subtitle={unreadCount > 0 ? `Masz ${unreadCount} nieodczytanych powiadomień` : "Jesteś na bieżąco"}
        action={
          unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllAsRead} className="gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Odznacz wszystkie
            </Button>
          )
        }
      />
      <div className="flex-1 p-4 bg-muted/5 overflow-y-auto">
        <div className="flex flex-col gap-6">
          {Object.entries(groups).map(([dateLabel, notifs]) => (
            <div key={dateLabel}>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 px-1">
                {dateLabel}
              </h3>
              <div className="flex flex-col gap-2">
                {notifs.map(n => {
                  const isRead = !!n.read_at;
                  let link = '#';
                  let icon = <Bell className="w-4 h-4 text-primary" />;
                  let iconContainerClass = "bg-primary/10";

                  if (n.type === 'ORDER_STATUS_CHANGED' && n.payload) {
                    const payload = n.payload as any;
                    link = getOrderLink(payload);
                    const isSent = payload.status === 'SENT';
                    iconContainerClass = isSent ? 'bg-primary/15' : 'bg-orange-50 dark:bg-orange-950';
                    icon = <ShoppingCart className={['w-4 h-4', isSent ? 'text-primary' : 'text-orange-500'].join(' ')} />;
                  } else if (n.type === 'BRANCH_ASSIGNMENT' && n.payload?.branch_id) {
                    link = `/branch/${n.payload.branch_id}`;
                    iconContainerClass = 'bg-muted';
                    icon = <MapPin className="w-4 h-4 text-muted-foreground" />;
                  }

                  const content = (
                    <div className={["flex items-start gap-4 p-4 rounded-xl border transition-all", isRead ? 'bg-card border-border/50 opacity-80' : 'bg-background border-primary/20 shadow-sm'].join(' ')}>
                       <div className={["w-10 h-10 rounded-xl flex items-center justify-center shrink-0", iconContainerClass].join(' ')}>
                         {icon}
                       </div>
                       <div className="flex-1 min-w-0">
                         <div className="flex items-start justify-between gap-2">
                           <p className={["text-sm font-semibold truncate", isRead ? 'text-foreground' : 'text-primary'].join(' ')}>
                             {n.title}
                           </p>
                           <p className="text-xs text-muted-foreground whitespace-nowrap pt-0.5">
                             {formatDateTimePL(n.created_at).split(' ')[1]}
                           </p>
                         </div>
                         <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                           {n.body || n.payload?.shop_name || n.payload?.branch_name || ''}
                         </p>
                       </div>
                       {!isRead && <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />}
                    </div>
                  );

                  return link !== '#' ? (
                    <Link key={n.id} href={link} onClick={() => markAsRead(n.id, n.read_at)} className="block outline-none hover:opacity-90">
                      {content}
                    </Link>
                  ) : (
                    <button key={n.id} onClick={() => markAsRead(n.id, n.read_at)} className="w-full text-left outline-none hover:opacity-90">
                      {content}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
