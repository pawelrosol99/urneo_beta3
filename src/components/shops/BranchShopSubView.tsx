'use client';

import { useState } from 'react';
import { WarehouseView } from '@/components/warehouse/WarehouseView';
import { useShopCartHandler } from '@/components/shops/ShopCartHandler';
import { Button } from '@/components/ui/Button';
import { Store, ArrowLeft } from 'lucide-react';
import type { Shop } from '@/types';

interface BranchShopSubViewProps {
  branchId: string;
  shop: Shop;
  onBack?: () => void;
  /** Ukrywa nagłówek „Wróć” — nawigacja z zakładek sklepów. */
  embedded?: boolean;
}

export function BranchShopSubView({ branchId, shop, onBack, embedded }: BranchShopSubViewProps) {
  const { addToCart, ConflictModal } = useShopCartHandler(branchId, shop.id);

  function handleAddToCart(productId: string) {
    addToCart(productId);
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {!embedded && (
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" />
            Wróć do listy sklepów
          </Button>
          <div className="flex items-center gap-3 ml-2">
            <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center border border-green-500/20 shadow-sm">
              <Store className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground leading-tight">{shop.name}</h1>
              <p className="text-xs text-muted-foreground font-medium">{shop.shop_number} · Magazyn i Zamówienia</p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-card rounded-3xl border border-border shadow-sm p-4 sm:p-6 relative">
        <WarehouseView
          ownerType="SHOP"
          ownerId={shop.id}
          shopId={shop.id}
          isShop={true}
          canEdit={false}
          hideQuantity={true}
          onAddToCart={handleAddToCart}
        />
      </div>

      <ConflictModal />
    </div>
  );
}
