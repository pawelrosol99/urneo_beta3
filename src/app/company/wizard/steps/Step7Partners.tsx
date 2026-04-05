'use client';

import { WizardStepProps } from '../types';
import { Button } from '@/components/ui/Button';
import { PartnerCompaniesSettings } from '@/components/settings/PartnerCompaniesSettings';

export default function Step7Partners({ company, initialBranch, onNext, onPrev, onFinish, isLast }: WizardStepProps) {
  if (!initialBranch) {
    return <div>Brak przypisanego oddziału.</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 flex flex-col h-full">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Firmy współpracujące</h2>
        <p className="text-muted-foreground mt-2">Skonfiguruj tagi (np. Krematorium, Kwiaciarnia), a następnie połącz swojego oddziału z firmami zewnętrznymi używając nowych lub istniejących partnerów.</p>
      </div>

      <div className="flex-1 w-full bg-card rounded-2xl border border-border shadow-sm overflow-hidden p-0 relative min-h-[500px] overflow-y-auto custom-scrollbar">
         <PartnerCompaniesSettings 
           branchId={initialBranch.id} 
           companyId={company.id}
           isAdmin={true}
         />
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
