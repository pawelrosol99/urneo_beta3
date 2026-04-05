'use client';

import { useState, useEffect } from 'react';
import { ShoppingCart, Package, ChevronRight, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';

interface Props {
  branchId?: string;
  shopId?: string;
}

export function OrdersWidget({ branchId, shopId }: Props) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
    
    // Supabase Realtime Subscription
    const channel = supabase
      .channel(`public:orders:${branchId || shopId || 'all'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          loadOrders(); // Refetch on any order change
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, shopId]);

  async function loadOrders() {
    try {
      setLoading(true);
      let q = supabase
        .from('orders')
        .select('id, order_number, total_amount, status, created_at')
        .order('created_at', { ascending: false })
        .limit(5);

      if (branchId) q = q.eq('branch_id', branchId);
      if (shopId) q = q.eq('shop_id', shopId);

      const { data, error, status, statusText } = await q;
      
      if (error) {
        console.error('OrdersWidget loadOrders error:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
          status,
          statusText
        });
        throw error;
      }
      
      setOrders(data || []);
    } catch (err: any) {
      console.error('OrdersWidget caught error:', err.message || err);
    } finally {
      setLoading(false);
    }
  }

  const statusColors: Record<string, string> = {
    'nowe': 'bg-blue-500/10 text-blue-600',
    'w realizacji': 'bg-orange-500/10 text-orange-600',
    'gotowe': 'bg-primary/ text-primary',
    'wydane': 'bg-slate-500/10 text-slate-600',
  };

  return (
    <div className="h-full flex flex-col bg-card rounded-2xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold">Ostatnie Zamówienia</h3>
        </div>
        <Link 
          href={branchId ? `/branch/${branchId}?tab=orders` : `/shop/${shopId}?tab=orders`}
          className="text-[10px] font-bold text-primary hover:underline uppercase tracking-wider"
        >
          Zobacz wszystkie
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
        ) : orders.length === 0 ? (
          <div className="text-center py-8">
            <Package className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground italic">Brak nowych zamówień</p>
          </div>
        ) : (
          orders.map(order => (
            <div key={order.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border hover:border-primary/30 transition-all">
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground">#{order.order_number}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {new Date(order.created_at).toLocaleDateString('pl-PL')} • {Number(order.total_amount).toFixed(2)} zł
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${statusColors[order.status?.toLowerCase()] || 'bg-muted text-muted-foreground'}`}>
                  {order.status}
                </span>
                <ChevronRight className="w-3 h-3 text-muted-foreground" />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
