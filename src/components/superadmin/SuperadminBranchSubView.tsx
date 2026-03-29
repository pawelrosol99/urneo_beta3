'use client';

import { useState } from 'react';
import { WarehouseView } from '@/components/warehouse/WarehouseView';
import { OrdersView } from '@/components/orders/OrdersView';
import { FuneralsView } from '@/components/funerals/FuneralsView';
import { EmployeesView } from '@/components/employees/EmployeesView';
import { BranchDashboardView } from '@/components/dashboard/BranchDashboardView';
import { Package, ShoppingCart, Flower2, Users, LayoutDashboard, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function SuperadminBranchSubView({ 
  branchId, 
  companyId, 
  branchName, 
  onBack 
}: { 
  branchId: string; 
  companyId: string; 
  branchName: string;
  onBack: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'warehouse' | 'orders' | 'funerals' | 'employees'>('dashboard');

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'warehouse', label: 'Magazyn', icon: <Package className="w-4 h-4" /> },
    { id: 'orders', label: 'Zamówienia', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'funerals', label: 'Pogrzeby', icon: <Flower2 className="w-4 h-4" /> },
    { id: 'employees', label: 'Pracownicy', icon: <Users className="w-4 h-4" /> },
  ] as const;

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-300 relative bg-background/50 rounded-3xl p-4 sm:p-6 border border-primary/20">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={onBack} className="shrink-0 bg-card border border-border shadow-sm">
          <ArrowLeft className="w-4 h-4" />
          Zamknij wgląd
        </Button>
        <div>
          <h2 className="text-xl font-bold text-foreground">Baza danych: {branchName}</h2>
          <p className="text-sm text-muted-foreground">Eksplorator oddziału dla Superadmina</p>
        </div>
      </div>

      <div className="flex gap-2 bg-card p-1.5 rounded-2xl border border-border overflow-x-auto shadow-sm">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={[
              'flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap',
              activeTab === t.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            ].join(' ')}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-[600px] relative">
        {activeTab === 'dashboard' && <BranchDashboardView branchId={branchId} />}
        {activeTab === 'warehouse' && <WarehouseView ownerType="BRANCH" ownerId={branchId} branchId={branchId} companyId={companyId} isShop={false} canEdit={true} />}
        {activeTab === 'orders' && <OrdersView branchId={branchId} isBranchUser={true} isShopUser={false} />}
        {activeTab === 'funerals' && <FuneralsView branchId={branchId} companyId={companyId} isAdmin={true} />}
        {activeTab === 'employees' && <EmployeesView branchId={branchId} companyId={companyId} isAdmin={true} isCompanyAdmin={true} />}
      </div>
    </div>
  );
}
