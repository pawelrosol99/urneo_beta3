'use client';

import { useState, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Building2, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { createCompanyAction } from '@/modules/companies/companies.actions';

function CompanySetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState({ nip: '', name: '', street: '', city: '', email: '', phone: '', referralCode: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const subscription = useMemo(() => {
    const s = searchParams.get('subscription');
    if (s === 'KREMATORIUM') return 'KREMATORIUM' as any;
    if (s === 'FIRMA_KREMATORIUM') return 'FIRMA_KREMATORIUM' as any;
    if (s === 'SKLEP') {
      if (typeof window !== 'undefined') window.location.href = '/shop/setup';
      return 'SKLEP' as any;
    }
    return 'FIRMA' as any;
  }, [searchParams]);

  function set(key: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await createCompanyAction({ ...form, subscription });
      // CompanyPanelPage czyta role z DB — zwykly hard redirect wystarczy
      window.location.href = '/company/panel';
    } catch (err) {
      const error = err as Error;
      setError(error.message || 'Błąd połączenia z serwerem');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
          <Building2 className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Nowa firma</h1>
          <p className="text-muted-foreground text-sm">Uzupełnij dane swojej firmy</p>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm p-8">
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">{error}</div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input label="NIP" placeholder="0000000000" value={form.nip} onChange={set('nip')} required />
          <Input label="Nazwa firmy" placeholder="Moja Firma Sp. z o.o." value={form.name} onChange={set('name')} required />
          <Input label="Ulica" placeholder="ul. Przykładowa 1" value={form.street} onChange={set('street')} required />
          <Input label="Miasto" placeholder="Warszawa" value={form.city} onChange={set('city')} required />
          <Input label="E-mail firmowy" type="email" placeholder="kontakt@firma.pl" value={form.email} onChange={set('email')} required />
          <Input label="Nr telefonu firmowego" type="tel" placeholder="+48 22 123 456" value={form.phone} onChange={set('phone')} required />
          <div className="relative pt-2">
            <div className="absolute inset-x-0 top-0 h-px bg-border my-2" />
            <Input label="Kod polecający (Opcjonalnie)" placeholder="np. A1B2C3D4" value={form.referralCode} onChange={set('referralCode')} />
            <p className="text-xs text-muted-foreground mt-1">Gdy wpiszesz kod firmy polecającej, obydwie strony zyskają dodatkowy miesiąc darmowej subskrypcji.</p>
          </div>
          <div className="flex gap-3 pt-4">
            <Button type="submit" loading={loading} size="lg" fullWidth>Utwórz firmę</Button>
            <Button type="button" variant="ghost" size="lg" onClick={() => router.back()}>Anuluj</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CompanySetupPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <Suspense fallback={
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground animate-pulse">Ładowanie formularza...</p>
        </div>
      }>
        <CompanySetupContent />
      </Suspense>
    </div>
  );
}
