'use client';

import { PanelLeft, PanelTop } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

export function LayoutToggle() {
  const { layout, toggleLayout } = useTheme();

  return (
    <button
      onClick={toggleLayout}
      title={layout === 'topbar' ? 'Przełącz na sidebar' : 'Przełącz na topbar'}
      className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-150"
    >
      {layout === 'topbar'
        ? <PanelLeft className="w-4 h-4" />
        : <PanelTop className="w-4 h-4" />
      }
    </button>
  );
}
