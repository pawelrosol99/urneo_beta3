'use client';

import { WizardStepProps } from '../types';
import { Button } from '@/components/ui/Button';
import { CrematoriumSettingsSubView } from '@/components/cremations/CrematoriumSettingsSubView';

export default function Step10Crematorium({ initialBranch, onNext, onPrev, onFinish, isLast }: WizardStepProps) {
  if (!initialBranch) {
    return <div>Brak przypisanego oddziału.</div>;
  }

  const branchType = (initialBranch as any).branch_type ?? (initialBranch.is_crematorium ? 'KREMATORIUM' : 'FIRMA');
  const hasCrematoriumSettings = branchType === 'KREMATORIUM' || branchType === 'FIRMA_KREMATORIUM';

  if (!hasCrematoriumSettings) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500 flex flex-col h-full items-center justify-center">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Krematorium niedostępne</h2>
        <p className="text-muted-foreground mt-2 text-center max-w-md">Twój oddział nie posiada aktywnego modułu krematorium.</p>
        <div className="pt-6 flex gap-3 mt-8">
          {onPrev && <Button variant="outline" onClick={onPrev} size="lg">Wstecz</Button>}
          <Button variant="primary" onClick={onFinish} size="lg">
            Zakończ i przejdź do systemu
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 flex flex-col h-full">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Ustawienia kremacji</h2>
        <p className="text-muted-foreground mt-2">Dostosuj podstawowe opcje kremacyjne dla tego oddziału (czas trwania kremacji, bufory, piece).</p>
      </div>

      <div className="flex-1 w-full bg-card rounded-2xl border border-border shadow-sm overflow-hidden p-0 relative min-h-[500px] overflow-y-auto custom-scrollbar">
         <CrematoriumSettingsSubView 
           branchId={initialBranch.id} 
         />
      </div>

      <div className="pt-6 flex gap-3 border-t border-border mt-8 shrink-0">
        {onPrev && <Button variant="outline" onClick={onPrev} size="lg">Wstecz</Button>}
        <Button variant="secondary" onClick={onFinish} size="lg" className="px-8">
          Pomiń
        </Button>
        <Button variant="primary" onClick={onFinish} className="flex-1" size="lg">
          Zakończ i przejdź do systemu
        </Button>
      </div>
    </div>
  );
}
