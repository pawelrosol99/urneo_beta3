import { BranchPanelClient } from './BranchPanelClient';

export default async function BranchPanelPage({ params }: { params: Promise<{ branchId: string }> }) {
  const { branchId } = await params;
  return <BranchPanelClient branchId={branchId} />;
}
