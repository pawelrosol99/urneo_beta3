'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ThemeToggle } from './ThemeToggle';
import { LayoutToggle } from './LayoutToggle';
import { ProfileDropdown } from './ProfileDropdown';
import { SettingsDropdown } from './SettingsDropdown';
import { NotificationsBell } from './NotificationsBell';
import { CartBadge } from './CartBadge';
import {
  Package, Store, ShoppingCart, Building2, LayoutDashboard, FileText, Settings,
  Flower2, Flame
} from 'lucide-react';
import { Suspense } from 'react';

function SidebarNav() {
  const { user } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (!user) return null;

  const branchRole = user.companyRoles[0];
  const shopRole = user.shopRoles[0];
  const branchId = branchRole?.branch_id;
  const branchName = branchRole?.branch?.name;
  const shopId = shopRole?.shop_id;
  const shopName = shopRole?.shop?.name;

  const tab = searchParams.get('tab') || 'dashboard';
  const isOnBranch = branchId && pathname.startsWith(`/branch/${branchId}`);
  const isOnShop = shopId && (pathname === `/shop/${shopId}` || pathname.startsWith(`/shop/${shopId}/`));

  const activeBranch = user.companyRoles.find((r) => r.branch_id === branchId);
  const isCrematorium = activeBranch?.branch?.is_crematorium ?? false;

  const branchNavItems = [
    { tab: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    ...(isCrematorium 
      ? [{ tab: 'cremations', label: 'Kremacje', icon: <Flame className="w-4 h-4 text-orange-500" /> }]
      : [{ tab: 'funerals', label: 'Pogrzeby', icon: <Flower2 className="w-4 h-4" /> }]
    ),
    { tab: 'warehouse', label: 'Magazyn', icon: <Package className="w-4 h-4" /> },
    { tab: 'shops', label: 'Sklepy', icon: <Store className="w-4 h-4" /> },
    { tab: 'orders', label: 'Zamówienia', icon: <ShoppingCart className="w-4 h-4" /> },
  ];

  const shopNavItems = [
    { tab: 'info', label: 'Informacje', icon: <Store className="w-4 h-4" /> },
    { tab: 'warehouse', label: 'Magazyn', icon: <Package className="w-4 h-4" /> },
    { tab: 'orders', label: 'Zamówienia', icon: <ShoppingCart className="w-4 h-4" /> },
    { tab: 'settings', label: 'Ustawienia', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
      {/* Branch section */}
      {branchId && branchName && (
        <>
          <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
            <div className="w-6 h-6 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
              <Building2 className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest truncate">
              {branchName}
            </span>
          </div>
          {branchNavItems.map(({ tab: t, label, icon }) => {
            const href = `/branch/${branchId}?tab=${t}`;
            const active = isOnBranch && tab === t;
            return (
              <Link
                key={t}
                href={href}
                className={[
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                  active
                    ? 'bg-primary/12 text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                ].join(' ')}
              >
                <span className={active ? 'text-primary' : ''}>{icon}</span>
                {label}
                {active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
          <div className="my-3 border-t border-border" />
        </>
      )}

      {/* Shop section */}
      {shopId && shopName && (
        <>
          <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
            <div className="w-6 h-6 rounded-lg bg-green-500/15 flex items-center justify-center shrink-0">
              <Store className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
            </div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest truncate">
              {shopName}
            </span>
          </div>
          {shopNavItems.map(({ tab: t, label, icon }) => {
            const href = `/shop/${shopId}?tab=${t}`;
            const active = isOnShop && tab === t;
            return (
              <Link
                key={t}
                href={href}
                className={[
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                  active
                    ? 'bg-primary/12 text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                ].join(' ')}
              >
                <span className={active ? 'text-primary' : ''}>{icon}</span>
                {label}
                {active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </>
      )}
    </nav>
  );
}

export function Sidebar() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <aside
      className="w-56 shrink-0 flex flex-col bg-card border-r border-border min-h-screen sticky top-0"
      style={{ boxShadow: 'var(--shadow-sm)' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border">
        <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
          <span className="text-primary-foreground text-xs font-bold tracking-tight">U</span>
        </div>
        <div className="min-w-0">
          <span className="font-bold text-foreground text-base tracking-tight block leading-tight">URNEO</span>
          <span className="text-[10px] text-muted-foreground leading-tight block truncate">
            {user.first_name} {user.last_name}
          </span>
        </div>
      </div>

      <Suspense fallback={<div className="flex-1" />}>
        <SidebarNav />
      </Suspense>

      {/* Bottom controls */}
      <div className="px-3 py-4 border-t border-border flex flex-col gap-2">
        {user.global_role === 'SUPERADMIN' && (
          <div className="px-1">
            <SettingsDropdown />
          </div>
        )}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-0.5">
            <CartBadge />
            <NotificationsBell />
            <ThemeToggle />
            <LayoutToggle />
          </div>
          <ProfileDropdown compact />
        </div>
      </div>
    </aside>
  );
}
