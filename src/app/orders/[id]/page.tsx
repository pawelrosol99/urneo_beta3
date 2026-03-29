'use client';

import { useEffect, useState, use } from 'react';
import { getOrderAction } from '@/modules/orders/orders.actions';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { OrderStatusBadge } from '@/components/ui/Badge';
import { formatDatePL, formatTimePL, formatDateTimePL, formatPLN } from '@/lib/format';
import {
  Package, Truck, Building2, CreditCard, Banknote,
  CircleDollarSign, History, Clock,
  ArrowLeft, MapPin, Phone, Lock, Loader2,
} from 'lucide-react';
import type { Order, OrderStatusHistoryEntry } from '@/types';

const STATUS_LABELS: Record<string, string> = {
  WAITING: 'Oczekujące',
  IN_PREPARATION: 'Potwierdzone',
  SENT: 'Wysłane',
  RECEIVED: 'Odebrane',
  CANCELLED: 'Anulowane',
};

const DELIVERY_LABELS: Record<string, string> = {
  COURIER: 'Kurier',
  DIRECT: 'Dostawa bezpośrednia',
};

const PAYMENT_LABELS: Record<string, string> = {
  CASH: 'Gotówka',
  TRANSFER: 'Przelew',
};

function formatHistoryLabel(status: string): string {
  if (status.startsWith('PAYMENT:')) {
    const v = status.replace('PAYMENT:', '');
    return v === 'PAID' ? 'Płatność: Opłacone' : 'Płatność: Nieopłacone';
  }
  return STATUS_LABELS[status] || status;
}

function DataBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground/60 font-medium mb-1">{label}</p>
      {children}
    </div>
  );
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace(`/login?redirect=/orders/${id}`); return; }

    getOrderAction(id)
      .then((data) => setOrder(data))
      .catch((err: unknown) => {
        const error = err as Error;
        if (error.message === 'Not found') setError('Zamówienie nie istnieje.');
        else if (error.message === 'Brak dostępu do tego zamówienia') setError('Nie masz dostępu do tego zamówienia.');
        else setError('Błąd podczas ładowania zamówienia.');
      })
      .finally(() => setLoading(false));
  }, [id, user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="bg-card border border-border rounded-2xl p-8 max-w-sm w-full text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-7 h-7 text-destructive" />
          </div>
          <h2 className="text-base font-semibold text-foreground mb-1">Brak dostępu</h2>
          <p className="text-sm text-muted-foreground mb-5">{error}</p>
          <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mx-auto">
            <ArrowLeft className="w-4 h-4" />
            Wróć
          </button>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const items = order.items || [];
  const totalValue = items.reduce((s, i) => s + i.sale_price_snapshot * i.quantity, 0);
  const history: OrderStatusHistoryEntry[] = order.status_history
    ? [...order.status_history].sort((a, b) => new Date(a.changed_at).getTime() - new Date(b.changed_at).getTime())
    : [];

  const PayIcon = order.payment_method === 'TRANSFER' ? CreditCard
    : order.payment_method === 'CASH' ? Banknote
    : CircleDollarSign;
  const payColor = order.payment_status === 'PAID' ? 'text-green-500' : 'text-amber-500';
  const payLabel = order.payment_status === 'PAID' ? 'Opłacone' : 'Nieopłacone';

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Wróć
        </button>

        {/* Header card */}
        <div className="bg-card border border-border rounded-2xl p-5 mb-4 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                <Package className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">{order.order_number}</h1>
                <p className="text-sm text-muted-foreground">{formatDateTimePL(order.ordered_at)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold text-foreground">{formatPLN(totalValue)}</span>
              <OrderStatusBadge status={order.status} />
            </div>
          </div>

          <div className="flex items-center gap-6 pt-4 border-t border-border text-sm">
            <DataBlock label="Dostawa">
              <div className="flex items-center gap-1.5 text-xs text-foreground">
                {order.delivery_method === 'COURIER'
                  ? <Truck className="w-3.5 h-3.5 text-muted-foreground" />
                  : <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                }
                {DELIVERY_LABELS[order.delivery_method || ''] || order.delivery_method || '—'}
              </div>
            </DataBlock>

            {order.payment_method && (
              <DataBlock label="Płatność">
                <div className={`flex items-center gap-1.5 text-xs font-medium ${payColor}`}>
                  <PayIcon className="w-3.5 h-3.5" />
                  {PAYMENT_LABELS[order.payment_method] || order.payment_method}
                  <span className="font-normal text-muted-foreground">· {payLabel}</span>
                </div>
              </DataBlock>
            )}
          </div>
        </div>

        {/* Shop + Branch + Person */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="bg-card border border-border rounded-2xl p-4">
            <DataBlock label="Sklep">
              <p className="text-sm font-semibold text-foreground leading-snug">
                {order.shop?.name}
                {order.shop?.shop_number && (
                  <span className="ml-1.5 text-xs text-muted-foreground font-normal">{order.shop.shop_number}</span>
                )}
              </p>
              {order.shop?.nip && <p className="text-xs text-muted-foreground mt-0.5">NIP: {order.shop.nip}</p>}
              {order.shop?.street && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 shrink-0" />
                  {order.shop.street}, {order.shop.city}
                </p>
              )}
              {order.shop?.phone && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Phone className="w-3 h-3 shrink-0" />
                  {order.shop.phone}
                </p>
              )}
            </DataBlock>
          </div>

          <div className="bg-card border border-border rounded-2xl p-4">
            <DataBlock label="Oddział">
              <p className="text-sm font-semibold text-foreground leading-snug">
                {order.branch?.name}
                {order.branch?.branch_number && (
                  <span className="ml-1.5 text-xs text-muted-foreground font-normal">{order.branch.branch_number}</span>
                )}
              </p>
              {order.branch?.street && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 shrink-0" />
                  {order.branch.street}, {order.branch.city}
                </p>
              )}
              {order.branch?.phone && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Phone className="w-3 h-3 shrink-0" />
                  {order.branch.phone}
                </p>
              )}
            </DataBlock>
          </div>

          <div className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3">
            <DataBlock label="Zamawiający">
              <p className="text-sm font-semibold text-foreground">{order.user?.first_name} {order.user?.last_name}</p>
              {order.user?.user_number && <p className="text-xs text-muted-foreground">{order.user.user_number}</p>}
            </DataBlock>
            <DataBlock label="Data zamówienia">
              <p className="text-xs text-foreground">{formatDateTimePL(order.ordered_at)}</p>
            </DataBlock>
            {order.received_at && (
              <DataBlock label="Odebrano">
                <p className="text-xs text-foreground">{formatDateTimePL(order.received_at)}</p>
                {order.received_by_user && (
                  <p className="text-xs text-muted-foreground">
                    {order.received_by_user.first_name} {order.received_by_user.last_name}
                  </p>
                )}
              </DataBlock>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden mb-4 shadow-sm">
          <div className="px-5 py-3 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Pozycje zamówienia</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">Produkt</th>
                <th className="text-right text-xs font-medium text-muted-foreground px-5 py-3">Ilość</th>
                <th className="text-right text-xs font-medium text-muted-foreground px-5 py-3">Cena</th>
                <th className="text-right text-xs font-medium text-muted-foreground px-5 py-3">Wartość</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-border last:border-none">
                  <td className="px-5 py-3">
                    <p className="text-foreground font-medium">{item.product_name_snapshot}</p>
                    <p className="text-xs text-muted-foreground">{item.product_number_snapshot}</p>
                  </td>
                  <td className="px-5 py-3 text-right text-foreground">{item.quantity} szt.</td>
                  <td className="px-5 py-3 text-right text-muted-foreground">{formatPLN(item.sale_price_snapshot)}</td>
                  <td className="px-5 py-3 text-right font-semibold text-foreground">
                    {formatPLN(item.sale_price_snapshot * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-muted/30">
                <td colSpan={3} className="px-5 py-3 text-right text-sm text-muted-foreground font-medium">Razem:</td>
                <td className="px-5 py-3 text-right font-bold text-foreground text-base">{formatPLN(totalValue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Status history */}
        {history.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <History className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground">Historia zmian</h2>
            </div>
            <div className="flex flex-col gap-2">
              {history.map((entry, i) => {
                const isPaymentChange = entry.to_status.startsWith('PAYMENT:');
                return (
                  <div key={entry.id} className="flex items-start gap-3">
                    <div className="flex flex-col items-center shrink-0 mt-1">
                      <div className={`w-2 h-2 rounded-full ${i === history.length - 1 ? 'bg-primary' : isPaymentChange ? 'bg-blue-400' : 'bg-border'}`} />
                      {i < history.length - 1 && <div className="w-px flex-1 min-h-4 bg-border mt-1" />}
                    </div>
                    <div className="flex-1 pb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-sm font-medium ${isPaymentChange ? 'text-blue-500' : 'text-foreground'}`}>
                          {formatHistoryLabel(entry.to_status)}
                        </span>
                        {entry.from_status && !isPaymentChange && (
                          <span className="text-xs text-muted-foreground">
                            (z: {formatHistoryLabel(entry.from_status)})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>{formatDatePL(entry.changed_at)}, {formatTimePL(entry.changed_at)}</span>
                        {entry.user_name && <span>· {entry.user_name}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
