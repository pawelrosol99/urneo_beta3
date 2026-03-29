'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { createShopAction } from '@/modules/shops/shops.actions';

export default function ShopSetupPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ nip: '', name: '', street: '', city: '', email: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function set(key: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await createShopAction(form);
      await refresh();
      router.push(`/shop/${data.id}`);
    } catch (err: any  ) {
      setError(err.message || 'Błąd połączenia z serwerem');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-950 flex items-center justify-center">
          <Store className="w-5 h-5 text-green-600 dark:text-green-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Nowy sklep</h1>
          <p className="text-muted-foreground text-sm">Uzupełnij dane swojego sklepu</p>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm p-8">
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">{error}</div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input label="NIP" placeholder="0000000000" value={form.nip} onChange={set('nip')} required />
          <Input label="Nazwa sklepu" placeholder="Mój Sklep" value={form.name} onChange={set('name')} required />
          <Input label="Ulica" placeholder="ul. Przykładowa 1" value={form.street} onChange={set('street')} required />
          <Input label="Miasto" placeholder="Warszawa" value={form.city} onChange={set('city')} required />
          <Input label="E-mail sklepu" type="email" placeholder="kontakt@sklep.pl" value={form.email} onChange={set('email')} required />
          <Input label="Nr telefonu sklepu" type="tel" placeholder="+48 22 123 456" value={form.phone} onChange={set('phone')} required />
          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={loading} size="lg" fullWidth>Utwórz sklep</Button>
            <Button type="button" variant="ghost" size="lg" onClick={() => router.back()}>Anuluj</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
