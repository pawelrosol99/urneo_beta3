'use client';

import { useEffect, useState, useCallback } from 'react';
import { Clock as ClockIcon, Calendar, Play, Square, Loader2, AlertTriangle } from 'lucide-react';
import { toggleGlobalWorkSessionAction, getMyGlobalActiveWorkSessionAction, type WorkSession } from '@/modules/work-sessions/work-sessions.actions';
import { toast } from 'sonner';

interface Props {
  branchId?: string;
  shopId?: string;
}

export function ClockWidget({ branchId, shopId }: Props) {
  const [time, setTime] = useState(new Date());
  
  const [activeSession, setActiveSession] = useState<{ id: string; started_at: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionDuration, setSessionDuration] = useState('00:00:00');

  const loadSession = useCallback(async () => {
    try {
      setLoading(true);
      const session = await getMyGlobalActiveWorkSessionAction();
      setActiveSession(session as any);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
    
    // Refresh time every second
    const timer = setInterval(() => {
      const now = new Date();
      setTime(now);
      
      // Update running session duration if active
      if (activeSession) {
        const start = new Date(activeSession.started_at);
        const diff = now.getTime() - start.getTime();
        const hrs = Math.floor(diff / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setSessionDuration(
          `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
        );
      }
    }, 1000);
    
    return () => clearInterval(timer);
  }, [activeSession, loadSession]);

  const handleToggleWork = async (force: boolean = false) => {
    try {
      setLoading(true);
      const result = await toggleGlobalWorkSessionAction({ forceDespiteAbsence: force });
      
      if (result === null) {
        toast.success('Zakończono pracę');
        setActiveSession(null);
      } else {
        toast.success('Rozpoczęto pracę');
        setActiveSession(result as any);
      }
    } catch (e: any) {
      if (e.code === 'ABSENCE') {
        if (confirm(`${e.message}\nCzy na pewno chcesz rozpocząć pracę mimo zaplanowanej nieobecności?`)) {
          handleToggleWork(true);
        }
      } else {
        toast.error(e.message || 'Wystąpił błąd');
      }
    } finally {
      setLoading(false);
    }
  };

  const formattedTime = time.toLocaleTimeString('pl-PL', { 
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const dayName = time.toLocaleDateString('pl-PL', { weekday: 'long' });
  const formattedDate = time.toLocaleDateString('pl-PL', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  return (
    <div className="h-full flex flex-col justify-between p-6 bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl border border-primary/10">
      <div className="flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2 text-primary/60 mb-1">
            <ClockIcon className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest">{dayName}</span>
          </div>
          <div className="text-4xl lg:text-5xl font-black tracking-tighter text-foreground tabular-nums mb-1">
            {formattedTime}
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="w-3.5 h-3.5" />
            <span className="text-sm font-medium">{formattedDate}</span>
          </div>
        </div>
      </div>
      
      <div className="mt-4 bg-background/50 rounded-xl p-4 border border-border/50 flex flex-col items-center justify-center gap-3 relative overflow-hidden">
        {activeSession ? (
          <>
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-emerald-400 opacity-80" />
            <span className="text-sm font-semibold text-primary dark:text-primary">W trakcie pracy</span>
            <span className="text-2xl font-mono tracking-tight font-bold">{sessionDuration}</span>
            <button
              onClick={() => handleToggleWork()}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-destructive/ hover:bg-destructive/ text-destructive dark:text-destructive rounded-lg font-bold transition-colors disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Square className="w-5 h-5 fill-current" />}
              Zakończ Pracę
            </button>
          </>
        ) : (
          <>
            <span className="text-sm font-medium text-muted-foreground">Nie jesteś w pracy</span>
            <button
              onClick={() => handleToggleWork()}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-bold transition-colors shadow-sm disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5 fill-current" />}
              Rozpocznij Pracę
            </button>
          </>
        )}
      </div>
    </div>
  );
}
