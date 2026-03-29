'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Store, Users, ShoppingCart, ArrowUpRight } from 'lucide-react';
import { getBranchDashboardStatsAction } from '@/modules/branches/branches.actions';
import { runDeduped } from '@/lib/inflight-promise';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';

interface Props {
  branchId: string;
}

export function BranchDashboardView({ branchId }: Props) {
  const { user } = useAuth();
  const [stats, setStats] = useState<{
    shopsCount: number;
    employeesCount: number;
    activeOrdersCount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const dayNames = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];
  const monthNames = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
    'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
  const dateLabel = `${dayNames[now.getDay()]}, ${now.getDate()} ${monthNames[now.getMonth()]} ${now.getFullYear()}`;

  const firstName = user?.first_name ?? 'Użytkowniku';

  function getGreeting() {
    const h = now.getHours();
    if (h < 12) return 'Dzień dobry';
    if (h < 18) return 'Miłego popołudnia';
    return 'Dobry wieczór';
  }

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await runDeduped('branch-dashboard-stats', branchId, () => getBranchDashboardStatsAction(branchId));
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="flex flex-col gap-6">

      {/* ── Welcome bar + KPI row ── */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
        {/* Greeting */}
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            {getGreeting()}, {firstName}!
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{dateLabel}</p>
        </div>

        {/* KPI stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:w-auto lg:ml-auto">
          {loading ? (
            <>
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-card border border-border rounded-2xl p-5 animate-pulse h-[90px]" />
              ))}
            </>
          ) : (
            <>
              <StatCard
                label="Sklepy oddziału"
                value={stats?.shopsCount ?? 0}
                icon={<Store className="w-5 h-5" />}
                iconColor="bg-blue-500/10 text-blue-600 dark:text-blue-400"
              />
              <StatCard
                label="Pracownicy"
                value={stats?.employeesCount ?? 0}
                icon={<Users className="w-5 h-5" />}
                iconColor="bg-green-500/10 text-green-600 dark:text-green-400"
              />
              <StatCard
                label="Aktywne zamówienia"
                value={stats?.activeOrdersCount ?? 0}
                icon={<ShoppingCart className="w-5 h-5" />}
                iconColor="bg-primary/10 text-primary"
              />
            </>
          )}
        </div>
      </div>

      {/* ── Main content grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Left: Quick actions */}
        <div className="lg:col-span-2 flex flex-col gap-5">

          {/* Quick access cards */}
          <Card padding="md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-semibold text-foreground text-sm">Szybki dostęp</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Najczęściej używane moduły</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { tab: 'warehouse', label: 'Magazyn', icon: <Package className="w-5 h-5" />, color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400' },
                { tab: 'shops', label: 'Sklepy', icon: <Store className="w-5 h-5" />, color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' },
                { tab: 'orders', label: 'Zamówienia', icon: <ShoppingCart className="w-5 h-5" />, color: 'bg-orange-500/10 text-orange-600 dark:text-orange-400' },
                { tab: 'funerals', label: 'Pogrzeby', icon: <Flower className="w-5 h-5" />, color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
              ].map(({ tab, label, icon, color }) => (
                <Link
                  key={tab}
                  href={`/branch/${branchId}?tab=${tab}`}
                  className="group flex flex-col items-center gap-2.5 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-all duration-150 cursor-pointer text-center"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${color}`}>
                    {icon}
                  </div>
                  <span className="text-xs font-medium text-foreground">{label}</span>
                </Link>
              ))}
            </div>
          </Card>

          {/* Status overview */}
          <Card padding="md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-semibold text-foreground text-sm">Przegląd statusów</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Aktualny stan oddziału</p>
              </div>
              <Link
                href={`/branch/${branchId}?tab=orders`}
                className="flex items-center gap-1 text-xs text-primary hover:underline font-medium"
              >
                Wszystkie
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'Oczekujące', value: '—', color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
                { label: 'W realizacji', value: '—', color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', dot: 'bg-blue-500' },
                { label: 'Gotowe', value: '—', color: 'bg-green-500/10 text-green-600 dark:text-green-400', dot: 'bg-green-500' },
              ].map(({ label, value, color, dot }) => (
                <div key={label} className={`flex items-center gap-3 p-3.5 rounded-xl ${color.split(' ')[0]}`}>
                  <span className={`w-2.5 h-2.5 rounded-full ${dot} shrink-0`} />
                  <div>
                    <p className={`text-lg font-bold ${color.split(' ').slice(1).join(' ')}`}>{value}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Info panel */}
        <div className="flex flex-col gap-4">
          <Card padding="md">
            <h2 className="font-semibold text-foreground text-sm mb-3">Informacje</h2>
            <div className="flex flex-col gap-3">
              <InfoRow label="Sklepy" value={stats?.shopsCount ?? '—'} loading={loading} />
              <InfoRow label="Pracownicy" value={stats?.employeesCount ?? '—'} loading={loading} />
              <InfoRow label="Aktywne zlecenia" value={stats?.activeOrdersCount ?? '—'} loading={loading} />
            </div>
          </Card>

          <Card padding="md" className="border-dashed border-2 bg-muted/20" noBorder>
            <div className="text-center py-2">
              <div className="w-10 h-10 rounded-xl bg-muted mx-auto mb-3 flex items-center justify-center">
                <BarChart className="w-5 h-5 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-semibold text-foreground mb-1">Wykresy wkrótce</p>
              <p className="text-xs text-muted-foreground">
                Widgety analityczne pojawią się tu w przyszłości.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, loading }: { label: string; value: string | number; loading: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      {loading ? (
        <div className="w-8 h-4 bg-muted rounded animate-pulse" />
      ) : (
        <span className="text-sm font-semibold text-foreground">{value}</span>
      )}
    </div>
  );
}

// Inline icon imports to avoid extra import lines
function Package({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m7.5 4.27 9 5.15" /><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" />
    </svg>
  );
}
function Flower({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" /><path d="M12 2a4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1 4-4" /><path d="M12 14a4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1 4-4" /><path d="M2 12a4 4 0 0 1 4-4 4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4" /><path d="M14 12a4 4 0 0 1 4-4 4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4" />
    </svg>
  );
}
function BarChart({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="20" x2="12" y2="10" /><line x1="18" y1="20" x2="18" y2="4" /><line x1="6" y1="20" x2="6" y2="16" />
    </svg>
  );
}
