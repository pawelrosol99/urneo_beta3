import { Suspense } from 'react';
import { ShopPanelClient } from './ShopPanelClient';
import { Loader2 } from 'lucide-react';
import { getShopWithUsersAction } from '@/modules/shops/shops.actions';

export default async function ShopPanelPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  const data = await getShopWithUsersAction(shopId);

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    }>
      <ShopPanelClient shopId={shopId} initialData={data} />
    </Suspense>
  );
}
