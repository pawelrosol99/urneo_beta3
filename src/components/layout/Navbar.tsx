'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { createContext, useContext, useEffect, useState, Suspense, type ReactNode } from 'react';
import { getMyBranchesAction } from '@/modules/branches/branches.actions';
import { useAuth } from '@/contexts/AuthContext';
import { ProfileDropdown } from './ProfileDropdown';
import { SettingsDropdown } from './SettingsDropdown';
import { ThemeToggle } from './ThemeToggle';
import { LayoutToggle } from './LayoutToggle';
import { NotificationsBell } from './NotificationsBell';
import { CartBadge } from './CartBadge';
import {
  Package, Store, ShoppingCart, Settings, Building2, Users,
  LayoutDashboard, ClipboardList, Flower2, FileText, Banknote, Flame
} from 'lucide-react';
import { GlobalWorkSessionWidget } from './GlobalWorkSessionWidget';
type NavbarBranch = { id: string; name: string; number: string; company_id: string; is_crematorium?: boolean };

const NavbarBranchesContext = createContext<NavbarBranch[]>([]);

function NavbarBranchesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [branches, setBranches] = useState<NavbarBranch[]>([]);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    getMyBranchesAction()
      .then((list: NavbarBranch[]) => {
        if (!cancelled) setBranches(list || []);
      })
      .catch(() => {
        if (!cancelled) setBranches([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.companyRoles?.length, user?.shopRoles?.length]);

  const branchesForNav = user?.id ? branches : [];

  return (
    <NavbarBranchesContext.Provider value={branchesForNav}>{children}</NavbarBranchesContext.Provider>
  );
}

function useNavbarBranches() {
  return useContext(NavbarBranchesContext);
}

/* ─── Branch selector pills next to logo ─────────────────────────── */
function BranchTabsNextToLogo() {
  const pathname = usePathname();
  const branches = useNavbarBranches();

  const branchMatch = pathname.match(/^\/branch\/([^/]+)/);
  const currentBranchId = branchMatch?.[1] ?? null;

  if (branches.length === 0) return null;

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="text-border text-lg font-light leading-none select-none hidden sm:inline">/</span>
      {branches.map((b) => {
        const isActive = b.id === currentBranchId;
        return (
          <Link
            key={b.id}
            href={b.id === currentBranchId ? pathname : `/branch/${b.id}`}
            className={[
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200',
              isActive
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary',
            ].join(' ')}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate max-w-[120px]">{b.name}</span>
          </Link>
        );
      })}
    </div>
  );
}

/* ─── Shop context label next to logo ─────────────────────────────── */
function ContextLabel() {
  const pathname = usePathname();
  const [info, setInfo] = useState<{ name: string; number: string } | null>(null);

  const branchMatch = pathname.match(/^\/branch\/([^/]+)/);
  const shopMatch = pathname.match(/^\/shop\/([^/]+)(?:\/|$)/);
  const entityId = shopMatch?.[1] ?? null;

  useEffect(() => {
    if (!entityId || branchMatch) { queueMicrotask(() => setInfo(null)); return; }
    fetch(`/api/shops/${entityId}`)
      .then((r) => r.json())
      .then((d) => setInfo({ name: d.name ?? '', number: d.shop_number ?? '' }))
      .catch(() => setInfo(null));
  }, [entityId, branchMatch]);

  if (!info?.name) return null;

  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="text-border text-xl font-light leading-none select-none">/</span>
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted">
        <Store className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="text-sm font-medium text-foreground truncate max-w-[120px]">{info.name}</span>
      </div>
    </div>
  );
}

/* ─── Branch sub-navigation tabs ──────────────────────────────────── */
function BranchSubNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const branches = useNavbarBranches();

  const match = pathname.match(/^\/branch\/([^/]+)/);
  const branchIdFromUrl = match ? match[1] : null;
  const branchId = branchIdFromUrl ?? (branches[0]?.id ?? null);
  const branchCompanyId = branchId ? (branches.find((b) => b.id === branchId)?.company_id ?? null) : null;
  const activeTab = searchParams.get('tab') || 'dashboard';
  const isOnBranchPage = !!match;

  if (pathname.startsWith('/shop/')) return null;

  const shops = user?.shopRoles?.map((r: { shop_id: string; shop?: { name: string } }) => ({
    id: r.shop_id,
    name: r.shop?.name || 'Sklep',
  })) ?? [];

  if (!user || (branches.length === 0 && shops.length === 0)) return null;

  const branchRole = user?.companyRoles?.find(
    (r: { branch_id: string | null; role?: string }) => r.branch_id === branchId
  );
  const companyRole = user?.companyRoles?.find(
    (r: { company_id: string; branch_id: string | null }) =>
      r.company_id === branchCompanyId && r.branch_id === null
  )?.role;
  const hasBranchRole = branchRole?.role === 'ADMIN' || companyRole === 'ADMIN';

  const activeBranch = branches.find((b) => b.id === branchId);
  const branchType = (activeBranch as any)?.branch_type ?? (activeBranch?.is_crematorium ? 'KREMATORIUM' : 'FIRMA');
  const hasFunerals = branchType === 'FIRMA' || branchType === 'FIRMA_KREMATORIUM';
  const hasCremations = branchType === 'KREMATORIUM' || branchType === 'FIRMA_KREMATORIUM';

  const isSuperAdmin = user?.global_role === 'SUPERADMIN';
  const myRole = user?.companyRoles?.find(r => r.branch_id === branchId) || user?.companyRoles?.find(r => !r.branch_id && r.company_id === activeBranch?.company_id);
  const permissions = (myRole as any)?.permissions || {};
  
  const canView = (key: string) => {
    if (isSuperAdmin || myRole?.role === 'ADMIN') return true;
    if (!permissions[key]) return true; // Default allow if not set, or restrict? Let's default allow to preserve backward compatibility
    return permissions[key] !== 'NO_ACCESS';
  };

  const itemsConfig = [
    { tab: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-3.5 h-3.5" />, rule: true },
    { tab: 'warehouse', label: 'Magazyn', icon: <Package className="w-3.5 h-3.5" />, rule: canView('warehouse') },
    { tab: 'shops', label: 'Sklepy', icon: <Store className="w-3.5 h-3.5" />, rule: canView('shops') },
    { tab: 'orders', label: 'Zamówienia', icon: <ShoppingCart className="w-3.5 h-3.5" />, rule: canView('orders') },
    { tab: 'employees', label: 'Pracownicy', icon: <Users className="w-3.5 h-3.5" />, rule: hasBranchRole && canView('employees') },
    { tab: 'funerals', label: 'Pogrzeby', icon: <Flower2 className="w-3.5 h-3.5" />, rule: hasFunerals && canView('funerals') },
    { tab: 'cremations', label: 'Kremacje', icon: <Flame className="w-3.5 h-3.5 text-orange-500" />, rule: hasCremations && canView('cremations') },
    { tab: 'payroll', label: 'Księgowość', icon: <Banknote className="w-3.5 h-3.5" />, rule: canView('payroll') },
    { tab: 'settings', label: 'Ustawienia', icon: <Settings className="w-3.5 h-3.5" />, rule: canView('settings') },
  ];

  const items = itemsConfig.filter(i => i.rule).map(({ tab, label, icon }) => ({ tab, label, icon }));


  const showBranchTabs = branchId != null;

  return (
    <div className="border-t border-border/40 bg-card/60 backdrop-blur-md">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 py-0">
        {showBranchTabs && (
          <div className="flex gap-0">
            {items.map(({ tab, label, icon }) => (
              <Link
                key={tab}
                href={`/branch/${branchId}?tab=${tab}`}
                className={[
                  'flex items-center gap-1.5 px-3 py-3 text-xs font-semibold border-b-2 -mb-px transition-all duration-300',
                  isOnBranchPage && activeTab === tab
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border/60',
                ].join(' ')}
              >
                {icon}
                <span className="hidden sm:inline">{label}</span>
              </Link>
            ))}
          </div>
        )}
        {shops.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap py-1">
            {shops.map((s) => (
              <Link
                key={s.id}
                href={`/shop/${s.id}`}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border border-border bg-card text-foreground hover:bg-primary/5 hover:border-primary/30 hover:text-primary transition-all"
              >
                <Store className="w-3 h-3" />
                {s.name}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Shop sub-navigation tabs ────────────────────────────────────── */
function ShopSubNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const match = pathname.match(/^\/shop\/([^/]+)$/);
  if (!match) return null;
  const shopId = match[1];
  const activeTab = searchParams.get('tab') || 'info';

  const items = [
    { tab: 'info', label: 'Informacje', icon: <Store className="w-3.5 h-3.5" /> },
    { tab: 'warehouse', label: 'Magazyn', icon: <Package className="w-3.5 h-3.5" /> },
    { tab: 'orders', label: 'Zamówienia', icon: <ShoppingCart className="w-3.5 h-3.5" /> },
    { tab: 'payroll', label: 'Księgowość', icon: <Banknote className="w-3.5 h-3.5" /> },
    { tab: 'documents', label: 'Dokumenty', icon: <FileText className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="border-t border-border/40 bg-card/60 backdrop-blur-md">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 flex gap-0 h-10">
        {items.map(({ tab, label, icon }) => (
          <Link
            key={tab}
            href={`/shop/${shopId}?tab=${tab}`}
            className={[
              'flex items-center gap-1.5 px-3 h-full text-xs font-semibold border-b-2 -mb-px transition-all duration-300',
              activeTab === tab
                ? 'border-primary text-primary bg-primary/5'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border/60',
            ].join(' ')}
          >
            {icon}
            <span className="hidden sm:inline">{label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Navbar ─────────────────────────────────────────────────── */
export function Navbar() {
  const { user } = useAuth();

  return (
    <NavbarBranchesProvider>
    <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-border" style={{ boxShadow: 'var(--shadow-sm)' }}>
      {/* Main row */}
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14">

          {/* Left: Logo + Branch pills */}
          <div className="flex items-center gap-2 min-w-0">
            <Link href="/dashboard" className="flex items-center gap-2 shrink-0 mr-1">
              <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-sm">
                <span className="text-primary-foreground text-xs font-bold tracking-tight">U</span>
              </div>
              <span className="font-bold text-foreground text-base tracking-tight hidden sm:inline">URNEO</span>
            </Link>
            <Suspense fallback={null}>
              <BranchTabsNextToLogo />
              <ContextLabel />
            </Suspense>
          </div>

          {/* Right: Links + Controls */}
          <div className="flex items-center gap-0.5">
            <Link
              href="/notices"
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors mr-1"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Ogłoszenia</span>
            </Link>
            <GlobalWorkSessionWidget />
            {user?.global_role === 'SUPERADMIN' && <SettingsDropdown />}
            <CartBadge />
            <NotificationsBell />
            <ThemeToggle />
            <LayoutToggle />
            <ProfileDropdown />
          </div>
        </div>
      </div>

      {/* Sub-nav */}
      <Suspense fallback={null}>
        <BranchSubNav />
        <ShopSubNav />
      </Suspense>
    </header>
    </NavbarBranchesProvider>
  );
}
