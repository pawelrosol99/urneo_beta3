import { AppShell } from '@/components/layout/AppShell';

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </div>
    </AppShell>
  );
}
