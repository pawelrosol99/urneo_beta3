'use client';

import { useState, useEffect } from 'react';
import { Calendar, Clock, User as UserIcon, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Props {
  branchId?: string;
  shopId?: string;
}

export function ScheduleWidget({ branchId, shopId }: Props) {
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTodayShifts();
    
    // Supabase Realtime Subscription
    const channel = supabase
      .channel(`public:schedules:${branchId || shopId || 'all'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'schedules' },
        () => {
          loadTodayShifts(); // Refetch shifts on any change
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, shopId]);

  async function loadTodayShifts() {
    try {
      // SECURITY FIX: Calculate 'today' based on Europe/Warsaw timezone to avoid fetching yesterday's data after midnight UTC
      const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
      let q = supabase
        .from('schedules')
        .select('*, user:users(id, first_name, last_name, photo_url)')
        .eq('date', today)
        .order('start_time', { ascending: true });

      if (branchId) q = q.eq('branch_id', branchId);
      if (shopId) q = q.eq('shop_id', shopId);

      const { data, error } = await q;
      if (error) throw error;
      setShifts(data || []);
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
          <Calendar className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold">Grafik na dziś</h3>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
        ) : shifts.length === 0 ? (
          <p className="text-xs text-center text-muted-foreground py-8 italic">Brak zaplanowanych zmian na dziś</p>
        ) : (
          shifts.map(shift => (
            <div key={shift.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 border border-primary/20">
                {shift.user?.photo_url ? (
                  <img src={shift.user.photo_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[10px] font-bold text-primary">
                    {shift.user?.first_name?.[0]}{shift.user?.last_name?.[0]}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground truncate">{shift.user?.first_name} {shift.user?.last_name}</p>
                <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                  <Clock className="w-3 h-3" />
                  <span>{shift.start_time?.slice(0, 5)} - {shift.end_time?.slice(0, 5)}</span>
                </div>
              </div>
              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase border ${
                shift.type === 'VACATION' ? 'bg-orange-500/10 text-orange-600 border-orange-200' :
                shift.type === 'SICK_LEAVE' ? 'bg-destructive/ text-destructive border-destructive' :
                'bg-primary/ text-primary border-primary'
              }`}>
                {shift.type === 'WORK' ? 'PRACA' : shift.type === 'VACATION' ? 'URLOP' : 'L4'}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
