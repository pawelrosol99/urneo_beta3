'use client';

import { useState } from 'react';
import { updateOrderStatusAction } from '@/modules/orders/orders.actions';
import { toast } from 'sonner';
import { X, Package, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface OrderItem {
  id: string;
  product_id: string | null;
  product_name_snapshot: string;
  product_number_snapshot: string | null;
  quantity: number;
  sale_price_snapshot: number;
  shop_stock?: number;
}

interface Order {
  id: string;
  order_number: string;
  items?: OrderItem[];
  shop?: { name: string; shop_number: string };
  branch?: { name: string };
}

interface ConfirmOrderModalProps {
  order: Order;
  onClose: () => void;
  onConfirmed: () => void;
}

export function ConfirmOrderModal({ order, onClose, onConfirmed }: ConfirmOrderModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const hasStockIssue = (order.items || []).some((item) => (item.shop_stock ?? 0) < item.quantity);

  async function confirm() {
    setLoading(true);
    setError('');
    try {
      await updateOrderStatusAction(order.id, 'confirm');
      toast.success('Zamówienie potwierdzone – towar zarezerwowany');
      onConfirmed();
    } catch (err: any  ) {
      setError(err.message || 'Błąd potwierdzania zamówienia');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
          <div>
            <h2 className="font-semibold text-foreground text-lg">Potwierdź zamówienie</h2>
            <p className="text-sm text-muted-foreground">{order.order_number}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-muted transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Shop/Branch info */}
        {(order.shop || order.branch) && (
          <div className="px-6 py-3 bg-muted/30 border-b border-border shrink-0 flex gap-6">
            {order.shop && (
              <div>
                <p className="text-xs text-muted-foreground">Sklep</p>
                <p className="text-sm font-medium text-foreground">{order.shop.name} <span className="text-muted-foreground font-normal">({order.shop.shop_number})</span></p>
              </div>
            )}
            {order.branch && (
              <div>
                <p className="text-xs text-muted-foreground">Oddział</p>
                <p className="text-sm font-medium text-foreground">{order.branch.name}</p>
              </div>
            )}
          </div>
        )}

        {/* Stock warning */}
        {hasStockIssue && (
          <div className="mx-6 mt-4 flex items-start gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 shrink-0">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
            <p className="text-xs text-destructive">Niektóre produkty mają niewystarczający stan magazynowy. Upewnij się przed potwierdzeniem.</p>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <p className="text-xs font-medium text-foreground mb-3">Produkty do rezerwacji</p>
          <div className="flex flex-col gap-2">
            {(order.items || []).map((item) => {
              const sufficient = (item.shop_stock ?? 0) >= item.quantity;
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border ${sufficient ? 'border-border' : 'border-destructive/40 bg-destructive/5'}`}
                >
                  <Package className={`w-4 h-4 shrink-0 ${sufficient ? 'text-muted-foreground' : 'text-destructive'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.product_name_snapshot}</p>
                    <p className="text-xs text-muted-foreground">{item.product_number_snapshot}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-foreground">{item.quantity} szt.</p>
                    <p className={`text-xs ${sufficient ? 'text-muted-foreground' : 'text-destructive font-medium'}`}>
                      Stan: {item.shop_stock} szt.
                    </p>
                  </div>
                  {sufficient
                    ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    : <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
                  }
                </div>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground mt-4">
            Po potwierdzeniu zamówione produkty zostaną odjęte ze stanu magazynowego sklepu (rezerwacja).
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border shrink-0">
          {error && <p className="text-xs text-destructive mb-2">{error}</p>}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
            >
              Anuluj
            </button>
            <button
              onClick={confirm}
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Potwierdzanie...' : 'Potwierdź zamówienie'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
