'use client';

import { useState, useEffect, useCallback } from 'react';
import { getCartAction, createCartAction, getActiveCartsAction, updateCartItemAction, updateCartDeliveryAction, createOrderAction } from '@/modules/orders/orders.actions';
import { toast } from 'sonner';
import {
  ShoppingCart, X, Truck, Store, Minus, Plus, Trash2,
  CreditCard, Banknote, ArrowRight, Package
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  product_number: string;
  sale_price: number;
  photo_url?: string | null;
}

interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  product: Product;
}

interface Shop {
  id: string;
  name: string;
  shop_number: string;
  city?: string;
}

interface Cart {
  id: string;
  cart_number: string;
  items: CartItem[];
  shop: Shop;
  delivery_method: string;
  payment_method: string | null;
}

const DELIVERY_OPTIONS = [
  { value: 'COURIER', label: 'Kurier', icon: Truck },
  { value: 'DIRECT', label: 'Dostawa bezpośrednia', icon: Store },
];

const PAYMENT_OPTIONS = [
  { value: 'CASH', label: 'Gotówka', icon: Banknote },
  { value: 'TRANSFER', label: 'Przelew', icon: CreditCard },
];

interface CartSidebarProps {
  shopId: string;
  branchId: string;
  onOrderPlaced?: () => void;
}

export function CartSidebar({ shopId, branchId, onOrderPlaced }: CartSidebarProps) {
  const [open, setOpen] = useState(false);
  const [cart, setCart] = useState<Cart | null>(null);
  const [cartId, setCartId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [placing, setPlacing] = useState(false);

  const fetchCart = useCallback(async (id: string) => {
    try {
      const data = await getCartAction(id);
      setCart(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const ensureCart = useCallback(async () => {
    if (cartId) return cartId;
    try {
      const data = await createCartAction(branchId, shopId);
      setCartId(data.cart_id);
      return data.cart_id;
    } catch (err) {
      console.error(err);
      return null;
    }
  }, [cartId, shopId, branchId]);

  useEffect(() => {
    async function loadCart() {
      setLoading(true);
      try {
        const carts = await getActiveCartsAction();
        const existing = carts.find((c: any) => c.shop?.id === shopId);
        if (existing) { setCartId(existing.id); setCart(existing); }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadCart();
  }, [shopId]);

  // Expose addToCart globally for WarehouseView
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>)[`urneo_cart_add_${shopId}`] = addToCart;
    }
    return () => {
      if (typeof window !== 'undefined') {
        delete (window as unknown as Record<string, unknown>)[`urneo_cart_add_${shopId}`];
      }
    };
  });

  async function addToCart(productId: string, qty = 1) {
    const id = await ensureCart();
    if (!id) return;
    try {
      const data = await updateCartItemAction(id, productId, qty, 'add_item');
      setCart(data);
      setOpen(true);
      toast.success('Dodano do koszyka');
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd dodawania do koszyka');
    }
  }

  async function updateQty(productId: string, qty: number) {
    if (!cartId) return;
    try {
      const data = await updateCartItemAction(cartId, productId, qty, qty <= 0 ? 'remove_item' : 'update_quantity');
      setCart(data);
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd zapisu');
    }
  }

  async function setDelivery(value: string) {
    if (!cartId) return;
    try {
      const data = await updateCartDeliveryAction(cartId, value, undefined);
      setCart(data);
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd zapisu');
    }
  }

  async function setPayment(value: string | null) {
    if (!cartId) return;
    try {
      const data = await updateCartDeliveryAction(cartId, undefined, value || undefined);
      setCart(data);
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd zapisu');
    }
  }

  async function placeOrder() {
    if (!cartId) return;
    if (!cart?.delivery_method) { toast.error('Wybierz formę dostawy'); return; }
    setPlacing(true);
    try {
      await createOrderAction(cartId);
      toast.success('Zamówienie złożone pomyślnie!');
      setCart(null);
      setCartId(null);
      setOpen(false);
      onOrderPlaced?.();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd składania zamówienia');
    } finally {
      setPlacing(false);
    }
  }

  const itemCount = cart?.items?.reduce((s, i) => s + i.quantity, 0) ?? 0;
  const total = cart?.items?.reduce((s, i) => s + i.quantity * (i.product?.sale_price || 0), 0) ?? 0;

  if (loading) return null;

  return (
    <>
      {/* Floating trigger */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-8 right-8 z-50 group flex items-center gap-2.5 bg-primary text-primary-foreground rounded-2xl px-5 py-3.5 shadow-2xl hover:bg-primary/90 active:scale-95 transition-all duration-200"
      >
        <ShoppingCart className="w-4 h-4" />
        <span className="font-semibold text-sm tracking-tight">Koszyk</span>
        {itemCount > 0 && (
          <span className="bg-primary-foreground/20 text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full min-w-[1.25rem] text-center">
            {itemCount}
          </span>
        )}
      </button>

      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Drawer */}
      <aside className={`fixed top-0 right-0 h-full w-[420px] max-w-full bg-background z-50 flex flex-col transition-transform duration-300 ease-out ${open ? 'translate-x-0' : 'translate-x-full'}`}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <div>
            <h2 className="text-base font-semibold text-foreground">Koszyk zamówień</h2>
            {cart?.cart_number && (
              <p className="text-xs text-muted-foreground mt-0.5">{cart.cart_number}</p>
            )}
          </div>
          <button
            onClick={() => setOpen(false)}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shop badge */}
        {cart?.shop && (
          <div className="mx-6 mt-4 flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/40 border border-border/50">
            <div className="w-8 h-8 rounded-lg bg-green-50 dark:bg-green-950 flex items-center justify-center shrink-0">
              <Store className="w-4 h-4 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">{cart.shop.name}</p>
              <p className="text-xs text-muted-foreground">{cart.shop.shop_number}{cart.shop.city ? ` · ${cart.shop.city}` : ''}</p>
            </div>
          </div>
        )}

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">

          {/* Products */}
          {!cart?.items?.length ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
              <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
                <Package className="w-7 h-7 opacity-40" />
              </div>
              <p className="text-sm">Koszyk jest pusty</p>
              <p className="text-xs opacity-60">Dodaj produkty ze sklepu</p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Produkty</p>
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-3 border-b border-border/50 last:border-none group">
                  <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                    {item.product?.photo_url
                      ? <img src={item.product.photo_url} alt="" className="w-full h-full object-cover" />
                      : <Package className="w-4 h-4 text-muted-foreground/40" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.product?.name}</p>
                    <p className="text-xs text-muted-foreground">{item.product?.sale_price?.toFixed(2)} zł / szt.</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => updateQty(item.product_id, item.quantity - 1)}
                      className="w-6 h-6 rounded-lg bg-muted hover:bg-border flex items-center justify-center transition-colors"
                    >
                      <Minus className="w-3 h-3 text-foreground" />
                    </button>
                    <span className="w-7 text-center text-sm font-semibold text-foreground">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item.product_id, item.quantity + 1)}
                      className="w-6 h-6 rounded-lg bg-muted hover:bg-border flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-3 h-3 text-foreground" />
                    </button>
                  </div>
                  <div className="w-16 text-right shrink-0">
                    <p className="text-sm font-semibold text-foreground">{(item.quantity * (item.product?.sale_price || 0)).toFixed(2)} zł</p>
                  </div>
                  <button
                    onClick={() => updateQty(item.product_id, 0)}
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-muted-foreground/40 hover:text-destructive hover:bg-destructive/10 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Delivery */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Forma dostawy <span className="text-destructive normal-case">*</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DELIVERY_OPTIONS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setDelivery(value)}
                  className={`flex items-center gap-2.5 px-3 py-3 rounded-xl border text-sm font-medium transition-all ${
                    cart?.delivery_method === value
                      ? 'border-primary bg-primary/8 text-primary shadow-sm'
                      : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Payment */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Płatność <span className="text-muted-foreground/50 normal-case font-normal">(opcjonalna)</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_OPTIONS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setPayment(cart?.payment_method === value ? null : value)}
                  className={`flex items-center gap-2.5 px-3 py-3 rounded-xl border text-sm font-medium transition-all ${
                    cart?.payment_method === value
                      ? 'border-primary bg-primary/8 text-primary shadow-sm'
                      : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-5 border-t border-border bg-background">
          <div className="flex items-baseline justify-between mb-4">
            <span className="text-sm text-muted-foreground">{itemCount} {itemCount === 1 ? 'produkt' : itemCount < 5 ? 'produkty' : 'produktów'}</span>
            <span className="text-2xl font-bold text-foreground tracking-tight">{total.toFixed(2)} zł</span>
          </div>
          <button
            onClick={placeOrder}
            disabled={placing || !itemCount}
            className="w-full flex items-center justify-center gap-2.5 bg-primary text-primary-foreground rounded-xl py-3.5 text-sm font-semibold tracking-tight hover:bg-primary/90 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150"
          >
            {placing ? (
              <><div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" /> Składanie zamówienia...</>
            ) : (
              <>Złóż zamówienie <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
