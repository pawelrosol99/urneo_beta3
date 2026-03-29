'use client';

import { useState } from 'react';
import { receiveOrderAction } from '@/modules/orders/orders.actions';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { CheckCircle, Circle, AlertTriangle, Package } from 'lucide-react';
import type { Order } from '@/types';

interface ReceiveOrderModalProps {
  order: Order;
  open: boolean;
  onClose: () => void;
  onReceived: () => void;
}

export function ReceiveOrderModal({ order, open, onClose, onReceived }: ReceiveOrderModalProps) {
  const [verifiedItems, setVerifiedItems] = useState<Set<string>>(new Set());
  const [receiving, setReceiving] = useState(false);
  const [showWarning, setShowWarning] = useState(false);

  const items = order.items || [];
  const noneVerified = verifiedItems.size === 0;
  const totalQty = items.reduce((s, i) => s + i.quantity, 0);
  const totalValue = items.reduce((s, i) => s + i.sale_price_snapshot * i.quantity, 0);

  function toggleVerify(id: string) {
    setVerifiedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setShowWarning(false);
  }

  async function doReceive() {
    setReceiving(true);
    try {
      await receiveOrderAction(order.id);
      toast.success('Towar odebrany – dodano do magazynu oddziału');
      onReceived();
      onClose();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd odbioru towaru');
    } finally {
      setReceiving(false);
      setShowWarning(false);
    }
  }

  async function handleReceive() {
    if (noneVerified) {
      setShowWarning(true);
    } else {
      await doReceive();
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Odbiór towaru" size="xl">
      <div className="flex flex-col gap-5">
        {/* Header info */}
        <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-muted/50">
          <div>
            <p className="text-xs text-muted-foreground">Numer zamówienia</p>
            <p className="text-sm font-semibold mt-0.5">{order.order_number}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Data zamówienia</p>
            <p className="text-sm font-semibold mt-0.5">{new Date(order.ordered_at).toLocaleString('pl-PL')}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Sklep</p>
            <p className="text-sm font-semibold mt-0.5">{order.shop?.name}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Oddział</p>
            <p className="text-sm font-semibold mt-0.5">{order.branch?.name}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Zamawiający</p>
            <p className="text-sm font-semibold mt-0.5">{order.user?.first_name} {order.user?.last_name}</p>
          </div>
        </div>

        {/* Items */}
        <div>
          <p className="text-sm font-medium text-foreground mb-3">
            Produkty ({items.length}) — zaznacz sprawdzone podczas odbioru
          </p>
          <div className="flex flex-col gap-2">
            {items.map((item) => {
              const verified = verifiedItems.has(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => toggleVerify(item.id)}
                  className={[
                    'flex items-center justify-between p-3 rounded-xl border-2 cursor-pointer transition-all',
                    verified
                      ? 'border-green-300 bg-green-50/70 dark:border-green-700 dark:bg-green-950/50'
                      : 'border-border bg-card hover:bg-muted/30',
                  ].join(' ')}
                >
                  <div className="flex items-center gap-3">
                    {verified
                      ? <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
                      : <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0" />
                    }
                    <div>
                      <p className={['text-sm font-medium', verified ? 'text-green-700 dark:text-green-300' : 'text-foreground'].join(' ')}>
                        {item.product_name_snapshot}
                      </p>
                      <p className="text-xs text-muted-foreground">{item.product_number_snapshot}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-foreground">{item.quantity} szt.</p>
                    <p className="text-xs text-muted-foreground">{(item.sale_price_snapshot * item.quantity).toFixed(2)} zł</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Summary */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-surface-inverse text-background">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" />
            <span className="text-sm">Podsumowanie</span>
          </div>
          <div className="text-right">
            <p className="font-bold">{totalValue.toFixed(2)} zł</p>
            <p className="text-xs opacity-60">{totalQty} szt. łącznie</p>
          </div>
        </div>

        {/* Warning — shown only when NONE verified */}
        {showWarning && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800">
            <AlertTriangle className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-orange-800 dark:text-orange-200">Żaden produkt nie został sprawdzony</p>
              <p className="text-xs text-orange-600 dark:text-orange-400 mt-0.5">
                Czy na pewno chcesz odebrać zamówienie bez sprawdzenia towaru?
                Produkty zostaną dodane do magazynu oddziału.
              </p>
              <div className="flex gap-2 mt-3">
                <Button size="sm" variant="danger" onClick={doReceive} loading={receiving}>Tak, odbierz</Button>
                <Button size="sm" variant="ghost" onClick={() => setShowWarning(false)}>Sprawdź jeszcze raz</Button>
              </div>
            </div>
          </div>
        )}

        {!showWarning && (
          <div className="flex gap-3">
            <Button fullWidth size="lg" onClick={handleReceive} loading={receiving}>
              <CheckCircle className="w-4 h-4" />
              Odbierz towar
            </Button>
            <Button variant="ghost" onClick={onClose}>Anuluj</Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
