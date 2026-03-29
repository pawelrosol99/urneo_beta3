import { ShopPanelClient } from './ShopPanelClient';

export default async function ShopPanelPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  return <ShopPanelClient shopId={shopId} />;
}
