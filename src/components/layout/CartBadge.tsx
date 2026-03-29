'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { getActiveCartsAction, updateCartItemAction, createOrderAction } from '@/modules/orders/orders.actions';
import { ShoppingCart, X, Minus, Plus, Trash2, Truck, Store as StoreIcon, ChevronRight, Banknote, CreditCard } from 'lucide-react';
import { toast } from 'sonner';
import { runDeduped } from '@/lib/inflight-promise';

interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  product: { id: string; name: string; product_number: string; sale_price: number };
}

interface Cart {
  id: string;
  cart_number: string;
  shop_id: string;
  branch_id: string;
  delivery_method: string;
  payment_method: string | null;
  items: CartItem[];
  shop: { id: string; name: string; shop_number: string; city?: string };
}

const DELIVERY_OPTIONS = [
  { value: 'COURIER', label: 'Kurier', icon: Truck },
  { value: 'DIRECT', label: 'Dostawa bezpośrednia', icon: StoreIcon },
];

const PAYMENT_OPTIONS = [
  { value: 'CASH', label: 'Gotówka', icon: Banknote },
  { value: 'TRANSFER', label: 'Przelew', icon: CreditCard },
];

export function CartBadge() {
  const [open, setOpen] = useState(false);
  const [carts, setCarts] = useState<Cart[]>([]);
  const [activeCartId, setActiveCartId] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await runDeduped('cart-badge', 'active-carts', () => getActiveCartsAction());
      setCarts(data.filter((c: { items: unknown[] }) => c.items?.length > 0));
    } catch (err) {
      console.error('Błąd pobierania koszyków', err);
    }
  }, []);

  useEffect(() => {
    const loadIfVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    loadIfVisible();
    const iv = setInterval(loadIfVisible, 180000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveCartId(null);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const totalItems = carts.reduce((s, c) => s + (c.items?.reduce((ss, i) => ss + i.quantity, 0) ?? 0), 0);

  const activeCart = carts.find((c) => c.id === activeCartId) ?? null;

  async function updateQty(cartId: string, productId: string, qty: number) {
    try {
      await updateCartItemAction(cartId, productId, qty, qty <= 0 ? 'remove_item' : 'update_quantity');
      await load();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Błąd zapisu');
    }
  }

  async function setDelivery(cartId: string, value: string) {
    try {
      await fetch(`/api/carts/${cartId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set_delivery', delivery_method: value }),
      });
      await load();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Błąd zapisu');
    }
  }

  async function setPayment(cartId: string, value: string | null) {
    try {
      await fetch(`/api/carts/${cartId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set_payment', payment_method: value }),
      });
      await load();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Błąd zapisu');
    }
  }

  async function placeOrder(cart: Cart) {
    if (!cart.delivery_method) { toast.error('Wybierz formę dostawy'); return; }
    setPlacing(true);
    try {
      await createOrderAction(cart.id);
      toast.success('Zamówienie złożone pomyślnie!');
      setActiveCartId(null);
      await load();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Błąd składania zamówienia');
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => { setOpen((o) => !o); if (!open) { load(); setActiveCartId(null); } }}
        className="relative w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-150"
        title="Koszyk"
      >
        <ShoppingCart className="w-4 h-4" />
        {totalItems > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
            {totalItems > 9 ? '9+' : totalItems}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-popover border border-border rounded-2xl shadow-xl z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-semibold text-foreground">Koszyki</span>
              {totalItems > 0 && (
                <span className="text-xs bg-primary text-primary-foreground rounded-full px-1.5 py-0.5 font-medium">
                  {totalItems}
                </span>
              )}
            </div>
            {activeCartId && (
              <button onClick={() => setActiveCartId(null)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                <X className="w-3 h-3" /> Powrót
              </button>
            )}
          </div>

          {/* Cart list */}
          {!activeCartId && (
            <div className="max-h-96 overflow-y-auto">
              {carts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
                  <ShoppingCart className="w-8 h-8 opacity-30" />
                  <p className="text-sm">Brak aktywnych koszyków</p>
                </div>
              ) : (
                carts.map((cart) => {
                  const itemCount = cart.items?.reduce((s, i) => s + i.quantity, 0) ?? 0;
                  const total = cart.items?.reduce((s, i) => s + i.quantity * (i.product?.sale_price || 0), 0) ?? 0;
                  return (
                    <button
                      key={cart.id}
                      onClick={() => setActiveCartId(cart.id)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors border-b border-border last:border-none text-left"
                    >
                      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <ShoppingCart className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{cart.shop?.name}</p>
                        <p className="text-xs text-muted-foreground">{cart.cart_number} · {itemCount} szt.</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold text-foreground">{total.toFixed(2)} zł</p>
                        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground ml-auto mt-0.5" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {/* Active cart detail */}
          {activeCartId && activeCart && (
            <div className="flex flex-col max-h-[520px]">
              {/* Shop info */}
              <div className="px-4 py-2.5 bg-muted/30 border-b border-border">
                <p className="text-xs text-muted-foreground">Sklep</p>
                <p className="text-sm font-medium text-foreground">{activeCart.shop?.name} <span className="text-muted-foreground font-normal text-xs">({activeCart.shop?.shop_number})</span></p>
              </div>

              {/* Products */}
              <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">
                {activeCart.items?.map((item) => (
                  <div key={item.id} className="flex items-center gap-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{item.product?.name}</p>
                      <p className="text-xs text-muted-foreground">{(item.product?.sale_price || 0).toFixed(2)} zł/szt</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => updateQty(activeCart.id, item.product_id, item.quantity - 1)} className="w-5 h-5 rounded-md flex items-center justify-center bg-muted hover:bg-border transition-colors">
                        <Minus className="w-2.5 h-2.5 text-foreground" />
                      </button>
                      <span className="w-5 text-center text-xs font-medium text-foreground">{item.quantity}</span>
                      <button onClick={() => updateQty(activeCart.id, item.product_id, item.quantity + 1)} className="w-5 h-5 rounded-md flex items-center justify-center bg-muted hover:bg-border transition-colors">
                        <Plus className="w-2.5 h-2.5 text-foreground" />
                      </button>
                    </div>
                    <p className="text-xs font-semibold text-foreground w-14 text-right shrink-0">
                      {(item.quantity * (item.product?.sale_price || 0)).toFixed(2)} zł
                    </p>
                    <button onClick={() => updateQty(activeCart.id, item.product_id, 0)} className="w-5 h-5 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors shrink-0">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Delivery & payment */}
              <div className="px-4 py-3 border-t border-border flex flex-col gap-2">
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5">Dostawa <span className="text-destructive">*</span></p>
                  <div className="flex gap-1.5">
                    {DELIVERY_OPTIONS.map(({ value, label, icon: Icon }) => (
                      <button
                        key={value}
                        onClick={() => setDelivery(activeCart.id, value)}
                        className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                          activeCart.delivery_method === value
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border text-muted-foreground hover:border-primary/40'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5">Płatność <span className="text-muted-foreground/60">(opcjonalna)</span></p>
                  <div className="flex gap-1.5">
                    {PAYMENT_OPTIONS.map(({ value, label, icon: Icon }) => (
                      <button
                        key={value}
                        onClick={() => setPayment(activeCart.id, activeCart.payment_method === value ? null : value)}
                        className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                          activeCart.payment_method === value
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border text-muted-foreground hover:border-primary/40'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 pb-4 flex flex-col gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Razem</span>
                  <span className="font-bold text-foreground">
                    {(activeCart.items?.reduce((s, i) => s + i.quantity * (i.product?.sale_price || 0), 0) ?? 0).toFixed(2)} zł
                  </span>
                </div>
                <button
                  onClick={() => placeOrder(activeCart)}
                  disabled={placing || !activeCart.items?.length}
                  className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-xl py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {placing ? 'Składanie...' : 'Złóż zamówienie'}
                  {!placing && <ChevronRight className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
