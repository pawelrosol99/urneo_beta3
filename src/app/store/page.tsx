'use client';

import { useRouter } from 'next/navigation';
import { Building2, Store, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function StorePage() {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary mb-4">
          <span className="text-primary-foreground text-xl font-bold">U</span>
        </div>
        <h1 className="text-3xl font-bold text-foreground">URNEO Store</h1>
        <p className="text-muted-foreground mt-2 max-w-md">
          Wybierz subskrypcję dopasowaną do Twoich potrzeb i zacznij korzystać z pełni możliwości platformy.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
        {/* FIRMA */}
        <div className="bg-card rounded-2xl shadow-sm overflow-hidden border-2 border-transparent hover:border-primary transition-all duration-200 flex flex-col">
          <div className="bg-surface-inverse p-6 text-background">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mb-4">
              <Building2 className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-background">Firma</h2>
            <p className="text-background/60 text-sm mt-1">
              Kompleksowe zarządzanie firmą z oddziałami i pracownikami
            </p>
          </div>

          <div className="p-6 flex flex-col flex-1">
            <ul className="flex flex-col gap-3 mb-6 flex-1">
              {[
                'Panel zarządzania firmą',
                'Nieograniczona liczba oddziałów',
                'Przypisywanie pracowników',
                'Moduł magazynu dla każdego oddziału',
                'System zamówień i logistyki',
                'Role: Admin / Pracownik',
              ].map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-foreground">
                  <div className="w-4 h-4 rounded-full bg-primary/15 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-2.5 h-2.5 text-primary" />
                  </div>
                  {f}
                </li>
              ))}
            </ul>

            <Button fullWidth onClick={() => router.push('/company/setup?subscription=FIRMA')} size="lg">
              Wybierz Firma
            </Button>
          </div>
        </div>

        {/* SKLEP */}
        <div className="bg-card rounded-2xl shadow-sm overflow-hidden border-2 border-transparent hover:border-primary transition-all duration-200 flex flex-col">
          <div className="bg-green-800 p-6 text-white">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mb-4">
              <Store className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-bold">Sklep</h2>
            <p className="text-green-200 text-sm mt-1">
              Zarządzanie sklepem i jego magazynem produktów
            </p>
          </div>

          <div className="p-6 flex flex-col flex-1">
            <ul className="flex flex-col gap-3 mb-6 flex-1">
              {[
                'Własny panel sklepu',
                'Magazyn produktów',
                'Obsługa zamówień od firm',
                'Zmiany statusów zamówień',
                'Przypisywanie pracowników sklepu',
                'Role: Admin / Pracownik',
              ].map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-foreground">
                  <div className="w-4 h-4 rounded-full bg-green-50 dark:bg-green-950 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-2.5 h-2.5 text-green-600 dark:text-green-400" />
                  </div>
                  {f}
                </li>
              ))}
            </ul>

            <Button fullWidth variant="secondary" onClick={() => router.push('/shop/setup')} size="lg">
              Wybierz Sklep
            </Button>
          </div>
        </div>

        {/* KREMATORIUM */}
        <div className="bg-card rounded-2xl shadow-sm overflow-hidden border-2 border-transparent hover:border-primary transition-all duration-200 flex flex-col">
          <div className="bg-orange-800 p-6 text-white">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mb-4">
              <div className="w-6 h-6 border-2 border-dashed border-white rounded-md flex items-center justify-center font-bold text-[10px]">K</div>
            </div>
            <h2 className="text-xl font-bold">Krematorium</h2>
            <p className="text-orange-200 text-sm mt-1">
              Zarządzanie krematorium i terminarzem pieców
            </p>
          </div>

          <div className="p-6 flex flex-col flex-1">
            <ul className="flex flex-col gap-3 mb-6 flex-1">
              {[
                'Terminarz kremacji (Piece)',
                'Minimalistyczne formularze',
                'Zarządzanie usługami',
                'Opcje spopielenia',
                'Rejestr kremacji',
                'Role: Admin / Operator',
              ].map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-foreground">
                  <div className="w-4 h-4 rounded-full bg-orange-50 dark:bg-orange-950 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-2.5 h-2.5 text-orange-600 dark:text-orange-400" />
                  </div>
                  {f}
                </li>
              ))}
            </ul>

            <Button fullWidth variant="outline" onClick={() => router.push('/company/setup?subscription=KREMATORIUM')} size="lg">
              Wybierz Krematorium
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
