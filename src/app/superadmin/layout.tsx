import { AppShell } from '@/components/layout/AppShell';

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </div>
    </AppShell>
  );
}
