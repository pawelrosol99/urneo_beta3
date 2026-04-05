'use client';

import { useRouter } from 'next/navigation';
import { Check, Clock, GitBranch } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { SubscriptionPlan, PlanType } from '@/modules/subscriptions/subscriptions.types';

interface StoreMeta {
  icon: React.ReactNode;
  color: string;
  textColor: string;
  badgeBg: string;
  features: string[];
}

interface Props {
  plan: SubscriptionPlan;
  meta: StoreMeta;
}

const SETUP_URLS: Record<PlanType, string> = {
  FIRMA: '/company/setup',
  SKLEP: '/shop/setup',
  KREMATORIUM: '/company/setup',
  FIRMA_KREMATORIUM: '/company/setup',
};

export default function StoreClientPicker({ plan, meta }: Props) {
  const router = useRouter();

  const handleSelect = () => {
    const base = SETUP_URLS[plan.plan_type];
    router.push(`${base}?plan=${plan.id}&subscription=${plan.plan_type}`);
  };

  return (
    <div className="bg-card rounded-2xl shadow-sm overflow-hidden border-2 border-transparent hover:border-primary/50 transition-all duration-200 flex flex-col group">
      {/* Header */}
      <div className={`${meta.color} p-6`}>
        <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center mb-4">
          {meta.icon}
        </div>
        <h3 className="text-xl font-bold text-white">{plan.name}</h3>
        <p className={`text-sm mt-1 text-white/70`}>{plan.code}</p>

        <div className="mt-4 flex items-baseline gap-1">
          <span className="text-3xl font-extrabold text-white">
            {Number(plan.price_per_year).toFixed(0)}
          </span>
          <span className="text-white/70 text-sm">zł / rok</span>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 flex flex-col flex-1">
        {/* Quick stats */}
        <div className="flex gap-4 mb-5 pb-4 border-b border-border">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            <span>{plan.plan_type === 'SKLEP' ? 'Bezterminowo' : `${plan.demo_days} dni demo`}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <GitBranch className="w-3.5 h-3.5" />
            <span>{plan.max_branches >= 999 ? 'Nieogr. oddziałów' : `Do ${plan.max_branches} oddz.`}</span>
          </div>
        </div>

        {/* Features */}
        <ul className="flex flex-col gap-2.5 mb-6 flex-1">
          {meta.features.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-sm text-foreground">
              <div className="w-4 h-4 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-2.5 h-2.5 text-primary" />
              </div>
              {f}
            </li>
          ))}
          {plan.includes_crematorium && (
            <li className="flex items-start gap-2.5 text-sm text-orange-600 dark:text-orange-400 font-medium">
              <div className="w-4 h-4 rounded-full bg-orange-100 dark:bg-orange-950 flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-2.5 h-2.5" />
              </div>
              Moduł krematorium w cenie
            </li>
          )}
        </ul>

        <Button 
          fullWidth 
          onClick={handleSelect} 
          size="lg"
          variant={Number(plan.price_per_year) === 0 ? 'outline' : 'primary'}
          className={Number(plan.price_per_year) === 0 ? 'border-primary text-primary hover:bg-primary/10 hover:border-primary font-bold' : ''}
        >
          {Number(plan.price_per_year) === 0 ? `Rozpocznij ${plan.demo_days}-dniowy darmowy okres Demo` : `Wybierz ${plan.name}`}
        </Button>
      </div>
    </div>
  );
}
