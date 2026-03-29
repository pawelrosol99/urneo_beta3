'use client';

import { Toaster } from 'sonner';
import { useTheme } from '@/contexts/ThemeContext';

export function AppToaster() {
  const { isDark } = useTheme();
  return (
    <Toaster
      position="bottom-right"
      theme={isDark ? 'dark' : 'light'}
      closeButton
      toastOptions={{
        classNames: {
          toast:
            '!bg-card !border !border-border !text-foreground !shadow-lg !rounded-2xl !font-sans',
          title: '!text-foreground !font-semibold !text-sm',
          description: '!text-muted-foreground !text-xs',
          success: '!border-l-4 !border-l-green-500 dark:!border-l-green-400',
          error: '!border-l-4 !border-l-destructive',
          warning: '!border-l-4 !border-l-amber-500 dark:!border-l-amber-400',
          info: '!border-l-4 !border-l-primary',
          closeButton:
            '!bg-muted !text-muted-foreground !border-border hover:!bg-border !rounded-lg',
          icon: '!text-foreground',
        },
      }}
    />
  );
}
