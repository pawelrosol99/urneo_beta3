'use client';

import { useState, useEffect, useCallback } from 'react';
import { Play, Square } from 'lucide-react';
import { getMyGlobalActiveWorkSessionAction, toggleGlobalWorkSessionAction } from '@/modules/work-sessions/work-sessions.actions';
import { runDeduped } from '@/lib/inflight-promise';
import { toast } from 'sonner';

function formatDurationMs(ms: number): string {
  if (ms < 0) return '00:00';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GlobalWorkSessionWidget() {
  const [activeSession, setActiveSession] = useState<{ id: string; started_at: string; branch?: unknown } | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [elapsed, setElapsed] = useState('');

  const loadSession = useCallback(async () => {
    try {
      const session = await runDeduped('global-work-session', 'me', () => getMyGlobalActiveWorkSessionAction());
      setActiveSession(session);
    } catch {
      setActiveSession(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => loadSession(), 150);
    const handleRefresh = () => loadSession();
    window.addEventListener('refresh-work-session', handleRefresh);
    return () => {
      clearTimeout(t);
      window.removeEventListener('refresh-work-session', handleRefresh);
    };
  }, [loadSession]);

  useEffect(() => {
    if (!activeSession?.started_at) {
      setElapsed('');
      return;
    }
    const tick = () => {
      const start = new Date(activeSession.started_at).getTime();
      setElapsed(formatDurationMs(Date.now() - start));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeSession?.started_at]);

  async function handleToggle() {
    try {
      setToggling(true);
      let newSession;
      try {
        newSession = await toggleGlobalWorkSessionAction();
      } catch (err: unknown) {
        const e = err as Error & { code?: string };
        if (e.code === 'ABSENCE') {
          const ok = window.confirm(
            `${e.message || 'Masz urlop/L4 w tym dniu.'}\n\nCzy mimo to rozpocząć sesję pracy?`
          );
          if (!ok) return;
          newSession = await toggleGlobalWorkSessionAction({ forceDespiteAbsence: true });
        } else {
          throw err;
        }
      }
      setActiveSession(newSession);
      if (newSession) {
        const br = newSession.branch as { name?: string } | { name?: string }[] | undefined;
        const branchName = Array.isArray(br) ? br[0]?.name : br?.name;
        toast.success(`Rozpoczęto pracę w ${branchName || 'oddziale'}`);
      } else {
        toast.success('Zakończono pracę');
      }
      window.dispatchEvent(new Event('refresh-work-session'));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd operacji');
    } finally {
      setToggling(false);
    }
  }

  if (loading) return <div className="w-8 h-8 rounded-full border border-border bg-muted/50 animate-pulse" />;

  const isActive = !!activeSession;

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={toggling}
      title={isActive ? 'Zakończ sesję pracy' : 'Rozpocznij sesję pracy (pierwszy oddział)'}
      className={[
        'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold font-mono tabular-nums transition-all border shadow-sm',
        isActive
          ? 'bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20'
          : 'bg-transparent text-muted-foreground border-transparent hover:bg-muted hover:text-foreground',
      ].join(' ')}
    >
      {toggling ? (
        <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
      ) : isActive ? (
        <Square className="w-3.5 h-3.5 shrink-0 fill-current" />
      ) : (
        <Play className="w-3.5 h-3.5 shrink-0 fill-current" />
      )}
      {isActive && elapsed && <span className="text-[11px] leading-none">{elapsed}</span>}
    </button>
  );
}
