'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { User, Store, Building2, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface ProfileDropdownProps {
  compact?: boolean;
}

export function ProfileDropdown({ compact = false }: ProfileDropdownProps) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!user) return null;

  const isCompanyAdmin = user.companyRoles.some((r) => r.role === 'ADMIN');
  const fullName = `${user.first_name} ${user.last_name}`;
  const initials = `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-muted transition-colors"
      >
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center overflow-hidden shrink-0">
          {user.photo_url
            ? <img src={user.photo_url} alt={fullName} className="w-full h-full object-cover" />
            : <span className="text-primary-foreground text-xs font-semibold">{initials}</span>
          }
        </div>
        {!compact && (
          <>
            <span className="text-sm font-medium text-foreground hidden sm:block">{user.first_name}</span>
            <ChevronDown className={['w-3.5 h-3.5 text-muted-foreground transition-transform', open ? 'rotate-180' : ''].join(' ')} />
          </>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-popover text-popover-foreground rounded-2xl shadow-lg border border-border py-2 z-50">
          <div className="px-4 py-3 border-b border-border">
            <p className="text-sm font-semibold">{fullName}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{user.user_number}</p>
          </div>

          <div className="py-1">
            <Link href="/profile" className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors" onClick={() => setOpen(false)}>
              <User className="w-4 h-4 text-muted-foreground" />
              Mój profil
            </Link>
            <Link href="/store" className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors" onClick={() => setOpen(false)}>
              <Store className="w-4 h-4 text-muted-foreground" />
              URNEO Store
            </Link>
            {isCompanyAdmin && (
              <Link href="/company/panel" className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors" onClick={() => setOpen(false)}>
                <Building2 className="w-4 h-4 text-muted-foreground" />
                Panel Firmy
              </Link>
            )}
          </div>

          <div className="border-t border-border pt-1">
            <button
              onClick={() => { setOpen(false); logout(); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Wyloguj
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
