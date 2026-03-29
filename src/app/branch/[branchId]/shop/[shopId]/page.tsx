'use client';

import { useEffect, useState, use } from 'react';
import { WarehouseView } from '@/components/warehouse/WarehouseView';
import { useShopCartHandler } from '@/components/shops/ShopCartHandler';
import { Button } from '@/components/ui/Button';
import { Store, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { Shop } from '@/types';

export default function BranchShopWarehousePage({ params }: { params: Promise<{ branchId: string; shopId: string }> }) {
  const { branchId, shopId } = use(params);
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const { addToCart, ConflictModal } = useShopCartHandler(branchId, shopId);

  useEffect(() => {
    let mounted = true;
    async function fetchShop() {
      try {
        const res = await fetch(`/api/shops/${shopId}`);
        if (res.ok) {
          const d = await res.json();
          if (mounted) setShop(d.shop);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchShop();
    return () => { mounted = false; };
  }, [shopId]);

  function handleAddToCart(productId: string) {
    addToCart(productId);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!shop) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Link href={`/branch/${branchId}?tab=shops`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" />
            Powrót
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-green-50 dark:bg-green-950 flex items-center justify-center">
            <Store className="w-4 h-4 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">{shop.name}</h1>
            <p className="text-sm text-muted-foreground">{shop.shop_number} · Magazyn</p>
          </div>
        </div>
      </div>

      <WarehouseView
        ownerType="SHOP"
        ownerId={shopId}
        shopId={shopId}
        isShop={true}
        canEdit={false}
        onAddToCart={handleAddToCart}
      />

      <ConflictModal />
    </div>
  );
}
