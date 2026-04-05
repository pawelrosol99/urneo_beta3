'use client';

import { useState } from 'react';
import { getOrderAction, updateOrderStatusAction } from '@/modules/orders/orders.actions';
import { toast } from 'sonner';
import { OrderStatusBadge } from '@/components/ui/Badge';
import { ReceiveOrderModal } from './ReceiveOrderModal';
import { ConfirmOrderModal } from './ConfirmOrderModal';
import { formatDatePL, formatTimePL, formatDateTimePL, formatPLN } from '@/lib/format';
import {
  Package, ChevronDown, Truck, Building2, Store,
  CreditCard, Banknote, CircleDollarSign,
  X, CheckCircle2, Clock, History, SendHorizontal, Link2,
  MapPin, Phone, Printer,
} from 'lucide-react';
import { GenerateDocumentModal } from '@/components/documents/GenerateDocumentModal';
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

// Card left-border accent + subtle background per status
const STATUS_CARD: Record<string, string> = {
  WAITING:        'border-l-4 border-l-amber-400 bg-amber-400/[0.07]',
  IN_PREPARATION: 'border-l-4 border-l-blue-400 bg-blue-400/[0.07]',
  SENT:           'border-l-4 border-l-orange-400 bg-orange-400/[0.07]',
  RECEIVED:       'border-l-4 border-l-green-400 bg-primary/[0.07]',
  CANCELLED:      'border-l-4 border-l-muted-foreground/30',
};

// Icon color for payment status
function paymentIconColor(payStatus: string | null | undefined): string {
  return payStatus === 'PAID' ? 'text-primary' : 'text-amber-500';
}

function formatHistoryLabel(status: string): string {
  if (status.startsWith('PAYMENT:')) {
    const v = status.replace('PAYMENT:', '');
    return v === 'PAID' ? 'Płatność: Opłacone' : 'Płatność: Nieopłacone';
  }
  return STATUS_LABELS[status] || status;
}

interface OrderCardProps {
  order: Order;
  isShopUser?: boolean;
  isBranchUser?: boolean;
  onUpdated: () => void;
}

function DataBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground/60 font-medium mb-1">{label}</p>
      {children}
    </div>
  );
}

export function OrderCard({ order, isShopUser, isBranchUser, onUpdated }: OrderCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [orderDetail, setOrderDetail] = useState<Order | null>(null);
  const [docModalOpen, setDocModalOpen] = useState(false);

  const canConfirm = isShopUser && order.status === 'WAITING';
  const canSend = isShopUser && order.status === 'IN_PREPARATION';
  const canCancel = isShopUser && ['WAITING', 'IN_PREPARATION'].includes(order.status);
  const canReceive = isBranchUser && order.status === 'SENT';
  const canTogglePayment = (isShopUser || isBranchUser) && !!order.payment_method;

  async function openConfirmModal() {
    try {
      const data = await getOrderAction(order.id);
      setOrderDetail(data);
      setConfirmOpen(true);
    } catch (err) {
      console.error(err);
    }
  }

  async function sendOrder() {
    setLoading(true);
    try {
      await updateOrderStatusAction(order.id, 'send');
      toast.success('Zamówienie wysłane');
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd wysyłania zamówienia');
    }
    onUpdated();
    setLoading(false);
  }

  async function cancelOrder() {
    if (!confirm('Czy na pewno chcesz anulować zamówienie?')) return;
    setLoading(true);
    try {
      await updateOrderStatusAction(order.id, 'cancel');
      toast.success('Zamówienie anulowane');
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd anulowania zamówienia');
    }
    onUpdated();
    setLoading(false);
  }

  async function togglePayment() {
    if (!canTogglePayment) return;
    setLoading(true);
    try {
      await updateOrderStatusAction(order.id, 'toggle_payment');
      const newStatus = (order.payment_status || 'UNPAID') === 'PAID' ? 'Nieopłacone' : 'Opłacone';
      toast.success(`Status płatności zmieniony na: ${newStatus}`);
      onUpdated();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd zmiany statusu płatności');
    }
    setLoading(false);
  }

  function copyLink() {
    navigator.clipboard.writeText(`${window.location.origin}/orders/${order.id}`)
      .then(() => toast.success('Link skopiowany do schowka'));
  }

  const items = order.items || [];
  const totalValue = items.reduce((s, i) => s + i.sale_price_snapshot * i.quantity, 0);
  const history: OrderStatusHistoryEntry[] = order.status_history
    ? [...order.status_history].sort((a, b) => new Date(a.changed_at).getTime() - new Date(b.changed_at).getTime())
    : [];

  // Collapsed sub-line context: shop panel → show branch, branch panel → show shop
  const contextEntity = isShopUser
    ? (order.branch ? `${order.branch.name}, ${order.branch.city}` : null)
    : (order.shop ? `${order.shop.name}, ${order.shop.city}` : null);

  const cardStyle = STATUS_CARD[order.status] || '';

  // Payment icon
  const PayIcon = order.payment_method === 'TRANSFER' ? CreditCard : order.payment_method === 'CASH' ? Banknote : CircleDollarSign;
  const payColor = paymentIconColor(order.payment_status);
  const payLabel = order.payment_status === 'PAID' ? 'Opłacone' : 'Nieopłacone';

  return (
    <>
      <div className={`rounded-2xl shadow-sm overflow-hidden border border-border ${cardStyle}`}>
        {/* ── Collapsed header ── */}
        <div
          className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-black/[0.02] transition-colors"
          onClick={() => setExpanded((e) => !e)}
        >
          {/* Order icon */}
          <div className="w-8 h-8 rounded-xl bg-black/5 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4 text-muted-foreground" />
          </div>

          {/* Main info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-sm text-foreground">{order.order_number}</span>
              <OrderStatusBadge status={order.status} />
              <span className="text-sm font-semibold text-foreground">{formatPLN(totalValue)}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatDatePL(order.ordered_at)}, {formatTimePL(order.ordered_at)}
              {contextEntity && <> · <span className="font-medium">{contextEntity}</span></>}
            </p>
          </div>

          {/* Right: payment icon + actions + chevron */}
          <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            {/* Payment status icon — always visible if payment_method is set */}
            {order.payment_method && (
              <button
                onClick={togglePayment}
                disabled={!canTogglePayment || loading}
                title={`Płatność: ${PAYMENT_LABELS[order.payment_method] || ''} · ${payLabel} — kliknij aby zmienić`}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${canTogglePayment ? 'hover:bg-black/5 cursor-pointer' : 'cursor-default'} ${payColor}`}
              >
                <PayIcon className="w-4 h-4" />
              </button>
            )}

            {canConfirm && (
              <button
                onClick={openConfirmModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Potwierdź
              </button>
            )}
            {canSend && (
              <button
                onClick={sendOrder}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                <SendHorizontal className="w-3.5 h-3.5" />
                Wyślij
              </button>
            )}
            {canReceive && (
              <button
                onClick={() => setReceiveOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
              >
                <Truck className="w-3.5 h-3.5" />
                Odbierz towar
              </button>
            )}
            {canCancel && (
              <button
                onClick={cancelOrder}
                className="w-7 h-7 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); setDocModalOpen(true); }}
              title="Drukuj / Generuj Umowę"
              className="w-7 h-7 rounded-xl flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={copyLink}
              title="Kopiuj link"
              className="w-7 h-7 rounded-xl flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
            >
              <Link2 className="w-3.5 h-3.5" />
            </button>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </div>
        </div>

        {/* ── Expanded details ── */}
        {expanded && (
          <div className="border-t border-border/60 px-4 pb-5 bg-muted/5">
            {/* Contextual Two-Column Card Layout */}
            <div className="flex flex-col md:flex-row gap-4 pt-5 mb-6">
              
              {/* Highlighted Primary Entity (The other party of the transaction) */}
              <div className={`flex-1 rounded-2xl p-5 border shadow-sm flex flex-col ${isBranchUser ? 'bg-primary/ border-primary' : 'bg-blue-500/5 border-blue-500/20'}`}>
                <div className="flex items-center gap-2 mb-3">
                  {isBranchUser ? <Store className={`w-4 h-4 ${isBranchUser ? 'text-primary dark:text-primary' : 'text-blue-600 dark:text-blue-500'}`} /> : <Building2 className={`w-4 h-4 ${isBranchUser ? 'text-primary dark:text-primary' : 'text-blue-600 dark:text-blue-500'}`} />}
                  <h4 className={`text-[10px] font-bold uppercase tracking-wider ${isBranchUser ? 'text-primary dark:text-primary' : 'text-blue-700 dark:text-blue-500'}`}>
                    {isBranchUser ? 'Kupujesz od: Sklep' : 'Zamówienie z: Oddział'}
                  </h4>
                </div>
                
                {isBranchUser ? (
                  <div className="mt-1">
                    <p className="text-lg font-bold text-foreground mb-1">{order.shop?.name}</p>
                    {order.shop?.shop_number && <p className="text-xs text-muted-foreground mb-2">Sklep nr: {order.shop.shop_number}</p>}
                    {order.shop?.nip && <p className="text-xs text-muted-foreground mb-2">NIP: {order.shop.nip}</p>}
                    {order.shop?.street && <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-2"><MapPin className="w-3.5 h-3.5 shrink-0"/> {order.shop.street}, {order.shop.city}</p>}
                    {order.shop?.phone && <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1"><Phone className="w-3.5 h-3.5 shrink-0"/> {order.shop.phone}</p>}
                  </div>
                ) : (
                  <div className="mt-1">
                    <p className="text-lg font-bold text-foreground mb-1">{order.branch?.name}</p>
                    {order.branch?.branch_number && <p className="text-xs text-muted-foreground mb-2">Oddział nr: {order.branch.branch_number}</p>}
                    {order.branch?.street && <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-2"><MapPin className="w-3.5 h-3.5 shrink-0"/> {order.branch.street}, {order.branch.city}</p>}
                    {order.branch?.phone && <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1"><Phone className="w-3.5 h-3.5 shrink-0"/> {order.branch.phone}</p>}
                  </div>
                )}
              </div>

              {/* Order Info & Delivery Details */}
              <div className="flex-[1.2] rounded-2xl p-5 bg-card border border-border shadow-sm flex flex-col sm:flex-row gap-6">
                <div className="flex-1 flex flex-col gap-4">
                  <div>
                    <h4 className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Zamawiający</h4>
                    <p className="text-sm font-semibold text-foreground">{order.user?.first_name} {order.user?.last_name}</p>
                    {order.user?.user_number && <p className="text-xs text-muted-foreground mt-0.5">{order.user.user_number}</p>}
                  </div>
                  
                  <div>
                    <h4 className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Data złożenia</h4>
                    <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      {formatDatePL(order.ordered_at)} <span className="text-muted-foreground/50">|</span> {formatTimePL(order.ordered_at)}
                    </p>
                  </div>
                </div>
                
                <div className="w-px bg-border/60 hidden sm:block" />
                
                <div className="flex-1 flex flex-col gap-4">
                  {order.received_at ? (
                    <div>
                      <h4 className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Odebrano</h4>
                      <p className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1">
                        {formatDatePL(order.received_at)} <span className="text-muted-foreground/50">|</span> {formatTimePL(order.received_at)}
                      </p>
                      {order.received_by_user && (
                        <p className="text-xs text-muted-foreground">przez {order.received_by_user.first_name} {order.received_by_user.last_name}</p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <h4 className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Dostawa</h4>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        {order.delivery_method === 'COURIER' ? <Truck className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
                        {DELIVERY_LABELS[order.delivery_method || ''] || order.delivery_method || 'Brak danych'}
                      </div>
                    </div>
                  )}

                  {order.payment_method && (
                    <div>
                        <h4 className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5">Płatność</h4>
                        <button
                          onClick={togglePayment}
                          disabled={!canTogglePayment || loading}
                          title={`${payLabel} — kliknij aby zmienić`}
                          className={`flex items-center gap-1.5 text-xs font-bold transition-all p-1.5 -ml-1.5 rounded-lg ${payColor} ${canTogglePayment ? 'hover:bg-muted cursor-pointer' : 'cursor-default'}`}
                        >
                          <PayIcon className="w-4 h-4" />
                          {PAYMENT_LABELS[order.payment_method] || order.payment_method}
                          <span className={`px-1.5 py-0.5 ml-1 rounded text-[10px] font-bold ${order.payment_status === 'PAID' ? 'bg-primary/ text-primary' : 'bg-amber-500/10 text-amber-600'}`}>
                            {payLabel}
                          </span>
                        </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Products Table */}
            <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm mb-5">
              <div className="bg-muted/30 px-4 py-2.5 border-b border-border flex items-center gap-2">
                <Package className="w-4 h-4 text-muted-foreground" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Produkty ({items.length})</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/60 bg-muted/10">
                      <th className="text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-2.5">Produkt</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-2.5">Cena jed.</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-2.5">Ilość</th>
                      <th className="text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-2.5">Wartość</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-sm font-semibold text-foreground">{item.product_name_snapshot}</p>
                          <p className="text-[11px] font-mono text-muted-foreground mt-0.5">{item.product_number_snapshot}</p>
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-medium text-muted-foreground whitespace-nowrap">{formatPLN(item.sale_price_snapshot)}</td>
                        <td className="px-4 py-3 text-right text-sm font-bold text-foreground whitespace-nowrap">{item.quantity} szt.</td>
                        <td className="px-4 py-3 text-right text-sm font-bold text-foreground whitespace-nowrap">{formatPLN(item.sale_price_snapshot * item.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-muted/5 border-t-2 border-border/80">
                    <tr>
                      <td colSpan={3} className="px-4 py-3.5 text-right text-xs font-bold uppercase tracking-widest text-muted-foreground">Suma całkowita:</td>
                      <td className="px-4 py-3.5 text-right text-xl font-black text-primary">{formatPLN(totalValue)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Status history */}
            {history.length > 0 && (
              <div className="border border-border/60 rounded-xl overflow-hidden bg-card shadow-sm">
                <button 
                  onClick={() => setShowHistory(!showHistory)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-muted/20 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Historia zmian</span>
                    <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-muted-foreground/10 text-muted-foreground">
                      {history.length}
                    </span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showHistory ? 'rotate-180' : ''}`} />
                </button>
                
                {showHistory && (
                  <div className="px-4 py-4 flex flex-col gap-3 border-t border-border/60 bg-card">
                    {history.map((entry) => {
                      const isPaymentChange = entry.to_status.startsWith('PAYMENT:');
                      return (
                        <div key={entry.id} className={`flex items-start gap-3 sm:gap-4 text-xs ${isPaymentChange ? 'opacity-90 bg-muted/30 p-2 rounded-lg -mx-2' : ''}`}>
                          <div className="w-7 h-7 rounded-full bg-muted/50 flex flex-shrink-0 items-center justify-center mt-0.5 shadow-sm border border-border">
                            {isPaymentChange ? <CreditCard className="w-3.5 h-3.5 text-blue-500" /> : <Clock className="w-3.5 h-3.5 text-muted-foreground" />}
                          </div>
                          
                          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 pt-1">
                            <span className="text-muted-foreground shrink-0 sm:w-36 font-medium">
                              {formatDatePL(entry.changed_at)}, {formatTimePL(entry.changed_at)}
                            </span>
                            <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
                              {entry.from_status && !isPaymentChange && (
                                <>
                                  <span className="text-muted-foreground font-medium">{formatHistoryLabel(entry.from_status)}</span>
                                  <span className="text-muted-foreground/40 text-xs">→</span>
                                </>
                              )}
                              <span className={`font-bold px-2 py-0.5 rounded-md ${isPaymentChange ? 'bg-blue-500/10 text-blue-600' : 'bg-muted text-foreground'}`}>
                                {formatHistoryLabel(entry.to_status)}
                              </span>
                            </div>
                            <span className="text-muted-foreground font-medium sm:text-right shrink-0 bg-muted/20 px-2 py-0.5 rounded-md">
                              {entry.user_name || 'System'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {confirmOpen && orderDetail && (
        <ConfirmOrderModal
          order={orderDetail}
          onClose={() => { setConfirmOpen(false); setOrderDetail(null); }}
          onConfirmed={() => { setConfirmOpen(false); setOrderDetail(null); onUpdated(); }}
        />
      )}

      <ReceiveOrderModal
        order={order}
        open={receiveOpen}
        onClose={() => setReceiveOpen(false)}
        onReceived={() => { onUpdated(); setReceiveOpen(false); }}
      />
      <GenerateDocumentModal
        order={order}
        branchId={order.branch_id || ''}
        open={docModalOpen}
        onClose={() => setDocModalOpen(false)}
      />
    </>
  );
}
