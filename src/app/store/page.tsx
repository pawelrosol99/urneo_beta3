import { Building2, Store, Flame, Check, Clock, GitBranch, CreditCard } from 'lucide-react';
import { getAllSubscriptionPlansAction } from '@/modules/subscriptions/subscriptions.actions';
import type { SubscriptionPlan, PlanType } from '@/modules/subscriptions/subscriptions.types';
import StoreClientPicker from './StoreClientPicker';

const TYPE_META: Record<PlanType, {
  icon: React.ReactNode;
  color: string;
  textColor: string;
  badgeBg: string;
  features: string[];
}> = {
  FIRMA: {
    icon: <Building2 className="w-6 h-6 text-white" />,
    color: 'bg-primary',
    textColor: 'text-white',
    badgeBg: 'bg-primary/10 text-primary',
    features: [
      'Panel zarządzania firmą',
      'Oddziały z własnymi magazynami',
      'Przypisywanie pracowników',
      'System zamówień i logistyki',
      'Role: Admin / Pracownik',
    ],
  },
  SKLEP: {
    icon: <Store className="w-6 h-6 text-white" />,
    color: 'bg-green-700',
    textColor: 'text-green-50',
    badgeBg: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
    features: [
      'Własny panel sklepu',
      'Magazyn produktów',
      'Obsługa zamówień od firm',
      'Zmiany statusów zamówień',
      'Przypisywanie pracowników sklepu',
    ],
  },
  KREMATORIUM: {
    icon: <Flame className="w-6 h-6 text-white" />,
    color: 'bg-orange-700',
    textColor: 'text-orange-50',
    badgeBg: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
    features: [
      'Terminarz kremacji (piece)',
      'Rejestr kremacji',
      'Zarządzanie usługami kremacji',
      'Opcje spopielenia',
      'Role: Admin / Operator',
    ],
  },
  FIRMA_KREMATORIUM: {
    icon: <Flame className="w-6 h-6 text-white" />,
    color: 'bg-gradient-to-r from-primary to-orange-600',
    textColor: 'text-white',
    badgeBg: 'bg-primary/10 text-primary',
    features: [
      'Zarządzanie pogrzebami',
      'Pełny moduł kremacji',
      'Piece krematoryjne i terminarz',
      'Wszystkie funkcje FIRMA + KREMATORIUM',
      'Nieograniczona liczba oddziałów',
    ],
  },
};

const TYPE_LABELS: Record<PlanType, string> = {
  FIRMA: 'Firma',
  SKLEP: 'Sklep',
  KREMATORIUM: 'Krematorium',
  FIRMA_KREMATORIUM: 'Firma + Krematorium',
};


export default async function StorePage() {
  let plans: SubscriptionPlan[] = [];
  try {
    const all = await getAllSubscriptionPlansAction();
    plans = all.filter(p => p.is_active);
  } catch {
    plans = [];
  }

  // Grupuj plany po typie
  const grouped = (['FIRMA', 'SKLEP', 'KREMATORIUM', 'FIRMA_KREMATORIUM'] as PlanType[]).map(type => ({
    type,
    plans: plans.filter(p => p.plan_type === type),
    meta: TYPE_META[type],
    label: TYPE_LABELS[type],
  })).filter(g => g.plans.length > 0);

  return (
    <div className="flex flex-col items-center gap-10 py-4">
      {/* Hero */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-4 shadow-lg">
          <span className="text-primary-foreground text-2xl font-bold">U</span>
        </div>
        <h1 className="text-3xl font-bold text-foreground">URNEO Store</h1>
        <p className="text-muted-foreground mt-2 max-w-md text-sm">
          Wybierz subskrypcję dopasowaną do Twoich potrzeb i zacznij korzystać z pełni możliwości platformy.
        </p>
      </div>

      {/* Plany */}
      {grouped.length === 0 ? (
        <div className="text-muted-foreground text-sm py-10">Brak dostępnych planów – skontaktuj się z administratorem.</div>
      ) : (
        grouped.map(group => (
          <div key={group.type} className="w-full max-w-5xl">
            {/* Nagłówek sekcji */}
            <div className="flex items-center gap-3 mb-5">
              <div className={`w-8 h-8 rounded-xl ${group.meta.color} flex items-center justify-center`}>
                {group.meta.icon}
              </div>
              <h2 className="text-lg font-bold text-foreground">{group.label}</h2>
              <div className="h-px flex-1 bg-border" />
            </div>

            <div className={`grid gap-5 ${group.plans.length === 1 ? 'grid-cols-1 max-w-sm' : group.plans.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
              {group.plans.map(plan => (
                <StoreClientPicker key={plan.id} plan={plan} meta={group.meta} />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
