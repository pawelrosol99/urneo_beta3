'use client';

import React from 'react';
import { Tag, List, LayoutGrid, Search, ChevronDown, Building2, Store, Check, Settings, Car, Banknote, User, FileText, Calendar, Mail, MapPin, Phone } from 'lucide-react';

/** Telefon: Karta pracownika – jak w EmployeeModal (avatar, imię, rola, zakładki, podsumowanie) */
export function AppPreviewEmployeeCard() {
  return (
    <div className="h-full flex flex-col bg-background text-foreground min-h-0 text-[10px]">
      <div className="flex items-center justify-between h-9 px-2 border-b border-border shrink-0">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground text-[10px] font-bold">U</span>
          </div>
          <span className="font-bold text-xs tracking-tight">URNEO</span>
        </div>
      </div>
      <div className="p-2 flex-1 min-h-0 overflow-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shrink-0">
            <span className="text-primary-foreground text-lg font-semibold">AK</span>
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-foreground text-sm">Anna Kowalska</h2>
            <p className="text-muted-foreground text-[9px]">Pracownik · Oddział Centralny</p>
          </div>
        </div>
        <div className="flex gap-0.5 border-b border-border mt-3">
          {[
            { id: 'summary', label: 'Podsumowanie', icon: User },
            { id: 'personal', label: 'Dane', icon: FileText },
            { id: 'leave', label: 'Urlopy', icon: Calendar },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`flex items-center gap-1 px-2 py-1.5 text-[9px] font-medium border-b-2 -mb-px transition-colors ${
                id === 'summary' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2 p-2 rounded-xl bg-muted/30 border border-border">
            <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <div>
              <span className="text-[9px] text-muted-foreground block">E-mail</span>
              <p className="font-medium text-foreground text-[10px]">anna.k@example.com</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-muted/30 border border-border">
            <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <div>
              <span className="text-[9px] text-muted-foreground block">Miejscowość</span>
              <p className="font-medium text-foreground text-[10px]">Warszawa</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-muted/30 border border-border">
            <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <div>
              <span className="text-[9px] text-muted-foreground block">Telefon</span>
              <p className="font-medium text-foreground text-[10px]">+48 123 456 789</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Komputer: Ustawienia oddziału – zakładka Flota (lista pojazdów + formularz) */
export function AppPreviewSettingsFleet() {
  return (
    <div className="h-full flex flex-col bg-background text-foreground min-h-0 text-[10px]">
      <div className="p-3 border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-muted/50 flex items-center justify-center shrink-0">
            <Settings className="w-4 h-4 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground">Ustawienia oddziału</h2>
            <p className="text-[9px] text-muted-foreground">Zarządzaj lokalnymi ustawieniami</p>
          </div>
        </div>
        <div className="flex gap-0.5 mt-3 border-b border-border">
          {[
            { id: 'categories', label: 'Kategorie', icon: Tag },
            { id: 'supplements', label: 'Dodatki', icon: Banknote },
            { id: 'fleet', label: 'Flota', icon: Car },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`flex items-center gap-1.5 px-2 py-1.5 text-[9px] font-medium border-b-2 -mb-px transition-colors ${
                id === 'fleet' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-auto p-3">
        <div className="flex flex-col gap-2">
          {[
            { name: 'Ford Transit', number: 'POJ-001', reg: 'WA 12345', fuel: 'Diesel' },
            { name: 'Mercedes Sprinter', number: 'POJ-002', reg: 'KR 67890', fuel: 'Diesel' },
          ].map((v, i) => (
            <div key={i} className="flex gap-2 p-2 rounded-xl border border-border bg-card">
              <div className="w-10 h-10 rounded-lg bg-muted/30 flex items-center justify-center shrink-0">
                <Car className="w-5 h-5 text-muted-foreground/50" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-foreground text-[10px]">
                  {v.name}
                  <span className="ml-1 text-muted-foreground font-normal">#{v.number}</span>
                </p>
                <p className="text-[9px] text-muted-foreground mt-0.5">
                  {v.reg} · {v.fuel}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-medium gap-1">
          <span>+</span> Dodaj pojazd
        </div>
      </div>
    </div>
  );
}

/** Telefon: Tablica ogłoszeń – tak jak w aplikacji (mobile: bez sidebaru, tabela z miniaturami) */
export function AppPreviewNotices() {
  return (
    <div className="h-full flex flex-col bg-background text-foreground min-h-0 text-[10px]">
      {/* Pasek górny jak w Navbar */}
      <div className="flex items-center justify-between h-9 px-2 border-b border-border shrink-0 bg-background">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground text-[10px] font-bold">U</span>
          </div>
          <span className="font-bold text-xs tracking-tight">URNEO</span>
        </div>
      </div>

      {/* Pasek wyszukiwania + widok + sort */}
      <div className="p-2 flex flex-col gap-2 shrink-0">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <div className="h-7 w-full pl-7 pr-2 rounded-xl border border-border bg-input flex items-center">
            <span className="text-muted-foreground">Szukaj...</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg border border-border bg-muted/30">
            <div className="p-1 rounded bg-primary text-primary-foreground">
              <List className="w-3 h-3" />
            </div>
            <div className="p-1 rounded text-muted-foreground">
              <LayoutGrid className="w-3 h-3" />
            </div>
          </div>
          <div className="h-7 px-2 rounded-xl border border-border bg-input flex items-center text-muted-foreground flex-1">
            Nazwa A→Z
            <ChevronDown className="w-3 h-3 ml-1" />
          </div>
        </div>
      </div>

      {/* Tabela ogłoszeń – kolumny: miniatura | Tytuł | Miasto | Cena | strzałka */}
      <div className="flex-1 min-h-0 overflow-auto border-t border-border">
        <table className="w-full">
          <thead className="sticky top-0 bg-muted/30 border-b border-border">
            <tr>
              <th className="w-9 py-1.5 pl-1.5 text-left" />
              <th className="text-left py-1.5 px-1 font-semibold text-foreground">Tytuł</th>
              <th className="text-right py-1.5 px-1 font-semibold text-foreground">Miasto</th>
              <th className="text-right py-1.5 px-1 font-semibold text-foreground">Cena</th>
              <th className="w-6 py-1.5" />
            </tr>
          </thead>
          <tbody>
            {[
              { title: 'Laptop Dell Inspiron', city: 'Warszawa', price: '1 200 zł' },
              { title: 'Rower górski', city: 'Kraków', price: '890 zł' },
              { title: 'Sofa narożna', city: '—', price: '1 500 zł' },
              { title: 'Komplet mebli', city: 'Gdańsk', price: '2 100 zł' },
            ].map((row, i) => (
              <tr key={i} className="border-b border-border/50 hover:bg-muted/20">
                <td className="py-1.5 pl-1.5">
                  <div className="w-8 h-8 rounded-lg bg-muted/30 border border-border flex items-center justify-center overflow-hidden">
                    <Tag className="w-4 h-4 text-muted-foreground/50" />
                  </div>
                </td>
                <td className="py-1.5 px-1 font-medium text-foreground truncate max-w-[72px]">{row.title}</td>
                <td className="py-1.5 px-1 text-right text-muted-foreground text-[9px]">{row.city}</td>
                <td className="py-1.5 px-1 text-right font-semibold text-primary tabular-nums">{row.price}</td>
                <td className="py-1.5 text-muted-foreground">
                  <ChevronDown className="w-3 h-3" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Komputer: URNEO Store – dwie karty Firma / Sklep jak w aplikacji */
export function AppPreviewStore() {
  return (
    <div className="h-full flex flex-col bg-background text-foreground p-3 min-h-0 overflow-auto">
      <div className="text-center shrink-0">
        <div className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-primary mb-2">
          <span className="text-primary-foreground text-sm font-bold">U</span>
        </div>
        <h1 className="text-sm font-bold text-foreground">URNEO Store</h1>
        <p className="text-[10px] text-muted-foreground mt-1 max-w-[200px] mx-auto">
          Wybierz subskrypcję dopasowaną do Twoich potrzeb.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-4 flex-1 min-h-0 content-start">
        {/* Karta Firma */}
        <div className="rounded-xl border border-border bg-card overflow-hidden flex flex-col shadow-sm">
          <div className="bg-surface-inverse p-3 text-background">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center mb-2">
              <Building2 className="w-4 h-4 text-primary" />
            </div>
            <h2 className="text-xs font-bold">Firma</h2>
            <p className="text-background/70 text-[9px] mt-0.5">Oddziały, magazyn, zamówienia</p>
          </div>
          <div className="p-2 flex-1 flex flex-col">
            <ul className="space-y-1 flex-1 text-[9px] text-foreground">
              {['Panel firmy', 'Oddziały', 'Magazyn', 'Zamówienia'].map((f) => (
                <li key={f} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                    <Check className="w-1.5 h-1.5 text-primary" />
                  </div>
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-2 h-6 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-medium">
              Wybierz Firma
            </div>
          </div>
        </div>

        {/* Karta Sklep */}
        <div className="rounded-xl border border-border bg-card overflow-hidden flex flex-col shadow-sm">
          <div className="bg-green-800 p-3 text-white">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center mb-2">
              <Store className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-xs font-bold">Sklep</h2>
            <p className="text-green-200 text-[9px] mt-0.5">Panel sklepu, magazyn</p>
          </div>
          <div className="p-2 flex-1 flex flex-col">
            <ul className="space-y-1 flex-1 text-[9px] text-foreground">
              {['Panel sklepu', 'Magazyn', 'Zamówienia', 'Pracownicy'].map((f) => (
                <li key={f} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-green-100 dark:bg-green-950 flex items-center justify-center shrink-0">
                    <Check className="w-1.5 h-1.5 text-green-600 dark:text-green-400" />
                  </div>
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-2 h-6 rounded-lg border border-border bg-muted/50 flex items-center justify-center text-[10px] font-medium text-foreground">
              Wybierz Sklep
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Komputer: Tablica ogłoszeń – z sidebarem Kategorie po lewej i tabelą po prawej */
export function AppPreviewNoticesDesktop() {
  return (
    <div className="h-full flex bg-background text-foreground min-h-0 text-[10px]">
      {/* Lewy sidebar - Kategorie */}
      <aside className="w-14 shrink-0 border-r border-border flex flex-col bg-card">
        <div className="p-1.5 border-b border-border">
          <h2 className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Kategorie</h2>
        </div>
        <nav className="p-1 flex-1 overflow-hidden">
          <div className="w-full px-1.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-[10px] font-medium">
            Wszystkie
          </div>
          <div className="mt-0.5">
            <div className="flex items-center min-w-0">
              <ChevronDown className="w-2.5 h-2.5 text-muted-foreground rotate-[-90deg]" />
              <div className="px-1 py-1 rounded-lg text-foreground font-medium truncate text-[10px]">Motoryzacja</div>
            </div>
            <div className="ml-3 pl-1 border-l border-border space-y-0.5 mt-0.5">
              <div className="px-1.5 py-0.5 rounded text-[9px] text-muted-foreground">Samochody</div>
              <div className="px-1.5 py-0.5 rounded bg-primary text-primary-foreground text-[9px]">Części</div>
            </div>
          </div>
          <div className="mt-0.5 flex items-center">
            <ChevronDown className="w-2.5 h-2.5 text-muted-foreground" />
            <div className="px-1 py-1 rounded-lg text-muted-foreground text-[10px]">Praca</div>
          </div>
        </nav>
      </aside>

      {/* Główna treść */}
      <main className="flex-1 min-w-0 flex flex-col p-2">
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
            <div className="h-6 w-full pl-6 pr-2 rounded-lg border border-border bg-input text-[9px] flex items-center text-muted-foreground">
              Szukaj...
            </div>
          </div>
          <div className="p-0.5 rounded border border-border bg-muted/30 flex gap-0.5">
            <div className="p-0.5 rounded bg-primary text-primary-foreground"><List className="w-2.5 h-2.5" /></div>
            <div className="p-0.5 text-muted-foreground"><LayoutGrid className="w-2.5 h-2.5" /></div>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-auto border border-border rounded-lg">
          <table className="w-full">
            <thead className="bg-muted/30 border-b border-border">
              <tr>
                <th className="w-8 py-1 pl-1" />
                <th className="text-left py-1 px-1 font-semibold">Tytuł</th>
                <th className="text-right py-1 px-1 font-semibold">Miasto</th>
                <th className="text-right py-1 px-1 font-semibold">Cena</th>
              </tr>
            </thead>
            <tbody>
              {['Laptop Dell', 'Rower górski', 'Sofa'].map((t, i) => (
                <tr key={i} className="border-b border-border/50">
                  <td className="py-1 pl-1">
                    <div className="w-6 h-6 rounded bg-muted/30 border border-border flex items-center justify-center">
                      <Tag className="w-3 h-3 text-muted-foreground/50" />
                    </div>
                  </td>
                  <td className="py-1 px-1 truncate max-w-[80px]">{t}</td>
                  <td className="py-1 px-1 text-right text-muted-foreground text-[9px]">—</td>
                  <td className="py-1 px-1 text-right font-semibold text-primary">{[1200, 890, 1500][i]} zł</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
