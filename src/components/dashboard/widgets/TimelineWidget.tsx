'use client';

import { useState, useEffect } from 'react';
import { History, ShoppingCart, Flower2, Flame, UserPlus, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Props {
  branchId: string;
}

export function TimelineWidget({ branchId }: Props) {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTimeline();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  async function loadTimeline() {
    try {
      // We'll combine funerals and orders for a simple timeline
      const [funeralsRes, ordersRes] = await Promise.all([
        supabase.from('funerals').select('id, deceased_name, created_at, date, time').eq('branch_id', branchId).order('created_at', { ascending: false }).limit(5),
        supabase.from('orders').select('id, order_number, created_at').eq('branch_id', branchId).order('created_at', { ascending: false }).limit(5)
      ]);

      const combined = [
        ...(funeralsRes.data || []).map(f => ({ 
          id: f.id, 
          type: 'FUNERAL', 
          title: `Nowy pogrzeb: ${f.deceased_name}`, 
          time: new Date(f.created_at),
          icon: <Flower2 className="w-3 h-3" />,
          color: 'bg-rose-500/10 text-rose-600'
        })),
        ...(ordersRes.data || []).map(o => ({ 
          id: o.id, 
          type: 'ORDER', 
          title: `Nowe zamówienie #${o.order_number}`, 
          time: new Date(o.created_at),
          icon: <ShoppingCart className="w-3 h-3" />,
          color: 'bg-blue-500/10 text-blue-600'
        }))
      ].sort((a, b) => b.time.getTime() - a.time.getTime()).slice(0, 8);

      setEvents(combined);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="h-full flex flex-col bg-card rounded-2xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold">Ostatnia Aktywność</h3>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 custom-scrollbar relative">
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
        ) : events.length === 0 ? (
          <p className="text-xs text-center text-muted-foreground py-8 italic">Brak aktywności</p>
        ) : (
          <div className="space-y-6">
            <div className="absolute left-[27px] top-6 bottom-6 w-0.5 bg-border/40" />
            
            {events.map((event, idx) => (
              <div key={`${event.type}-${event.id}`} className="relative flex items-start gap-4">
                <div className={`z-10 w-4 h-4 rounded-full mt-1 shrink-0 flex items-center justify-center border-2 border-card ${event.color}`}>
                  {event.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-foreground leading-tight">{event.title}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {event.time.toLocaleDateString('pl-PL')} o {event.time.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
