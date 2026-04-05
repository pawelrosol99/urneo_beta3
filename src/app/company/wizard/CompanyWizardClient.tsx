'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Building2, Users, ShoppingCart, Box, DollarSign, Truck, 
  Handshake, Clock, ListChecks, Flame, CheckCircle2, ArrowRight, Loader2, Sparkles, MapPin
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { completeSetupWizardAction } from '@/modules/companies/companies.actions';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

// Steps Imports
import Step1CompanyAndBranch from './steps/Step1CompanyAndBranch';
import Step2Employees from './steps/Step2Employees';
import Step3Categories from './steps/Step3Categories';
import Step4Products from './steps/Step4Products';
import Step5Supplements from './steps/Step5Supplements';
import Step6Vehicles from './steps/Step6Vehicles';
import Step7Partners from './steps/Step7Partners';
import Step8ShiftSchemes from './steps/Step8ShiftSchemes';
import Step9Checklists from './steps/Step9Checklists';
import Step10Crematorium from './steps/Step10Crematorium';

export default function CompanyWizardClient({ company, initialBranch }: { company: any, initialBranch: any }) {
  const router = useRouter();
  const { refresh } = useAuth();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  // Krok KREMATORIUM (10) jest widoczny tylko jeżeli to krematorium 
  const isCrematorium = company.subscription === 'KREMATORIUM' || company.subscription === 'FIRMA_KREMATORIUM';
  const totalSteps = isCrematorium ? 10 : 9;

  const handleNext = () => {
    if (step < totalSteps) setStep((s) => s + 1);
  };
  const handlePrev = () => {
    if (step > 1) setStep((s) => s - 1);
  };

  const handleFinish = async () => {
    setLoading(true);
    try {
      await completeSetupWizardAction(company.id); // bez modyfikacji brancha bo tym zajął się Step1, tutaj tylko flaga completion
      await refresh();
      toast.success('Konfiguracja zakończona pomyślnie!');
      router.refresh();
      router.push('/company/panel');
    } catch (err) {
      toast.error('Nie udało się zakończyć konfiguracji.');
      setLoading(false);
    }
  };

  const currentInfo = () => {
    switch (step) {
      case 1:
        return {
          title: 'Dane Główne',
          desc: 'Aby aplikacja działała poprawnie, musimy posiadać dokładne dane rozliczeniowe Twojej firmy i kluczowe dane kontaktowe głównego oddziału z którego startujesz.',
          icon: <MapPin className="w-10 h-10 text-primary" />,
        };
      case 2:
        return {
          title: 'Twój Zespół',
          desc: 'System opiera się na wspólnym dostępie. Dodaj i przypisz swoich pracowników, by w przyszłości układać dla nich grafiki zmianowe i przyznawać zadania.',
          icon: <Users className="w-10 h-10 text-blue-500" />,
        };
      case 3:
        return {
          title: 'Kategorie Magazynowe',
          desc: 'Skonfiguruj strukturę swojego wirtualnego magazynu. Możesz opierać się na systemowych drzewach, lub dodawać własne nietypowe kategorie dla swoich niszowych wyrobów.',
          icon: <ShoppingCart className="w-10 h-10 text-purple-500" />,
        };
      case 4:
        return {
          title: 'Dodawanie Asortymentu',
          desc: 'Mając gotowe grupy i kategorie, wprowadź najbardziej popularne trumny, urny, tabliczki i akcesoria by móc automatycznie kosztorysować zlecenia z poziomu zakładki Pogrzeby.',
          icon: <Box className="w-10 h-10 text-emerald-500" />,
        };
      case 5:
        return {
          title: 'Dodatki Płacowe',
          desc: 'Rozbudowany kreator pozwoli Ci zautomatyzować wyliczanie płac dla kierowców czy pracowników technicznych pobierających np. prowizję za transport zwłok.',
          icon: <DollarSign className="w-10 h-10 text-yellow-500" />,
        };
      case 6:
        return {
          title: 'Zarządzanie Pojazdami',
          desc: 'Dodaj swoje karawany, busy lub inne służbowe środki transportu, by rezerwować je w kalendarzu przy usługach dla zachowania pełnej bezkolizyjności grafików.',
          icon: <Truck className="w-10 h-10 text-slate-500" />,
        };
      case 7:
        return {
          title: 'Partnerzy',
          desc: 'Skonfiguruj bazę osób duchownych, kwiaciarni lub zarządców cmentarzy wokół jakiego rejonu operujesz, dla błyskawicznego wstawiania do akt pogrzebu.',
          icon: <Handshake className="w-10 h-10 text-orange-500" />,
        };
      case 8:
        return {
          title: 'Harmonogram Pracy',
          desc: 'Skonfiguruj powtarzalne wzorce zmian dla dyżurów nocnych czy weekendowych, eliminując potrzebę przepisywania całych harmonogramów co tydzień.',
          icon: <Clock className="w-10 h-10 text-teal-500" />,
        };
      case 9:
        return {
          title: 'Procedury Zlecenia',
          desc: 'Zorganizuj domyślne listy kroków kontrolnych. Dobrze skrojona procedura to gwarancja braku opóźnień podczas przygotowań do pogrzebu.',
          icon: <ListChecks className="w-10 h-10 text-indigo-500" />,
        };
      case 10:
        return {
          title: 'Ustawienia Pieców',
          desc: 'Konfiguracja specjalistyczna. Określ parametry czasu spalania oraz wpisz dostępne sztuki pieców dla kalkulatora przepustowości hali spopielań.',
          icon: <Flame className="w-10 h-10 text-rose-500" />,
        };
      default:
        return { title: '', desc: '', icon: null };
    }
  };

  const info = currentInfo();

  return (
    <div className="w-full max-w-[1600px] mx-auto bg-card rounded-[2.5rem] border border-border/50 shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[700px] mb-8 mt-4 md:mt-8">
      {/* Kolumna Lewa - Formularze (Kroki) */}
      <div className="w-full md:w-3/4 flex flex-col p-8 sm:p-12 lg:p-16 relative bg-background">
        <div className="w-full max-w-4xl mx-auto flex flex-col flex-1">
          {/* Progress Indicator */}
          <div className="flex items-center gap-1 mb-10 w-full">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className={`h-2 flex-1 rounded-full transition-colors duration-500 ${
                  i < step ? 'bg-primary' : i === step - 1 ? 'bg-primary/50' : 'bg-muted'
                }`}
              />
            ))}
          </div>

          <div className="min-h-[450px]">
            {step === 1 && <Step1CompanyAndBranch company={company} initialBranch={initialBranch} onNext={handleNext} onFinish={handleFinish} isLast={false} loading={loading} />}
            {step === 2 && <Step2Employees company={company} initialBranch={initialBranch} onNext={handleNext} onPrev={handlePrev} onFinish={handleFinish} isLast={false} />}
            {step === 3 && <Step3Categories company={company} initialBranch={initialBranch} onNext={handleNext} onPrev={handlePrev} onFinish={handleFinish} isLast={false} />}
            {step === 4 && <Step4Products company={company} initialBranch={initialBranch} onNext={handleNext} onPrev={handlePrev} onFinish={handleFinish} isLast={false} />}
            {step === 5 && <Step5Supplements company={company} initialBranch={initialBranch} onNext={handleNext} onPrev={handlePrev} onFinish={handleFinish} isLast={false} />}
            {step === 6 && <Step6Vehicles company={company} initialBranch={initialBranch} onNext={handleNext} onPrev={handlePrev} onFinish={handleFinish} isLast={false} />}
            {step === 7 && <Step7Partners company={company} initialBranch={initialBranch} onNext={handleNext} onPrev={handlePrev} onFinish={handleFinish} isLast={false} />}
            {step === 8 && <Step8ShiftSchemes company={company} initialBranch={initialBranch} onNext={handleNext} onPrev={handlePrev} onFinish={handleFinish} isLast={false} />}
            {step === 9 && <Step9Checklists company={company} initialBranch={initialBranch} onNext={handleNext} onPrev={handlePrev} onFinish={handleFinish} isLast={totalSteps === 9} />}
            {step === 10 && <Step10Crematorium company={company} initialBranch={initialBranch} onNext={handleNext} onPrev={handlePrev} onFinish={handleFinish} isLast={totalSteps === 10} />}
          </div>
        </div>
      </div>

      {/* Kolumna Prawa - Opis Płatny/Edukacyjny */}
      <div className="hidden md:flex w-full md:w-1/4 flex-col bg-muted/20 justify-center items-center p-8 lg:p-12 border-l border-border/40 relative overflow-hidden">
        {/* Dekoracyjne efekty oświetlenia UI */}
        <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4 pointer-events-none"></div>

        <div className="w-full max-w-[320px] relative z-10 animate-in slide-in-from-right-8 duration-700 flex flex-col h-full justify-center">
          <div className="w-16 h-16 bg-background border border-border shadow-md rounded-2xl flex items-center justify-center mb-6">
             {info.icon}
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold text-foreground mb-3 leading-tight">{info.title}</h2>
          <p className="text-sm lg:text-base text-muted-foreground leading-relaxed">
            {info.desc}
          </p>

          <div className="mt-auto p-4 bg-background border border-border rounded-xl shadow-sm">
            <h4 className="font-medium text-sm text-foreground mb-1.5 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-primary" /> <span className="truncate">{company.name || 'Konfiguracja'}</span>
            </h4>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>Trwa wdrożenie wstępne</p>
              <p>Etap {step} z {totalSteps}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
