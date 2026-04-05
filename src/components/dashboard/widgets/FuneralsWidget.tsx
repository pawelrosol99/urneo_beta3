'use client';

import { useState, useEffect } from 'react';
import { Flower2, MapPin, Clock, User, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Props {
  branchId: string;
}

export function FuneralsWidget({ branchId }: Props) {
  const [funerals, setFunerals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTodayFunerals();
    
    // Supabase Realtime Subscription
    const channel = supabase
      .channel(`public:funerals:${branchId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'funerals', filter: `branch_id=eq.${branchId}` },
        () => {
          loadTodayFunerals(); // Refetch today's funerals on any change
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  async function loadTodayFunerals() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('funerals')
        .select('*')
        .eq('branch_id', branchId)
        .eq('date', today)
        .order('time', { ascending: true });

      if (error) throw error;
      setFunerals(data || []);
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
          <Flower2 className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold">Pogrzeby na dziś</h3>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
        ) : funerals.length === 0 ? (
          <p className="text-xs text-center text-muted-foreground py-8 italic">Brak pogrzebów w dniu dzisiejszym</p>
        ) : (
          funerals.map(funeral => (
            <div key={funeral.id} className="p-3 rounded-xl bg-muted/30 border border-border space-y-2">
              <div className="flex justify-between items-start gap-2">
                <p className="text-sm font-black text-foreground uppercase tracking-tight leading-tight">
                  {funeral.deceased_name}
                </p>
                <div className="shrink-0 flex items-center gap-1.5 px-2 py-0.5 bg-primary/10 text-primary rounded-lg text-[10px] font-bold">
                  <Clock className="w-3 h-3" />
                  {funeral.time?.slice(0, 5)}
                </div>
              </div>
              
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{funeral.cemetery || 'Nie określono'}</span>
                </div>
                {funeral.employee_assigned && (
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium">
                    <User className="w-3 h-3 shrink-0" />
                    <span>Pracownik: {funeral.employee_assigned}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
