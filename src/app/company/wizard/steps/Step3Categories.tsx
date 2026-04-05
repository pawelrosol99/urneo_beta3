'use client';

import { WizardStepProps } from '../types';
import { Button } from '@/components/ui/Button';
import { CompanyCategoriesSettings } from '@/components/settings/CompanyCategoriesSettings';

export default function Step3Categories({ company, onNext, onPrev, onFinish, isLast }: WizardStepProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-500 flex flex-col h-full">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Kategorie magazynu</h2>
        <p className="text-muted-foreground mt-2">Zarządzaj strukturą kategorii i podkategorii globalnych oraz lokalnych dla magazynu w Twoich oddziałach.</p>
      </div>

      <div className="flex-1 w-full bg-card rounded-2xl border border-border shadow-sm overflow-hidden p-0 relative min-h-[400px]">
         {/* Renderujemy komponent z głównych ustawień 1:1, by zapewnić identyczny panel konfiguracji. */}
         <CompanyCategoriesSettings companyId={company.id} isAdmin={true} />
      </div>

      <div className="pt-6 flex gap-3 border-t border-border mt-8 shrink-0">
        {onPrev && <Button variant="outline" onClick={onPrev} size="lg">Wstecz</Button>}
        <Button variant="secondary" onClick={onNext} size="lg" className="px-8">
          Pomiń
        </Button>
        <Button variant="primary" onClick={isLast ? onFinish : onNext} className="flex-1" size="lg">
          {isLast ? 'Zakończ i przejdź do systemu' : 'Dalej'}
        </Button>
      </div>
    </div>
  );
}
