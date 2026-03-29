'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { TabPanelLoading } from '@/components/layout/TabPanelLoading';
import { Store } from 'lucide-react';
import type { Shop } from '@/types';
import { getActiveAdvertisementCarouselAction, type AdCarouselItem } from '@/modules/advertisements/advertisements.actions';

const BranchShopSubView = dynamic(
  () => import('@/components/shops/BranchShopSubView').then((m) => ({ default: m.BranchShopSubView })),
  { loading: TabPanelLoading }
);

const BranchAdCarousel = dynamic(
  () => import('@/components/shops/BranchAdCarousel').then((m) => ({ default: m.BranchAdCarousel })),
  { loading: TabPanelLoading }
);

export function BranchShopsTab({
  branchId,
  shops,
}: {
  branchId: string;
  shops: Shop[];
}) {
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [adItems, setAdItems] = useState<AdCarouselItem[]>([]);
  const [adLoading, setAdLoading] = useState(true);

  /** Wszystkie aktywne kampanie globalnie — karta nie zależy od wybranego sklepu. */
  useEffect(() => {
    let cancelled = false;
    getActiveAdvertisementCarouselAction()
      .then((rows) => {
        if (!cancelled) setAdItems(rows);
      })
      .catch(() => {
        if (!cancelled) setAdItems([]);
      })
      .finally(() => {
        if (!cancelled) setAdLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resolvedShopId = useMemo(() => {
    if (shops.length === 0) return null;
    if (selectedShopId && shops.some((s) => s.id === selectedShopId)) return selectedShopId;
    return shops[0].id;
  }, [shops, selectedShopId]);

  const selectedShop = resolvedShopId ? shops.find((s) => s.id === resolvedShopId) : undefined;

  return (
    <div className="flex flex-col gap-5 urneo-page-enter">
      <BranchAdCarousel items={adItems} loading={adLoading} />

      <div className="flex items-center gap-2 flex-wrap border-t border-border/60 pt-4">
        <h2 className="text-sm font-semibold text-foreground">Sklepy oddziału</h2>
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
          {shops.length}
        </span>
      </div>

      {shops.length === 0 && (
        <div className="text-center py-16 bg-card rounded-2xl text-muted-foreground border border-border">
          <Store className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Brak sklepów na platformie</p>
        </div>
      )}

      {shops.length > 0 && (
        <>
          <div
            className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
            role="tablist"
            aria-label="Lista sklepów"
          >
            {shops.map((shop) => {
              const active = shop.id === resolvedShopId;
              return (
                <button
                  key={shop.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedShopId(shop.id)}
                  className={[
                    'shrink-0 flex flex-col items-center gap-1.5 min-w-[4.5rem] px-2 py-2 rounded-xl border transition-all',
                    active
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-border bg-card hover:border-primary/25 hover:bg-muted/40',
                  ].join(' ')}
                  style={active ? { boxShadow: 'var(--shadow-card)' } : undefined}
                >
                  <div
                    className={[
                      'w-11 h-11 rounded-xl flex items-center justify-center',
                      active ? 'bg-green-500/15 border border-green-500/25' : 'bg-green-500/10 border border-transparent',
                    ].join(' ')}
                  >
                    <Store className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <span className="text-[10px] font-medium text-foreground text-center line-clamp-2 max-w-[5.5rem] leading-tight">
                    {shop.name}
                  </span>
                  <span className="text-[9px] text-muted-foreground tabular-nums">{shop.shop_number}</span>
                </button>
              );
            })}
          </div>

          {selectedShop && (
            <BranchShopSubView branchId={branchId} shop={selectedShop} embedded />
          )}
        </>
      )}
    </div>
  );
}
