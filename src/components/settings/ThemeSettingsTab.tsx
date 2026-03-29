'use client';

import { useMemo } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useAppBootstrap } from '@/contexts/AppBootstrapContext';
import { Palette, Check, Globe } from 'lucide-react';

interface Theme {
  id: string;
  name: string;
  css_code: string;
  created_at: string;
}

function extractColors(css: string): string[] {
  const keys = ['--background', '--primary', '--secondary', '--accent', '--foreground'];
  const colors: string[] = [];
  for (const key of keys) {
    const regex = new RegExp(`${key}:\\s*([^;]+);`);
    const match = css.match(regex);
    if (match) colors.push(match[1].trim());
  }
  return colors;
}

function ColorSwatch({ color }: { color: string }) {
  return (
    <div
      className="w-5 h-5 rounded-full border border-white/30 shadow-sm shrink-0"
      style={{ background: color }}
      title={color}
    />
  );
}

export function ThemeSettingsTab() {
  const { themes: bootstrapThemes, ready } = useAppBootstrap();
  const themes = useMemo(
    () =>
      bootstrapThemes.map((t) => ({
        id: t.id,
        name: t.name,
        css_code: t.css_code,
        created_at: t.created_at || '',
      })) as Theme[],
    [bootstrapThemes]
  );
  const { activeThemeId, setActiveTheme } = useTheme();

  if (!ready) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (themes.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <Palette className="w-10 h-10 mx-auto mb-3 opacity-40" />
        <p className="text-sm">Brak dostępnych motywów w systemie.</p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-2xl border border-border p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
      <div className="flex items-center gap-2 mb-6 border-b border-border/60 pb-4">
        <Palette className="w-5 h-5 text-primary" />
        <div>
          <h2 className="text-base font-semibold text-foreground">Wybór Motywu</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Wybierz jeden z dostępnych motywów, aby spersonalizować wygląd aplikacji.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
        {themes.map((theme) => {
          const isActive = activeThemeId === theme.id;
          const colors = extractColors(theme.css_code);
          const bgColor = colors[0] || '#f5f5f5';

          return (
            <div
              key={theme.id}
              className={[
                'group rounded-2xl border-2 transition-all duration-200 overflow-hidden',
                isActive ? 'border-primary shadow-lg ring-4 ring-primary/10' : 'border-border hover:border-primary/40',
              ].join(' ')}
            >
              <div
                className="h-20 relative flex items-center justify-center gap-2 px-4 shadow-inner"
                style={{ background: bgColor }}
              >
                <div className="flex gap-1.5 p-2 bg-black/5 dark:bg-white/10 backdrop-blur-md rounded-xl">
                  {colors.map((c, i) => (
                    <ColorSwatch key={i} color={c} />
                  ))}
                </div>
                {isActive && (
                  <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center shadow-md">
                    <Check className="w-3 h-3 text-primary-foreground" />
                  </div>
                )}
              </div>

              <div className="p-4 bg-card flex flex-col gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <Globe className="w-3.5 h-3.5 text-primary shrink-0 opacity-80" />
                    <h3 className="text-sm font-semibold text-foreground truncate">{theme.name}</h3>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTheme(theme.id, theme.css_code)}
                  className={[
                    'w-full text-xs px-3 py-2 rounded-xl font-medium transition-colors shadow-sm',
                    isActive
                      ? 'bg-primary text-primary-foreground cursor-default'
                      : 'bg-muted text-muted-foreground hover:bg-foreground hover:text-background',
                  ].join(' ')}
                >
                  {isActive ? 'Aktywny' : 'Zastosuj motyw'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
