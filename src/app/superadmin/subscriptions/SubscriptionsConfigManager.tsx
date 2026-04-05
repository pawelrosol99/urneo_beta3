'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { getAllSubscriptionPlansAction, upsertSubscriptionPlanAction, deleteSubscriptionPlanAction } from '@/modules/subscriptions/subscriptions.actions';
import type { SubscriptionPlan, PlanType } from '@/modules/subscriptions/subscriptions.types';
import { Badge } from '@/components/ui/Badge';
import { Loader2, Plus, Pencil, Trash2, X, Check, Building2, Store, Flame } from 'lucide-react';
import { toast } from 'sonner';

const PLAN_TYPE_OPTIONS: { value: PlanType; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'FIRMA', label: 'Firma', icon: <Building2 className="w-4 h-4" />, description: 'Panel zarządzania firmą z oddziałami' },
  { value: 'SKLEP', label: 'Sklep', icon: <Store className="w-4 h-4" />, description: 'Panel zarządzania sklepem i magazynem' },
  { value: 'KREMATORIUM', label: 'Krematorium', icon: <Flame className="w-4 h-4" />, description: 'Moduł zarządzania krematorium' },
];

const EMPTY_PLAN: Partial<SubscriptionPlan> = {
  code: '',
  name: '',
  plan_type: 'FIRMA',
  price_per_year: 0,
  demo_days: 14,
  max_branches: 3,
  includes_crematorium: false,
  is_active: true,
};

export default function SubscriptionsConfigManager() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPlan, setNewPlan] = useState<Partial<SubscriptionPlan>>(EMPTY_PLAN);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadPlans = async () => {
    try {
      setLoading(true);
      const data = await getAllSubscriptionPlansAction();
      setPlans(data);
    } catch (err: any) {
      toast.error(`Błąd: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPlans(); }, []);

  const handleAdd = async () => {
    if (!newPlan.name || !newPlan.code) {
      toast.error('Wypełnij nazwę i kod planu');
      return;
    }
    setSaving(true);
    try {
      await upsertSubscriptionPlanAction(newPlan);
      toast.success(`Dodano plan "${newPlan.name}"`);
      setNewPlan(EMPTY_PLAN);
      setShowAddForm(false);
      loadPlans();
    } catch (err: any) {
      toast.error(`Błąd: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (plan: SubscriptionPlan) => {
    setSaving(true);
    try {
      await upsertSubscriptionPlanAction(plan);
      toast.success('Zapisano zmiany');
      setEditingId(null);
      loadPlans();
    } catch (err: any) {
      toast.error(`Błąd: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Usunąć plan "${name}"? Tej operacji nie można cofnąć.`)) return;
    try {
      await deleteSubscriptionPlanAction(id);
      toast.success('Plan usunięty');
      loadPlans();
    } catch (err: any) {
      toast.error(`Błąd: ${err.message}`);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-muted-foreground w-8 h-8" /></div>;
  }

  const grouped = PLAN_TYPE_OPTIONS.map(pt => ({
    ...pt,
    plans: plans.filter(p => p.plan_type === pt.value),
  }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Pakiety Abonamentowe</h2>
          <p className="text-muted-foreground text-sm mt-1">Konfiguruj plany widoczne w Urneo Store.</p>
        </div>
        <Button onClick={() => { setShowAddForm(true); setNewPlan(EMPTY_PLAN); }}>
          <Plus className="w-4 h-4 mr-2" /> Dodaj plan
        </Button>
      </div>

      {/* Inline Add Form */}
      {showAddForm && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader title="Nowy plan abonamentowy" subtitle="Wypełnij dane i zapisz" />
          <div className="p-5 space-y-5">
            {/* Typ planu */}
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Typ subskrypcji</p>
              <div className="grid grid-cols-3 gap-3">
                {PLAN_TYPE_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setNewPlan(f => ({
                      ...f,
                      plan_type: opt.value,
                      includes_crematorium: opt.value === 'KREMATORIUM',
                    }))}
                    className={[
                      'flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all',
                      newPlan.plan_type === opt.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-card text-muted-foreground hover:border-primary/50',
                    ].join(' ')}
                  >
                    {opt.icon}
                    <div>
                      <p className="font-semibold text-sm">{opt.label}</p>
                      <p className="text-[10px] leading-tight opacity-70">{opt.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Pola formularza */}
            <div className="grid grid-cols-2 gap-4">
              <Input label="Kod systemu (np. FIRMA_PRO)" value={newPlan.code || ''} onChange={e => setNewPlan(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="FIRMA_PRO" />
              <Input label="Nazwa komercyjna" value={newPlan.name || ''} onChange={e => setNewPlan(f => ({ ...f, name: e.target.value }))} placeholder="Firma Pro" />
              <Input label="Cena roczna (PLN)" type="number" value={String(newPlan.price_per_year ?? 0)} onChange={e => setNewPlan(f => ({ ...f, price_per_year: parseFloat(e.target.value) || 0 }))} />
              <Input label="Okres Demo (dni)" type="number" value={String(newPlan.demo_days ?? 14)} onChange={e => setNewPlan(f => ({ ...f, demo_days: parseInt(e.target.value) || 0 }))} />
              <Input label="Limit oddziałów" type="number" value={String(newPlan.max_branches ?? 1)} onChange={e => setNewPlan(f => ({ ...f, max_branches: parseInt(e.target.value) || 1 }))} />
              <div className="flex flex-col justify-center gap-2 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={newPlan.is_active ?? true} onChange={e => setNewPlan(f => ({ ...f, is_active: e.target.checked }))} className="w-4 h-4 accent-primary rounded" />
                  <span className="text-sm font-medium">Widoczny w Store</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={newPlan.includes_crematorium ?? false} onChange={e => setNewPlan(f => ({ ...f, includes_crematorium: e.target.checked }))} className="w-4 h-4 accent-primary rounded" />
                  <span className="text-sm font-medium">Zawiera moduł Krematorium</span>
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-2 border-t border-border">
              <Button onClick={handleAdd} loading={saving}><Check className="w-4 h-4 mr-1.5" /> Zapisz plan</Button>
              <Button variant="ghost" onClick={() => setShowAddForm(false)}><X className="w-4 h-4 mr-1.5" /> Anuluj</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Plans grouped by type */}
      {grouped.map(group => (
        group.plans.length > 0 && (
          <div key={group.value}>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center gap-2 text-foreground font-bold">
                {group.icon}
                {group.label}
              </div>
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">{group.plans.length} {group.plans.length === 1 ? 'plan' : 'plany/planów'}</span>
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {group.plans.map(p => (
                <PlanEditorCard
                  key={p.id}
                  plan={p}
                  isEditing={editingId === p.id}
                  onEdit={() => setEditingId(p.id)}
                  onCancelEdit={() => setEditingId(null)}
                  onSave={handleSave}
                  onDelete={() => handleDelete(p.id, p.name)}
                  saving={saving}
                />
              ))}
            </div>
          </div>
        )
      ))}

      {plans.length === 0 && !showAddForm && (
        <div className="border border-dashed border-border py-16 text-center text-muted-foreground bg-card rounded-2xl">
          <Plus className="w-8 h-8 mx-auto mb-3 opacity-30" />
          <p>Brak planów. Kliknij „Dodaj plan" aby utworzyć pierwszy.</p>
        </div>
      )}
    </div>
  );
}

function PlanEditorCard({
  plan, isEditing, onEdit, onCancelEdit, onSave, onDelete, saving,
}: {
  plan: SubscriptionPlan;
  isEditing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSave: (plan: SubscriptionPlan) => void;
  onDelete: () => void;
  saving: boolean;
}) {
  const [form, setForm] = useState(plan);

  useEffect(() => { setForm(plan); }, [plan]);

  const unchanged = JSON.stringify(form) === JSON.stringify(plan);

  return (
    <Card className={isEditing ? 'border-primary/50 shadow-md' : ''}>
      <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-foreground">{plan.name}</span>
          <Badge variant="secondary" className="text-[10px]">{plan.code}</Badge>
          {!plan.is_active && <Badge variant="orange" className="text-[10px]">Ukryty</Badge>}
        </div>
        <div className="flex gap-1.5">
          {!isEditing && (
            <>
              <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {isEditing ? (
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Nazwa" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            <Input label="Kod" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} />
            <Input label="Cena/rok (PLN)" type="number" value={String(form.price_per_year)} onChange={e => setForm(f => ({ ...f, price_per_year: parseFloat(e.target.value) || 0 }))} />
            <Input label="Demo (dni)" type="number" value={String(form.demo_days)} onChange={e => setForm(f => ({ ...f, demo_days: parseInt(e.target.value) || 0 }))} />
            <Input label="Max oddziałów" type="number" value={String(form.max_branches)} onChange={e => setForm(f => ({ ...f, max_branches: parseInt(e.target.value) || 1 }))} />
            <div className="flex flex-col justify-center gap-2">
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} className="w-4 h-4 accent-primary" />
                Widoczny w Store
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <input type="checkbox" checked={form.includes_crematorium} onChange={e => setForm(f => ({ ...f, includes_crematorium: e.target.checked }))} className="w-4 h-4 accent-primary" />
                Zawiera Krematorium
              </label>
            </div>
          </div>
          {/* Typ */}
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Typ</p>
            <div className="flex gap-2">
              {PLAN_TYPE_OPTIONS.map(opt => (
                <button key={opt.value} type="button" onClick={() => setForm(f => ({ ...f, plan_type: opt.value }))}
                  className={['flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium transition-all', form.plan_type === opt.value ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/50'].join(' ')}>
                  {opt.icon}{opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button size="sm" onClick={() => onSave(form)} loading={saving} disabled={unchanged}>Zapisz</Button>
            <Button size="sm" variant="ghost" onClick={onCancelEdit}><X className="w-3.5 h-3.5" /></Button>
          </div>
        </div>
      ) : (
        <div className="px-4 py-3 grid grid-cols-3 gap-3">
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Cena/rok</p>
            <p className="font-bold text-foreground">{Number(plan.price_per_year).toFixed(0)} zł</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Demo</p>
            <p className="font-bold text-foreground">{plan.demo_days} dni</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Oddziały</p>
            <p className="font-bold text-foreground">{plan.max_branches >= 999 ? '∞' : plan.max_branches}</p>
          </div>
        </div>
      )}
    </Card>
  );
}
