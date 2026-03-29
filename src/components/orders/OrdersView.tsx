'use client';

import { useEffect, useState, useCallback } from 'react';
import { getOrdersAction } from '@/modules/orders/orders.actions';
import { OrderCard } from './OrderCard';
import { ShoppingCart, ChevronDown } from 'lucide-react';
import type { Order, OrderStatus } from '@/types';
import { runDeduped } from '@/lib/inflight-promise';

function fetchOrdersListDeduped(
  branchId: string | undefined,
  shopId: string | undefined,
  status: OrderStatus | 'ALL',
  page: number,
  pageSize: number
): Promise<{ data: Order[]; total: number }> {
  const key = `${branchId ?? ''}\t${shopId ?? ''}\t${status}\t${page}\t${pageSize}`;
  return runDeduped('orders-list', key, async () => {
    const res = await getOrdersAction({
      branch_id: branchId,
      shop_id: shopId,
      status: status === 'ALL' ? undefined : status,
      page,
      pageSize,
    });
    return { data: (res.data as unknown as Order[]) ?? [], total: res.total ?? 0 };
  });
}

interface OrdersViewProps {
  branchId?: string;
  shopId?: string;
  isShopUser?: boolean;
  isBranchUser?: boolean;
  dimReceived?: boolean;
  onCountChange?: (waitingCount: number) => void;
}

const STATUS_FILTERS: { label: string; value: OrderStatus | 'ALL' }[] = [
  { label: 'Wszystkie', value: 'ALL' },
  { label: 'Oczekujące', value: 'WAITING' },
  { label: 'Potwierdzone', value: 'IN_PREPARATION' },
  { label: 'Wysłane', value: 'SENT' },
  { label: 'Odebrane', value: 'RECEIVED' },
  { label: 'Anulowane', value: 'CANCELLED' },
];

const RECEIVED_VISIBLE_LIMIT = 3;

export function OrdersView({ branchId, shopId, isShopUser, isBranchUser, dimReceived, onCountChange }: OrdersViewProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [showAllReceived, setShowAllReceived] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 30;

  const load = useCallback(async () => {
    try {
      const rows = await fetchOrdersListDeduped(branchId, shopId, statusFilter, page, pageSize);
      setOrders(rows.data);
      setTotal(rows.total);
      const waiting = rows.data.filter((o) => o.status === 'WAITING').length;
      onCountChange?.(waiting);
    } catch (err: any  ) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [branchId, shopId, statusFilter, page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);
  // Reset expand state when filter changes
  useEffect(() => { setShowAllReceived(false); setPage(1); }, [statusFilter]);

  const activeOrders = orders
    .filter((o) => o.status !== 'RECEIVED')
    .sort((a, b) => new Date(b.ordered_at).getTime() - new Date(a.ordered_at).getTime());

  const receivedOrders = orders
    .filter((o) => o.status === 'RECEIVED')
    .sort((a, b) => new Date(b.ordered_at).getTime() - new Date(a.ordered_at).getTime());

  const visibleReceived = showAllReceived ? receivedOrders : receivedOrders.slice(0, RECEIVED_VISIBLE_LIMIT);
  const hiddenReceivedCount = receivedOrders.length - RECEIVED_VISIBLE_LIMIT;

  const isEmpty = activeOrders.length === 0 && receivedOrders.length === 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Status filter tabs */}
      <div className="flex gap-1 bg-card rounded-xl p-1 shadow-sm overflow-x-auto border border-border">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={[
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
              statusFilter === f.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            ].join(' ')}
          >
            {f.label}
          </button>
        ))}
      </div>
      {total > pageSize && (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="px-2.5 py-1 rounded-lg border border-border text-xs text-muted-foreground disabled:opacity-50"
          >
            Poprzednia
          </button>
          <span className="text-xs text-muted-foreground">
            Strona {page} / {Math.max(1, Math.ceil(total / pageSize))}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= Math.ceil(total / pageSize)}
            className="px-2.5 py-1 rounded-lg border border-border text-xs text-muted-foreground disabled:opacity-50"
          >
            Następna
          </button>
        </div>
      )}

      {isEmpty && (
        <div className="text-center py-16 bg-card rounded-2xl border border-border text-muted-foreground">
          <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">Brak zamówień</p>
        </div>
      )}

      {/* Active orders (non-received) */}
      {activeOrders.length > 0 && (
        <div className="flex flex-col gap-3">
          {activeOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              isShopUser={isShopUser}
              isBranchUser={isBranchUser}
              onUpdated={load}
            />
          ))}
        </div>
      )}

      {/* Received orders — dimmed, at the bottom */}
      {receivedOrders.length > 0 && (
        <div className="flex flex-col gap-2">
          {/* Divider label */}
          {activeOrders.length > 0 && (
            <div className="flex items-center gap-3 my-1">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wide">Odebrane</span>
              <div className="h-px flex-1 bg-border" />
            </div>
          )}

          <div className="flex flex-col gap-2">
            {visibleReceived.map((order) => (
              <div
                key={order.id}
                className={dimReceived !== false ? 'opacity-60' : ''}
              >
                <OrderCard
                  order={order}
                  isShopUser={isShopUser}
                  isBranchUser={isBranchUser}
                  onUpdated={load}
                />
              </div>
            ))}
          </div>

          {/* Expand / collapse older received orders */}
          {!showAllReceived && hiddenReceivedCount > 0 && (
            <button
              onClick={() => setShowAllReceived(true)}
              className="flex items-center justify-center gap-1.5 py-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronDown className="w-4 h-4" />
              Pokaż wcześniejsze zamówienia ({hiddenReceivedCount})
            </button>
          )}
          {showAllReceived && hiddenReceivedCount > 0 && (
            <button
              onClick={() => setShowAllReceived(false)}
              className="flex items-center justify-center gap-1.5 py-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronDown className="w-4 h-4 rotate-180" />
              Zwiń wcześniejsze
            </button>
          )}
        </div>
      )}
    </div>
  );
}
