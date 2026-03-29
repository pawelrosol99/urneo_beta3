'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { getSettingsAndThemesAction } from '@/modules/settings/settings.actions';

export type AppThemeRow = {
  id: string;
  name: string;
  css_code: string;
  is_default?: boolean;
  created_at?: string;
};

type Ctx = {
  settings: Record<string, string>;
  themes: AppThemeRow[];
  ready: boolean;
  refresh: () => Promise<{ settings: Record<string, string>; themes: AppThemeRow[] }>;
};

const AppBootstrapContext = createContext<Ctx>({
  settings: {},
  themes: [],
  ready: false,
  refresh: async () => ({ settings: {}, themes: [] }),
});

export function AppBootstrapProvider({ children }: { children: ReactNode }) {
  const { setActiveTheme } = useTheme();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [themes, setThemes] = useState<AppThemeRow[]>([]);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { settings: s, themes: t } = await getSettingsAndThemesAction();
      setSettings(s);
      const list = Array.isArray(t) ? (t as AppThemeRow[]) : [];
      setThemes(list);
      setReady(true);
      return { settings: s, themes: list };
    } catch {
      setSettings({});
      setThemes([]);
      setReady(true);
      return { settings: {}, themes: [] as AppThemeRow[] };
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { settings: s, themes: t } = await getSettingsAndThemesAction();
        if (cancelled) return;
        setSettings(s);
        const list = Array.isArray(t) ? (t as AppThemeRow[]) : [];
        setThemes(list);

        const persisted =
          typeof window !== 'undefined' ? localStorage.getItem('urneo-theme-id') : null;
        if (!persisted && s.theme_control === 'system' && s.default_theme_id) {
          const def = list.find((row) => row.id === s.default_theme_id);
          if (def) setActiveTheme(def.id, def.css_code);
        }
      } catch {
        if (!cancelled) {
          setSettings({});
          setThemes([]);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setActiveTheme]);

  const value = useMemo(
    () => ({ settings, themes, ready, refresh }),
    [settings, themes, ready, refresh]
  );

  return (
    <AppBootstrapContext.Provider value={value}>{children}</AppBootstrapContext.Provider>
  );
}

export function useAppBootstrap() {
  return useContext(AppBootstrapContext);
}
