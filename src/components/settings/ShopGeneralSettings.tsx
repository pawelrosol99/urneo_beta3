'use client';

import type { Shop } from '@/types';
import { BillingCycleSettings } from './BillingCycleSettings';
import { updateShopBillingCycleDayAction } from '@/modules/shops/shops.actions';

interface Props {
  shop: Shop;
  isAdmin: boolean;
}

export function ShopGeneralSettings({ shop, isAdmin }: Props) {
  return (
    <div className="flex flex-col gap-8">
      {/* Sekcja 0: Okres rozliczeniowy */}
      <BillingCycleSettings
        entityId={shop.id}
        initialDay={shop.billing_cycle_start_day}
        entityType="SHOP"
        isAdmin={isAdmin}
        onUpdateAction={updateShopBillingCycleDayAction}
      />
    </div>
  );
}
