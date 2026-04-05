'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { Settings, Tag, Palette, ChevronDown, ClipboardList, FileText, Users, Building2, Megaphone, LayoutDashboard, CreditCard } from 'lucide-react';

export function SettingsDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        <Settings className="w-4 h-4" />
        <span className="hidden sm:block">Ustawienia</span>
        <ChevronDown className={['w-3.5 h-3.5 transition-transform', open ? 'rotate-180' : ''].join(' ')} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-52 bg-popover text-popover-foreground rounded-2xl shadow-lg border border-border py-2 z-50">
          <div className="px-3 py-1.5">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider px-1 mb-1">Super Admin</p>
          </div>
          <Link
            href="/superadmin/users"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            onClick={() => setOpen(false)}
          >
            <Users className="w-4 h-4 text-muted-foreground" />
            Użytkownicy
          </Link>
          <Link
            href="/superadmin/companies"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            onClick={() => setOpen(false)}
          >
            <Building2 className="w-4 h-4 text-muted-foreground" />
            Baza Firm
          </Link>
          <Link
            href="/superadmin/subscriptions"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            onClick={() => setOpen(false)}
          >
            <CreditCard className="w-4 h-4 text-muted-foreground" />
            Subskrypcje
          </Link>
          <Link
            href="/superadmin/widgets"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors border-t border-border mt-1 pt-3"
            onClick={() => setOpen(false)}
          >
            <LayoutDashboard className="w-4 h-4 text-muted-foreground" />
            Widgety
          </Link>
          <Link
            href="/superadmin/categories"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            onClick={() => setOpen(false)}
          >
            <Tag className="w-4 h-4 text-muted-foreground" />
            Kategorie i sklepy
          </Link>
          <Link
            href="/superadmin/themes"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            onClick={() => setOpen(false)}
          >
            <Palette className="w-4 h-4 text-muted-foreground" />
            Motywy
          </Link>
          <Link
            href="/superadmin/notices"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            onClick={() => setOpen(false)}
          >
            <ClipboardList className="w-4 h-4 text-muted-foreground" />
            Tablica ogłoszeń
          </Link>
          <Link
            href="/superadmin/documents"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            onClick={() => setOpen(false)}
          >
            <FileText className="w-4 h-4 text-muted-foreground" />
            Dokumenty
          </Link>
          <Link
            href="/superadmin/settings"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors border-t border-border mt-1 pt-3"
            onClick={() => setOpen(false)}
          >
            <Settings className="w-4 h-4 text-muted-foreground" />
            Ustawienia globalne
          </Link>
          <Link
            href="/superadmin/advertisements"
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            onClick={() => setOpen(false)}
          >
            <Megaphone className="w-4 h-4 text-muted-foreground" />
            Reklamy
          </Link>
        </div>
      )}
    </div>
  );
}
