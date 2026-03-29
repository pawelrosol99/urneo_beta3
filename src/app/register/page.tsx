'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirm_password) {
      setError('Hasła nie są identyczne');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          password: form.password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Błąd rejestracji');
        return;
      }

      await signIn('credentials', {
        email: form.email,
        password: form.password,
        redirect: false,
      });
      await refresh();
      router.push('/dashboard');
    } catch {
      setError('Błąd połączenia z serwerem');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary mb-4">
            <span className="text-primary-foreground text-xl font-bold">U</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Utwórz konto</h1>
          <p className="text-muted-foreground mt-1 text-sm">Dołącz do platformy URNEO już dziś</p>
        </div>

        <div className="bg-card rounded-2xl shadow-sm p-8">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Imię"
                placeholder="Jan"
                value={form.first_name}
                onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))}
                required
              />
              <Input
                label="Nazwisko"
                placeholder="Kowalski"
                value={form.last_name}
                onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))}
                required
              />
            </div>
            <Input
              label="Adres e-mail"
              type="email"
              placeholder="jan@example.com"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
              autoComplete="email"
            />
            <Input
              label="Hasło"
              type="password"
              placeholder="min. 6 znaków"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              required
              autoComplete="new-password"
              helperText="Minimum 6 znaków"
            />
            <Input
              label="Potwierdź hasło"
              type="password"
              placeholder="••••••••"
              value={form.confirm_password}
              onChange={(e) => setForm((f) => ({ ...f, confirm_password: e.target.value }))}
              required
              autoComplete="new-password"
            />

            <Button type="submit" fullWidth loading={loading} size="lg" className="mt-2">
              Zarejestruj się
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Masz już konto?{' '}
            <Link href="/login" className="text-primary hover:underline font-medium">
              Zaloguj się
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
