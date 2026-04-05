'use client';

import { useState } from 'react';
import { WarehouseView } from '@/components/warehouse/WarehouseView';
import { OrdersView } from '@/components/orders/OrdersView';
import { FuneralsView } from '@/components/funerals/FuneralsView';
import { EmployeesView } from '@/components/employees/EmployeesView';
import { BranchDashboardView } from '@/components/dashboard/BranchDashboardView';
import { Package, ShoppingCart, Flower2, Users, LayoutDashboard, ArrowLeft, Database } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import BranchDatabaseView from './BranchDatabaseView';

interface Props {
  branchId: string;
  companyId: string;
  branchName: string;
  companyName: string;
  onBack: () => void;
}

type Tab = 'dashboard' | 'warehouse' | 'orders' | 'funerals' | 'employees' | 'database';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard',  label: 'Dashboard',    icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'warehouse',  label: 'Magazyn',      icon: <Package className="w-4 h-4" /> },
  { id: 'orders',     label: 'Zamówienia',   icon: <ShoppingCart className="w-4 h-4" /> },
  { id: 'funerals',   label: 'Pogrzeby',     icon: <Flower2 className="w-4 h-4" /> },
  { id: 'employees',  label: 'Pracownicy',   icon: <Users className="w-4 h-4" /> },
  { id: 'database',   label: 'Baza danych',  icon: <Database className="w-4 h-4" /> },
];

export function BranchPreviewPanel({ branchId, companyId, branchName, companyName, onBack }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');

  return (
    <div className="flex flex-col min-h-screen">
      {/* ── Preview Banner ── */}
      <div className="sticky top-0 z-40 bg-amber-500 text-amber-950 px-4 py-2 flex items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-amber-950/60 animate-pulse" />
          <span className="text-sm font-semibold">
            Tryb podglądu superadmina &nbsp;·&nbsp; 
            <span className="font-bold">{companyName}</span>
            <span className="mx-1.5 opacity-60">/</span>
            <span className="font-bold">{branchName}</span>
          </span>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={onBack}
          className="bg-amber-950/15 hover:bg-amber-950/25 text-amber-950 border border-amber-950/20 h-8"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
          Opuść podgląd
        </Button>
      </div>

      {/* ── Tab nav ── */}
      <div className="border-b border-border bg-background px-4 sm:px-6">
        <div className="flex gap-0.5 overflow-x-auto">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={[
                'flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-all',
                activeTab === t.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              ].join(' ')}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 p-4 sm:p-6">
        {activeTab === 'dashboard'  && <BranchDashboardView branchId={branchId} />}
        {activeTab === 'warehouse'  && <WarehouseView ownerType="BRANCH" ownerId={branchId} branchId={branchId} companyId={companyId} isShop={false} canEdit={true} />}
        {activeTab === 'orders'     && <OrdersView branchId={branchId} isBranchUser={true} isShopUser={false} />}
        {activeTab === 'funerals'   && <FuneralsView branchId={branchId} companyId={companyId} isAdmin={true} />}
        {activeTab === 'employees'  && <EmployeesView branchId={branchId} companyId={companyId} isAdmin={true} isCompanyAdmin={true} />}
        {activeTab === 'database'   && <BranchDatabaseView branchId={branchId} />}
      </div>
    </div>
  );
}
