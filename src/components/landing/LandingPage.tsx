'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { ClipboardList, Store, LayoutDashboard, Package, Building2, ShoppingCart, Tag, Smartphone, Monitor } from 'lucide-react';
import { PhoneMockup, LaptopMockup } from './DeviceMockup';
import { AppPreviewNotices, AppPreviewStore, AppPreviewSettingsFleet, AppPreviewEmployeeCard } from './AppPreview';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground text-sm font-bold">U</span>
            </div>
            <span className="font-bold text-lg tracking-tight">URNEO</span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/notices"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <ClipboardList className="w-4 h-4" />
              <span className="hidden sm:inline">Tablica ogłoszeń</span>
            </Link>
            <Link
              href="/store"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <Store className="w-4 h-4" />
              <span className="hidden sm:inline">URNEO Store</span>
            </Link>
            <ThemeToggle />
            {user ? (
              <Link href="/dashboard">
                <Button size="sm" className="gap-2">
                  <LayoutDashboard className="w-4 h-4" />
                  Panel
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button size="sm">Zaloguj się</Button>
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground">
                Platforma dla Twojej firmy i sklepów{' '}
                <span className="text-primary">w jednym miejscu</span>
              </h1>
              <p className="mt-4 text-lg text-muted-foreground max-w-xl">
                URNEO łączy tablicę ogłoszeń, zarządzanie oddziałami, magazyn, zamówienia i sklepy. 
                Pracuj z dowolnego urządzenia — w biurze, w terenie lub w sklepie.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/notices">
                  <Button size="lg" className="gap-2">
                    <ClipboardList className="w-5 h-5" />
                    Przejdź do ogłoszeń
                  </Button>
                </Link>
                <Link href={user ? '/dashboard' : '/login'}>
                  <Button size="lg" variant="outline">
                    {user ? 'Otwórz panel' : 'Zaloguj się'}
                  </Button>
                </Link>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 lg:gap-8">
              <PhoneMockup className="scale-90 sm:scale-100">
                <AppPreviewEmployeeCard />
              </PhoneMockup>
              <LaptopMockup className="hidden sm:block w-full max-w-[420px]">
                <AppPreviewSettingsFleet />
              </LaptopMockup>
            </div>
          </div>
        </div>
      </section>

      {/* Key advantages */}
      <section className="py-16 sm:py-24 border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-foreground mb-4">
            Kluczowe zalety URNEO
          </h2>
          <p className="text-center text-muted-foreground max-w-2xl mx-auto mb-12">
            Jedna platforma do ogłoszeń, sprzedaży i zarządzania firmą. Działa na telefonie i komputerze.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-border bg-card p-6 flex flex-col">
              <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center mb-4">
                <Tag className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg text-foreground">Tablica ogłoszeń</h3>
              <p className="text-sm text-muted-foreground mt-2 flex-1">
                Przeglądaj i dodawaj ogłoszenia w przejrzystej tabeli. Kategorie, zdjęcia, ceny i kontakt — wszystko pod ręką.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6 flex flex-col">
              <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center mb-4">
                <Building2 className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg text-foreground">Oddziały i magazyn</h3>
              <p className="text-sm text-muted-foreground mt-2 flex-1">
                Zarządzaj firmą z wieloma oddziałami, magazynem, sklepami i zamówieniami w jednym panelu.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6 flex flex-col">
              <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center mb-4">
                <ShoppingCart className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg text-foreground">Sklepy i zamówienia</h3>
              <p className="text-sm text-muted-foreground mt-2 flex-1">
                Składaj zamówienia między oddziałami a sklepami. Śledź status i historię w czasie rzeczywistym.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* App on devices */}
      <section className="py-16 sm:py-24 border-b border-border bg-muted/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-foreground mb-4">
            URNEO na każdym urządzeniu
          </h2>
          <p className="text-center text-muted-foreground max-w-2xl mx-auto mb-12">
            Ten sam wygląd i funkcje na telefonie i komputerze. Twoja aplikacja — dokładnie odzwierciedlona.
          </p>
          <div className="flex flex-col lg:flex-row items-center justify-center gap-10 lg:gap-16">
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-2 text-muted-foreground mb-4">
                <Smartphone className="w-5 h-5" />
                <span className="text-sm font-medium">Telefon</span>
              </div>
              <PhoneMockup>
                <AppPreviewNotices />
              </PhoneMockup>
              <p className="text-xs text-muted-foreground mt-3 text-center max-w-[240px]">
                Tablica ogłoszeń w kieszeni
              </p>
            </div>
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-2 text-muted-foreground mb-4">
                <Monitor className="w-5 h-5" />
                <span className="text-sm font-medium">Komputer</span>
              </div>
              <LaptopMockup className="max-w-[420px]">
                <AppPreviewStore />
              </LaptopMockup>
              <p className="text-xs text-muted-foreground mt-3 text-center max-w-[280px]">
                URNEO Store i panel na dużym ekranie
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section className="py-16 sm:py-24 border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-foreground mb-4">
            Co oferuje platforma
          </h2>
          <p className="text-center text-muted-foreground max-w-2xl mx-auto mb-12">
            Od ogłoszeń po pełne zarządzanie firmą — wszystko w jednym miejscu, z motywem jasnym lub ciemnym.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'Ogłoszenia', desc: 'Kategorie, zdjęcia, ceny, kontakt. Dodawanie i przeglądanie w jednym miejscu.', icon: ClipboardList },
              { title: 'URNEO Store', desc: 'Subskrypcje Firma i Sklep. Wybierz plan i zacznij korzystać od razu.', icon: Store },
              { title: 'Magazyn i oddziały', desc: 'Produkty, kategorie, wiele oddziałów. Przegląd stanów i zamówień.', icon: Package },
              { title: 'Zamówienia', desc: 'Składanie i śledzenie zamówień między oddziałami a sklepami.', icon: ShoppingCart },
            ].map(({ title, desc, icon: Icon }) => (
              <div key={title} className="rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors">
                <Icon className="w-5 h-5 text-primary mb-2" />
                <h3 className="font-semibold text-foreground">{title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 sm:py-24 border-b border-border bg-muted/20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">
            Zacznij korzystać z URNEO
          </h2>
          <p className="text-muted-foreground mb-8">
            Dołącz do platformy — przeglądaj ogłoszenia, załóż firmę lub sklep, zarządzaj zamówieniami w jednym miejscu.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/notices">
              <Button size="lg" className="gap-2">
                <ClipboardList className="w-5 h-5" />
                Tablica ogłoszeń
              </Button>
            </Link>
            <Link href="/store">
              <Button size="lg" variant="outline" className="gap-2">
                <Store className="w-5 h-5" />
                URNEO Store
              </Button>
            </Link>
            {!user && (
              <Link href="/register">
                <Button size="lg" variant="secondary">
                  Załóż konto
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <span className="text-primary-foreground text-xs font-bold">U</span>
            </div>
            <span className="font-semibold text-foreground">URNEO</span>
          </div>
          <nav className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link href="/notices" className="hover:text-foreground transition-colors">Ogłoszenia</Link>
            <Link href="/store" className="hover:text-foreground transition-colors">Store</Link>
            <Link href="/login" className="hover:text-foreground transition-colors">Zaloguj się</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
