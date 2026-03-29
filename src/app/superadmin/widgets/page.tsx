'use client';

import { useEffect, useState } from 'react';
import { getWidgetsAction, toggleWidgetAction, deleteWidgetAction } from '@/modules/widgets/widgets.actions';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';
import { 
  LayoutDashboard, Trash2, Power, PowerOff, 
  Clock, ShoppingCart, StickyNote, Calendar, 
  Flower2, History, FileText, Banknote, Loader2
} from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  Clock, ShoppingCart, StickyNote, Calendar, 
  Flower2, History, FileText, Banknote
};

export default function SuperAdminWidgetsPage() {
  const [widgets, setWidgets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  useEffect(() => {
    loadWidgets();
  }, []);

  async function loadWidgets() {
    try {
      const data = await getWidgetsAction();
      setWidgets(data);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggle(id: string, currentState: boolean) {
    setActionId(id);
    try {
      await toggleWidgetAction(id, !currentState);
      toast.success(currentState ? 'Widget wyłączony' : 'Widget włączony');
      setWidgets(prev => prev.map(w => w.id === id ? { ...w, is_enabled: !currentState } : w));
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setActionId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Czy na pewno chcesz usunąć ten widget?')) return;
    setActionId(id);
    try {
      await deleteWidgetAction(id);
      toast.success('Widget usunięty');
      setWidgets(prev => prev.filter(w => w.id !== id));
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setActionId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
          <LayoutDashboard className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Widgety Dashboardu</h1>
          <p className="text-muted-foreground">Zarządzaj dostępnością widgetów dla wszystkich oddziałów i sklepów.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {widgets.map((widget) => {
          const Icon = ICON_MAP[widget.icon] || LayoutDashboard;
          const isProcessing = actionId === widget.id;

          return (
            <div 
              key={widget.id} 
              className={`bg-card rounded-2xl border ${widget.is_enabled ? 'border-border' : 'border-dashed border-muted-foreground/30 opacity-70'} p-6 transition-all shadow-sm flex flex-col gap-4`}
            >
              <div className="flex items-start justify-between">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${widget.is_enabled ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={isProcessing}
                    onClick={() => handleToggle(widget.id, widget.is_enabled)}
                    title={widget.is_enabled ? 'Wyłącz' : 'Włącz'}
                  >
                    {widget.is_enabled ? <PowerOff className="w-4 h-4 text-orange-500" /> : <Power className="w-4 h-4 text-emerald-500" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={isProcessing}
                    onClick={() => handleDelete(widget.id)}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-lg">{widget.label}</h3>
                <p className="text-xs text-muted-foreground mt-1">Klucz: <code className="bg-muted px-1 rounded">{widget.key}</code></p>
                <div className="flex gap-3 mt-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                  <span>Domyślnie: {widget.default_w}x{widget.default_h}</span>
                  <span className={`px-2 py-0.5 rounded-full ${widget.is_enabled ? 'bg-emerald-500/10 text-emerald-600' : 'bg-orange-500/10 text-orange-600'}`}>
                    {widget.is_enabled ? 'Aktywny' : 'Wyłączony'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {widgets.length === 0 && (
        <div className="text-center py-20 bg-muted/20 rounded-3xl border-2 border-dashed border-border">
          <p className="text-muted-foreground">Brak zdefiniowanych widgetów w bazie danych.</p>
        </div>
      )}
    </div>
  );
}
