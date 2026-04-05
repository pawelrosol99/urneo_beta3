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
  Package, Store, ShoppingCart, Building2, LayoutDashboard, Settings,
  Flower2, Flame, Banknote, Users
} from 'lucide-react';
import { Suspense } from 'react';

function SidebarNav() {
  const { user } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (!user) return null;

  // PERF FIX: Derive active branch/shop from URL — not from hardcoded companyRoles[0]
  // This ensures the sidebar follows the TopNav selection correctly.
  const branchMatch = pathname.match(/^\/branch\/([^/]+)/);
  const shopMatch = pathname.match(/^\/shop\/([^/]+)/);
  const urlBranchId = branchMatch?.[1] ?? null;
  const urlShopId = shopMatch?.[1] ?? null;

  const tab = searchParams.get('tab') || 'dashboard';

  // Resolve active branch info from user roles using URL-derived ID
  const activeBranchRole = urlBranchId
    ? user.companyRoles.find((r) => r.branch_id === urlBranchId)
    : null;
  // Company-level admin can still switch to any branch — show generic branch name from nav context
  const activeBranchName = activeBranchRole?.branch?.name ?? null;

  // For company-admin without direct branch role, check if they have company-level admin access
  const hasCompanyAdminAccess = user.companyRoles.some(
    (r) => r.branch_id === null && r.role === 'ADMIN'
  );

  // Determine crematorium flag for branch-specific navigation
  const isCrematorium = activeBranchRole?.branch?.is_crematorium ?? false;

  // Resolve shop info
  const activeShopRole = urlShopId
    ? user.shopRoles.find((r) => r.shop_id === urlShopId)
    : null;
  const activeShopName = activeShopRole?.shop?.name ?? null;

  // Determine crematorium/firma flag from branch_type
  const branchType = activeBranchRole?.branch?.branch_type ?? (activeBranchRole?.branch?.is_crematorium ? 'KREMATORIUM' : 'FIRMA');
  // Admin firmy widzi ALL tabs (zarządza wszystkimi oddziałami bez przypisania)
  const hasFunerals = hasCompanyAdminAccess || branchType === 'FIRMA' || branchType === 'FIRMA_KREMATORIUM';
  const hasCremations = hasCompanyAdminAccess || branchType === 'KREMATORIUM' || branchType === 'FIRMA_KREMATORIUM';

  const isOnBranch = !!urlBranchId && !!branchMatch;
  const isOnShop = !!urlShopId && !!shopMatch;

  const branchNavItems = [
    { tab: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    ...(hasFunerals ? [{ tab: 'funerals', label: 'Pogrzeby', icon: <Flower2 className="w-4 h-4" /> }] : []),
    ...(hasCremations ? [{ tab: 'cremations', label: 'Kremacje', icon: <Flame className="w-4 h-4 text-orange-500" /> }] : []),
    { tab: 'warehouse', label: 'Magazyn', icon: <Package className="w-4 h-4" /> },
    { tab: 'shops', label: 'Sklepy', icon: <Store className="w-4 h-4" /> },
    { tab: 'orders', label: 'Zamówienia', icon: <ShoppingCart className="w-4 h-4" /> },
    ...((activeBranchRole?.role === 'ADMIN' || hasCompanyAdminAccess)
      ? [{ tab: 'employees', label: 'Pracownicy', icon: <Users className="w-4 h-4" /> }]
      : []
    ),
    { tab: 'payroll', label: 'Księgowość', icon: <Banknote className="w-4 h-4" /> },
  ];

  const shopNavItems = [
    { tab: 'info', label: 'Informacje', icon: <Store className="w-4 h-4" /> },
    { tab: 'warehouse', label: 'Magazyn', icon: <Package className="w-4 h-4" /> },
    { tab: 'orders', label: 'Zamówienia', icon: <ShoppingCart className="w-4 h-4" /> },
    { tab: 'payroll', label: 'Księgowość', icon: <Banknote className="w-4 h-4" /> },
    { tab: 'settings', label: 'Ustawienia', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
      {/* Branch section — only renders when URL contains /branch/[id] */}
      {isOnBranch && urlBranchId && (
        <>
          <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
            <div className="w-6 h-6 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
              <Building2 className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest truncate">
              {activeBranchName ?? 'Oddział'}
            </span>
          </div>
          {branchNavItems.map(({ tab: t, label, icon }) => {
            const href = `/branch/${urlBranchId}?tab=${t}`;
            const active = tab === t;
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

      {/* Shop section — only renders when URL contains /shop/[id] */}
      {isOnShop && urlShopId && (
        <>
          <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
            <div className="w-6 h-6 rounded-lg bg-primary/ flex items-center justify-center shrink-0">
              <Store className="w-3.5 h-3.5 text-primary dark:text-primary" />
            </div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest truncate">
              {activeShopName ?? 'Sklep'}
            </span>
          </div>
          {shopNavItems.map(({ tab: t, label, icon }) => {
            const href = `/shop/${urlShopId}?tab=${t}`;
            const active = tab === t;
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
