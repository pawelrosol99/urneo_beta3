'use client';

import { useState, useEffect } from 'react';
import { FileText, UserPlus, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { getJobApplicationsAction, updateJobApplicationStatusAction } from '@/modules/widgets/widgets.actions';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

interface Props {
  branchId: string;
}

export function ApplicationsWidget({ branchId }: Props) {
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadApps();
    
    // Supabase Realtime Subscription
    const channel = supabase
      .channel(`public:job_applications:${branchId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'job_applications', filter: `branch_id=eq.${branchId}` },
        () => {
          loadApps(); // Refetch apps on any change
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  async function loadApps() {
    try {
      const data = await getJobApplicationsAction(branchId);
      setApps(data);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(id: string, current: string) {
    const next = current === 'nowe' ? 'rozmowa' : current === 'rozmowa' ? 'zatrudniony' : 'nowe';
    try {
      await updateJobApplicationStatusAction(id, next);
      setApps(prev => prev.map(a => a.id === id ? { ...a, status: next } : a));
      toast.success('Status zaktualizowany');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  const statusMap: Record<string, { label: string; color: string }> = {
    'nowe': { label: 'Nowe', color: 'bg-blue-500/10 text-blue-600 border-blue-200' },
    'rozmowa': { label: 'Rozmowa', color: 'bg-orange-500/10 text-orange-600 border-orange-200' },
    'zatrudniony': { label: 'Zatrudniony', color: 'bg-primary/ text-primary border-primary' },
    'odrzucone': { label: 'Odrzucone', color: 'bg-destructive/ text-destructive border-destructive' },
  };

  return (
    <div className="h-full flex flex-col bg-card rounded-2xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold">Podania o pracę</h3>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
        ) : apps.length === 0 ? (
          <p className="text-xs text-center text-muted-foreground py-8 italic">Brak podrań o pracę</p>
        ) : (
          apps.map(app => (
            <div key={app.id} className="p-3 rounded-xl bg-muted/30 border border-border flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-xs shrink-0 border border-primary/20">
                {app.candidate_name[0]}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-foreground truncate">{app.candidate_name}</p>
                <p className="text-[10px] text-muted-foreground truncate font-medium uppercase tracking-tight">{app.position}</p>
              </div>
              <button 
                onClick={() => handleStatusChange(app.id, app.status)}
                className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase border transition-all ${statusMap[app.status]?.color || 'bg-muted text-muted-foreground border-border'}`}
              >
                {statusMap[app.status]?.label || app.status}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
