'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { getBranchAction } from '@/modules/branches/branches.actions';
import { useAuth } from '@/contexts/AuthContext';
import { useAppBootstrap } from '@/contexts/AppBootstrapContext';
import { TabPanelLoading } from '@/components/layout/TabPanelLoading';
import { useSearchParams } from 'next/navigation';
import type { Branch, Shop } from '@/types';
import { BranchShopsTab } from './tabs/BranchShopsTab';
import { BranchSettingsTab } from './tabs/BranchSettingsTab';

const BranchDashboardView = dynamic(
  () => import('@/components/dashboard/BranchDashboardView').then((m) => ({ default: m.BranchDashboardView })),
  { loading: TabPanelLoading }
);
const WarehouseView = dynamic(
  () => import('@/components/warehouse/WarehouseView').then((m) => ({ default: m.WarehouseView })),
  { loading: TabPanelLoading }
);
const OrdersView = dynamic(
  () => import('@/components/orders/OrdersView').then((m) => ({ default: m.OrdersView })),
  { loading: TabPanelLoading }
);
const EmployeesView = dynamic(
  () => import('@/components/employees/EmployeesView').then((m) => ({ default: m.EmployeesView })),
  { loading: TabPanelLoading }
);
const FuneralsView = dynamic(
  () => import('@/components/funerals/FuneralsView').then((m) => ({ default: m.FuneralsView })),
  { loading: TabPanelLoading }
);
const PayrollDashboard = dynamic(
  () => import('@/components/payroll/PayrollDashboard').then((m) => ({ default: m.PayrollDashboard })),
  { loading: TabPanelLoading }
);
const CremationsView = dynamic(
  () => import('@/components/cremations/CremationsView').then((m) => ({ default: m.CremationsView })),
  { loading: TabPanelLoading }
);
type Tab = 'dashboard' | 'warehouse' | 'shops' | 'orders' | 'employees' | 'funerals' | 'cremations' | 'payroll' | 'settings';

export function BranchPanelClient({ branchId, initialData }: { branchId: string, initialData: { branch: Branch, shops: Shop[] } }) {
  const { user } = useAuth();
  const { settings: bootstrapSettings } = useAppBootstrap();
  const searchParams = useSearchParams();
  const activeTab = (searchParams.get('tab') as Tab) || 'dashboard';

  const { branch, shops } = initialData;

  const appSettings = { theme_control: bootstrapSettings.theme_control };

  const role = user?.companyRoles.find((r) => r.branch_id === branchId);
  const companyRole = branch && user?.companyRoles.find(
    (r) => r.company_id === branch.company_id && r.branch_id === null
  )?.role;
  const isCompanyAdmin = !!branch && (user?.company_id === branch.company_id || companyRole === 'ADMIN');
  const isAdmin = role?.role === 'ADMIN' || isCompanyAdmin;
  const canSeeEmployees = role?.role === 'ADMIN' || companyRole === 'ADMIN';



  if (!branch) return <div className="text-center py-20 text-muted-foreground">Oddział nie znaleziony</div>;

  return (
    <div className="flex flex-col gap-6">
      {activeTab === 'dashboard' && (
        <BranchDashboardView branchId={branchId} />
      )}

      {activeTab === 'warehouse' && (
        <WarehouseView ownerType="BRANCH" ownerId={branchId} branchId={branchId} companyId={branch.company_id} isShop={false} canEdit={isAdmin} />
      )}

      {activeTab === 'shops' && (
        <BranchShopsTab branchId={branchId} shops={shops} />
      )}

      {activeTab === 'orders' && (
        <OrdersView branchId={branchId} isBranchUser={true} isShopUser={false} dimReceived />
      )}

      {activeTab === 'employees' && canSeeEmployees && (
        <EmployeesView branchId={branchId} companyId={branch.company_id} isAdmin={isAdmin} isCompanyAdmin={isCompanyAdmin} />
      )}

      {activeTab === 'funerals' && (
        <FuneralsView branchId={branchId} companyId={branch.company_id} isAdmin={isAdmin} />
      )}

      {activeTab === 'cremations' && (
        <CremationsView branchId={branchId} companyId={branch.company_id} isAdmin={isAdmin} />
      )}

      {activeTab === 'payroll' && (
        <PayrollDashboard branchId={branchId} companyId={branch.company_id} shopId={null} isAdmin={isAdmin} />
      )}

      {activeTab === 'settings' && (
        <BranchSettingsTab
          branch={branch}
          branchId={branchId}
          isAdmin={isAdmin}
          themeControl={appSettings.theme_control}
          onBranchUpdated={() => {}}
        />
      )}
    </div>
  );
}
