'use client';

import { useTheme } from '@/contexts/ThemeContext';
import { MainContentEnter } from './MainContentEnter';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { layout } = useTheme();

  if (layout === 'sidebar') {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <main className="flex-1 overflow-auto">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6">
            <MainContentEnter>{children}</MainContentEnter>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6">
          <MainContentEnter>{children}</MainContentEnter>
        </div>
      </main>
    </div>
  );
}
