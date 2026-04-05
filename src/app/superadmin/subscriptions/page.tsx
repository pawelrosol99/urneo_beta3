import { requireSuperAdmin } from '@/modules/auth/auth.service';
import SubscriptionsConfigManager from './SubscriptionsConfigManager';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pakiety Subskrypcji - Superadmin',
};

export default async function SuperadminSubscriptionsPage() {
  await requireSuperAdmin();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <SubscriptionsConfigManager />
    </div>
  );
}
