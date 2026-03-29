import { Suspense } from 'react';
import { BranchPanelClient } from './BranchPanelClient';
import { Loader2 } from 'lucide-react';
import { getBranchAction } from '@/modules/branches/branches.actions';

export default async function BranchPanelPage({ params }: { params: Promise<{ branchId: string }> }) {
  const { branchId } = await params;
  const data = await getBranchAction(branchId);

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    }>
      <BranchPanelClient branchId={branchId} initialData={data} />
    </Suspense>
  );
}
