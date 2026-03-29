'use client';

import { useState } from 'react';
import { getActiveCartsAction, createCartAction, updateCartItemAction, deleteCartAction } from '@/modules/orders/orders.actions';
import { toast } from 'sonner';
import { ShoppingCart, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

export function useShopCartHandler(branchId: string, shopId: string) {
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeCartsToClear, setActiveCartsToClear] = useState<string[]>([]);

  async function proceedAdd(productId: string, cartIdToUse?: string) {
    try {
      let cId = cartIdToUse;
      if (!cId) {
        const data = await createCartAction(branchId, shopId);
        cId = data.cart_id;
      }
      if (cId) {
        await updateCartItemAction(cId, productId, 1, 'add_item');
        toast.success('Dodano do koszyka. Znajdziesz go na górnym pasku pzy ikonie powiadomień.', { duration: 4000 });
        // Dispatch custom global event so CartBadge updates instantly
        document.dispatchEvent(new Event('visibilitychange'));
      }
    } catch (err: any) {
      toast.error(err.message || 'Błąd dodawania do koszyka');
    } finally {
      setLoading(false);
      setConflictModalOpen(false);
      setPendingProduct(null);
    }
  }

  async function addToCart(productId: string) {
    setLoading(true);
    try {
      const carts = await getActiveCartsAction();
      // Check if there is an existing cart for the CURRENT shop
      const currentShopCart = carts.find((c: any) => c.shop_id === shopId);
      
      // Check if there are carts from OTHER shops that have items
      const otherCarts = carts.filter((c: any) => c.shop_id !== shopId && c.items && c.items.length > 0);

      if (otherCarts.length > 0) {
        // Conflict!
        setActiveCartsToClear(otherCarts.map((c: any) => c.id));
        setPendingProduct(productId);
        setConflictModalOpen(true);
        setLoading(false);
        return;
      }

      // No conflict, proceed
      await proceedAdd(productId, currentShopCart?.id);
    } catch (err: any) {
      toast.error(err.message || 'Błąd weryfikacji koszyka');
      setLoading(false);
    }
  }

  async function handleOptionKeepOld() {
    if (!pendingProduct) return;
    setLoading(true);
    // Find if we already have a cart for the current shop despite the conflict
    const carts = await getActiveCartsAction();
    const currentShopCart = carts.find((c: any) => c.shop_id === shopId);
    await proceedAdd(pendingProduct, currentShopCart?.id);
  }

  async function handleOptionDeleteOld() {
    if (!pendingProduct) return;
    setLoading(true);
    try {
      // Clear out items from old carts
      for (const cId of activeCartsToClear) {
        await deleteCartAction(cId);
      }
      
      const data = await createCartAction(branchId, shopId);
      await proceedAdd(pendingProduct, data.cart_id);
    } catch (err: any) {
      toast.error('Błąd usuwania starego koszyka');
      setLoading(false);
    }
  }

  const ConflictModal = () => (
    <Modal open={conflictModalOpen} onClose={() => { if (!loading) setConflictModalOpen(false); }}>
      <div className="p-6 max-w-md mx-auto relative text-center">
        <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-foreground mb-2">Masz otwarte zamówienia</h3>
        <p className="text-sm text-muted-foreground mb-6">
          W Twoim koszyku znajdują się już produkty z innego sklepu. W jednym zamówieniu mogą znajdować się produkty tylko z jednego sklepu. Co chcesz zrobić?
        </p>
        
        <div className="flex flex-col gap-3">
          <Button onClick={handleOptionKeepOld} disabled={loading} className="w-full justify-start gap-2 h-14 bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="w-5 h-5 shrink-0" />
            <div className="text-left">
              <span className="block font-semibold">Utwórz nowe zamówienie</span>
              <span className="block text-[10px] opacity-80">Stary koszyk poczeka w pasku nawigacji</span>
            </div>
          </Button>
          
          <Button onClick={handleOptionDeleteOld} disabled={loading} variant="outline" className="w-full justify-start gap-2 h-14 border-destructive/20 text-destructive hover:bg-destructive/10">
            <Trash2 className="w-5 h-5 shrink-0" />
            <div className="text-left">
              <span className="block font-semibold">Usuń stary koszyk</span>
              <span className="block text-[10px] opacity-80">Zacznij od nowa dla tego sklepu</span>
            </div>
          </Button>

          <Button onClick={() => setConflictModalOpen(false)} disabled={loading} variant="ghost" className="w-full mt-2">
            Anuluj
          </Button>
        </div>
      </div>
    </Modal>
  );

  return { addToCart, ConflictModal, isAdding: loading };
}
