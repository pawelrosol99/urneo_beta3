'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '@/contexts/AuthContext';
import { useAppBootstrap } from '@/contexts/AppBootstrapContext';
import { TabPanelLoading } from '@/components/layout/TabPanelLoading';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Input';
import { Store, Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { getShopWithUsersAction, updateShopUserRoleAction } from '@/modules/shops/shops.actions';
import { searchUserByEmailAction } from '@/modules/users/users.actions';
import type { Shop, ShopRole } from '@/types';
import { ShopInfoTab } from './tabs/ShopInfoTab';
import { ShopSettingsTab } from './tabs/ShopSettingsTab';

const WarehouseView = dynamic(
  () => import('@/components/warehouse/WarehouseView').then((m) => ({ default: m.WarehouseView })),
  { loading: TabPanelLoading }
);
const OrdersView = dynamic(
  () => import('@/components/orders/OrdersView').then((m) => ({ default: m.OrdersView })),
  { loading: TabPanelLoading }
);
const PayrollDashboard = dynamic(
  () => import('@/components/payroll/PayrollDashboard').then((m) => ({ default: m.PayrollDashboard })),
  { loading: TabPanelLoading }
);
interface ShopRoleEntry {
  id: string;
  user_id: string;
  role: ShopRole;
  user: { id: string; user_number: string; first_name: string; last_name: string; email: string; photo_url?: string };
}

export function ShopPanelClient({ shopId }: { shopId: string }) {
  const { user } = useAuth();
  const { settings: bootstrapSettings } = useAppBootstrap();
  const searchParams = useSearchParams();
  const activeTab = (searchParams.get('tab') as 'info' | 'warehouse' | 'orders' | 'payroll' | 'settings') || 'info';

  const [shop, setShop] = useState<Shop | null>(null);
  const [roles, setRoles] = useState<ShopRoleEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const appSettings = { theme_control: bootstrapSettings.theme_control };
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({ email: '', role: 'WORKER' as ShopRole });
  const [searchResult, setSearchResult] = useState<{ id: string; first_name: string; last_name: string; email: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const isAdmin = user?.shopRoles.some((r) => r.shop_id === shopId && r.role === 'ADMIN') ?? false;

  const load = useCallback(async () => {
    try {
      const data = await getShopWithUsersAction(shopId);
      setShop(data.shop);
      setRoles(data.roles);
    } catch (err: any  ) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => { load(); }, [load]);

  async function searchUser() {
    setFormError('');
    try {
      const data = await searchUserByEmailAction(assignForm.email);
      setSearchResult(data.user);
    } catch (err: any  ) {
      setFormError('Nie znaleziono użytkownika');
      setSearchResult(null);
    }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!searchResult) return;
    setSaving(true);
    try {
      await updateShopUserRoleAction(shopId, searchResult.id, assignForm.role);
      await load();
      setAssignOpen(false);
      setSearchResult(null);
    } catch (err: any  ) {
      setFormError(err.message || 'Błąd');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!shop) return <div className="text-center py-20 text-muted-foreground">Sklep nie znaleziony</div>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-950 flex items-center justify-center">
            <Store className="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">{shop.name}</h1>
            <p className="text-muted-foreground text-sm">{shop.shop_number}</p>
          </div>
        </div>
        <Badge variant="green">SKLEP</Badge>
      </div>

      {activeTab === 'info' && <ShopInfoTab shop={shop} roles={roles} isAdmin={isAdmin} onOpenAssign={() => setAssignOpen(true)} />}

      {activeTab === 'warehouse' && (
        <WarehouseView ownerType="SHOP" ownerId={shopId} shopId={shopId} isShop={true} canEdit={isAdmin} />
      )}

      {activeTab === 'orders' && (
        <OrdersView shopId={shopId} isShopUser={true} isBranchUser={false} />
      )}

      {activeTab === 'payroll' && (
        <PayrollDashboard branchId={null} companyId={null} shopId={shopId} isAdmin={isAdmin} />
      )}

      {activeTab === 'settings' && <ShopSettingsTab shop={shop} shopId={shopId} isAdmin={isAdmin} themeControl={appSettings.theme_control} />}

      <Modal open={assignOpen} onClose={() => { setAssignOpen(false); setSearchResult(null); }} title="Dodaj pracownika">
        <form onSubmit={handleAssign} className="flex flex-col gap-4">
          {formError && <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm">{formError}</div>}
          <div className="flex gap-2 items-end">
            <Input label="E-mail użytkownika" type="email" value={assignForm.email} onChange={(e) => setAssignForm((f) => ({ ...f, email: e.target.value }))} className="flex-1" />
            <Button type="button" variant="ghost" onClick={searchUser}><Search className="w-4 h-4" /></Button>
          </div>
          {searchResult && (
            <div className="p-3 rounded-xl bg-muted/50 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-semibold">
                {searchResult.first_name[0]}{searchResult.last_name[0]}
              </div>
              <p className="text-sm">{searchResult.first_name} {searchResult.last_name}</p>
            </div>
          )}
          <Select label="Rola" value={assignForm.role} onChange={(e) => setAssignForm((f) => ({ ...f, role: e.target.value as ShopRole }))} options={[{ value: 'WORKER', label: 'Pracownik' }, { value: 'ADMIN', label: 'Admin' }]} />
          <div className="flex gap-3">
            <Button type="submit" loading={saving} fullWidth disabled={!searchResult}>Przypisz</Button>
            <Button type="button" variant="ghost" onClick={() => setAssignOpen(false)}>Anuluj</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
