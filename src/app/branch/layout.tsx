import { AppShell } from '@/components/layout/AppShell';
import { SubscriptionGuardServer } from '@/components/layout/SubscriptionGuardServer';

export default function BranchLayout({ children }: { children: React.ReactNode }) {
  return (
    <SubscriptionGuardServer>
      <AppShell>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          {children}
        </div>
      </AppShell>
    </SubscriptionGuardServer>
  );
}
