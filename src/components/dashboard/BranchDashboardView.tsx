import { useEffect, useState, useCallback } from 'react';
import { runDeduped } from '@/lib/inflight-promise';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { WidgetGrid } from './WidgetGrid';
import { 
  getWidgetsAction, 
  getDashboardWidgetsAction, 
  saveDashboardLayoutAction, 
  removeDashboardWidgetAction 
} from '@/modules/widgets/widgets.actions';
import { getBranchDashboardStatsAction } from '@/modules/branches/branches.actions';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Settings2, Plus, LayoutDashboard, Check, Save } from 'lucide-react';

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
  
  // Widget System State
  const [isEditing, setIsEditing] = useState(false);
  const [availableWidgets, setAvailableWidgets] = useState<any[]>([]);
  const [dashboardWidgets, setDashboardWidgets] = useState<any[]>([]);
  const [layoutLoading, setLayoutLoading] = useState(true);
  const [isDirty, setIsDirty] = useState(false);

  const now = new Date();
  const dayNames = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];
  const monthNames = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
    'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
  const dateLabel = `${dayNames[now.getDay()]}, ${now.getDate()} ${monthNames[now.getMonth()]} ${now.getFullYear()}`;

  const firstName = user?.first_name ?? 'Użytkowniku';

  const loadStats = useCallback(async () => {
    try {
      const data = await runDeduped('branch-dashboard-stats', branchId, () => getBranchDashboardStatsAction(branchId));
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  }, [branchId]);

  const loadDashboard = useCallback(async () => {
    setLayoutLoading(true);
    try {
      const [all, userLayout] = await Promise.all([
        getWidgetsAction(),
        getDashboardWidgetsAction({ branchId })
      ]);
      setAvailableWidgets(all.filter((w: any) => w.is_enabled));
      setDashboardWidgets(userLayout);
    } catch (err: any) {
      toast.error('Błąd ładowania dashboardu');
    } finally {
      setLayoutLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    Promise.all([loadStats(), loadDashboard()]).finally(() => setLoading(false));
  }, [loadStats, loadDashboard]);

  function getGreeting() {
    const h = now.getHours();
    if (h < 12) return 'Dzień dobry';
    if (h < 18) return 'Miłego popołudnia';
    return 'Dobry wieczór';
  }

  async function handleAddWidget(widget: any) {
    // Check if already on dashboard
    if (dashboardWidgets.some(dw => dw.widget_id === widget.id)) {
      toast.error('Ten widget jest już na Twoim dashboardzie');
      return;
    }

    const newDw = {
      id: `temp-${Date.now()}`,
      widget_id: widget.id,
      widget: widget,
      x: 0,
      y: Infinity, // put at the bottom
      w: widget.default_w,
      h: widget.default_h,
      branch_id: branchId
    };

    setDashboardWidgets(prev => [...prev, newDw]);
    setIsDirty(true);
  }

  async function handleRemoveWidget(id: string) {
    try {
      if (!id.startsWith('temp-')) {
        await removeDashboardWidgetAction(id);
      }
      setDashboardWidgets(prev => prev.filter(w => w.id !== id));
      toast.success('Widget usunięty');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  function handleLayoutChange(newLayout: any[]) {
    setDashboardWidgets(prev => {
      const updated = prev.map(w => {
        const item = newLayout.find(l => l.i === w.id);
        if (item) {
          return { ...w, x: item.x, y: item.y, w: item.w, h: item.h };
        }
        return w;
      });
      // Check if anything actually changed to set dirty
      return updated;
    });
    setIsDirty(true);
  }

  async function handleSave() {
    try {
      const toSave = dashboardWidgets.map(({ id, widget, ...rest }) => {
        const clean: any = { ...rest };
        if (id.startsWith('temp-')) delete clean.id; else clean.id = id;
        return clean;
      });
      await saveDashboardLayoutAction(toSave);
      toast.success('Układ zapisany');
      setIsEditing(false);
      setIsDirty(false);
      await loadDashboard(); // refresh IDs
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <div className="flex flex-col gap-8 pb-20">

      {/* ── Welcome bar ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-3xl font-black text-foreground tracking-tight flex items-center gap-3">
            <span className="text-primary/40">#</span> {getGreeting()}, {firstName}!
          </h1>
          <div className="flex items-center gap-2 mt-1.5">
            <p className="text-sm font-medium text-muted-foreground">{dateLabel}</p>
            <div className="w-1 h-1 rounded-full bg-border" />
            <p className="text-[10px] uppercase font-bold tracking-widest text-primary/60">Urneo SaaS Dashboard</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isEditing ? (
            <>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsEditing(false);
                  loadDashboard(); // reset
                }}
              >
                Anuluj
              </Button>
              <Button variant="primary" onClick={handleSave} className="gap-2 shadow-lg shadow-primary/20">
                <Save className="w-4 h-4" />
                Zastosuj zmiany
              </Button>
            </>
          ) : (
            <Button 
              variant="outline" 
              onClick={() => setIsEditing(true)} 
              className="gap-2 border-primary/20 text-primary hover:bg-primary/5"
            >
              <Settings2 className="w-4 h-4" />
              Tryb edycji
            </Button>
          )}
        </div>
      </div>

      {/* ── Edit Mode Gallery ── */}
      {isEditing && (
        <div className="bg-primary/5 border border-primary/20 rounded-3xl p-6 mb-2 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-foreground">Dodaj Widgety</h2>
              <p className="text-xs text-muted-foreground font-medium">Kliknij w widget, aby dodać go do swojej siatki</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
            {availableWidgets.map(w => {
              const isOnDashboard = dashboardWidgets.some(dw => dw.widget_id === w.id);
              return (
                <button
                  key={w.id}
                  onClick={() => handleAddWidget(w)}
                  className={`group relative flex flex-col items-center p-4 rounded-2xl border transition-all ${
                    isOnDashboard 
                    ? 'bg-muted/50 border-border opacity-50 cursor-not-allowed' 
                    : 'bg-card border-border hover:border-primary/40 hover:shadow-md cursor-pointer'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-transform group-hover:scale-110 ${
                    isOnDashboard ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary'
                  }`}>
                    <LayoutDashboard className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-tight text-center leading-tight">{w.label}</span>
                  {isOnDashboard && (
                    <div className="absolute top-1.5 right-1.5">
                      <Check className="w-3 h-3 text-primary" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Widget Grid ── */}
      {layoutLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="bg-muted rounded-3xl h-64 border border-border/10" />
          ))}
        </div>
      ) : dashboardWidgets.length === 0 && !isEditing ? (
        <div className="text-center py-40 bg-muted/20 rounded-[40px] border-4 border-dashed border-border/10">
          <div className="w-20 h-20 bg-muted/50 rounded-3xl mx-auto mb-6 flex items-center justify-center">
            <LayoutDashboard className="w-10 h-10 text-muted-foreground/30" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">Twój Dashboard jest pusty</h2>
          <p className="text-muted-foreground max-w-sm mx-auto mb-8 font-medium">
            Przejdź w tryb edycji, aby wybrać funkcjonalne widgety, które pomogą Ci w codziennej pracy.
          </p>
          <Button onClick={() => setIsEditing(true)} variant="primary" size="lg" className="rounded-2xl px-8 shadow-xl shadow-primary/20">
            Zacznij personalizację
          </Button>
        </div>
      ) : (
        <div className={isEditing ? 'bg-muted/5 rounded-[40px] border-2 border-dashed border-primary/10 -m-4 p-4 transition-all' : ''}>
          <WidgetGrid 
            widgets={dashboardWidgets}
            isEditing={isEditing}
            onLayoutChange={handleLayoutChange}
            onRemove={handleRemoveWidget}
            branchId={branchId}
          />
        </div>
      )}
    </div>
  );
}
