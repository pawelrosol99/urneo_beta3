'use client';

import { useState } from 'react';
import { WizardStepProps } from '../types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Building2, MapPin, Loader2 } from 'lucide-react';
import { completeSetupWizardAction } from '@/modules/companies/wizard.actions';
import { toast } from 'sonner';

export default function Step1CompanyAndBranch({ company, initialBranch, onNext, isLast, onFinish }: WizardStepProps) {
  const [loading, setLoading] = useState(false);

  // Zablokowane dane firmy (Read-only)
  const companyData = {
    name: company.name || '',
    nip: company.nip || '',
    email: company.email || '',
    phone: company.phone || '',
  };

  // Edytowalne dane oddziału głównego
  const [branchData, setBranchData] = useState({
    name: initialBranch?.name || 'Siedziba Główna',
    city: initialBranch?.city || company.city || '',
    street: initialBranch?.street || company.street || '',
  });

  const handleValidation = async () => {
    try {
      setLoading(true);
      // Jeśli użytkownik wpisze coś, zaktualizujmy to przez istniejące Server Action.
      // Używamy zaktualizowanej formy kompletującej cały wizadr lub tylko 1 oddział.
      await completeSetupWizardAction(company.id, initialBranch?.id, {
        branchName: branchData.name,
        city: branchData.city,
        street: branchData.street,
      });
      // Sukces, idziemy dalej
      onNext();
    } catch (err: any) {
      toast.error(err.message || 'Nie udało się zaktualizować danych oddziału.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Siedziba i Główny Oddział</h2>
        <p className="text-muted-foreground mt-2">Dostosuj podstawowe dane adresowe pierwszego oddziału na bazie utworzonych przed chwilą danych firmy.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Dane Firmy (Zablokowane) */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-lg text-foreground">Dane Firmy</h3>
          </div>
          <Input label="Nazwa Firmy" value={companyData.name} readOnly disabled className="opacity-80 border-dashed" />
          <Input label="NIP Firmy" value={companyData.nip} readOnly disabled className="opacity-80 border-dashed" />
          <Input label="Adres Email" value={companyData.email} readOnly disabled className="opacity-80 border-dashed" />
          <Input label="Numer Telefonu" value={companyData.phone} readOnly disabled className="opacity-80 border-dashed" />
        </div>

        {/* Dane Oddziału (Edytowalne) */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <MapPin className="w-5 h-5 text-blue-500" />
            <h3 className="font-semibold text-lg text-foreground">Dane Twojego Oddziału</h3>
          </div>
          <Input 
            label="Nazwa oddziału (Wewnętrzna)" 
            value={branchData.name} 
            onChange={(e) => setBranchData({ ...branchData, name: e.target.value })} 
            placeholder="np. Siedziba Główna"
          />
          <Input 
            label="Miasto oddziału" 
            value={branchData.city} 
            onChange={(e) => setBranchData({ ...branchData, city: e.target.value })} 
            placeholder="np. Warszawa"
          />
          <Input 
            label="Ulica i nr budynky oddziału" 
            value={branchData.street} 
            onChange={(e) => setBranchData({ ...branchData, street: e.target.value })} 
            placeholder="np. Klonowa 12"
          />
        </div>
      </div>

      <div className="pt-6 flex gap-3 border-t border-border mt-8">
        <Button variant="secondary" onClick={onNext} size="lg" className="px-8">
          Pomiń
        </Button>
        <Button variant="primary" onClick={handleValidation} disabled={loading} className="flex-1" size="lg">
          {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
          {isLast ? 'Zakończ Krok' : 'Zapisz i idź dalej'}
        </Button>
      </div>
    </div>
  );
}
