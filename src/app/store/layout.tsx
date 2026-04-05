import { AppShell } from '@/components/layout/AppShell';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Urneo Store – Wybierz subskrypcję',
};

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </div>
    </AppShell>
  );
}
