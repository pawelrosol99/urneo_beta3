'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';

export type LayoutMode = 'topbar' | 'sidebar';

interface ThemeContextType {
  isDark: boolean;
  toggleDark: () => void;
  layout: LayoutMode;
  toggleLayout: () => void;
  activeThemeId: string | null;
  setActiveTheme: (id: string | null, css: string) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  toggleDark: () => {},
  layout: 'topbar',
  toggleLayout: () => {},
  activeThemeId: null,
  setActiveTheme: () => {},
});

const STYLE_TAG_ID = 'urneo-theme-css';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const [layout, setLayout] = useState<LayoutMode>('topbar');
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null);

  function injectCss(css: string) {
    let tag = document.getElementById(STYLE_TAG_ID) as HTMLStyleElement | null;
    if (!tag) {
      tag = document.createElement('style');
      tag.id = STYLE_TAG_ID;
      document.head.appendChild(tag);
    }
    tag.textContent = css;
  }

  function removeCss() {
    const tag = document.getElementById(STYLE_TAG_ID);
    if (tag) tag.remove();
  }

  // Load persisted preferences
  useEffect(() => {
    const dark = localStorage.getItem('urneo-dark') === 'true';
    const lyt = (localStorage.getItem('urneo-layout') as LayoutMode) || 'topbar';
    const themeId = localStorage.getItem('urneo-theme-id') || null;
    const themeCss = localStorage.getItem('urneo-theme-css') || '';

    queueMicrotask(() => {
      setIsDark(dark);
      setLayout(lyt);
      setActiveThemeId(themeId);
    });

    if (dark) document.documentElement.classList.add('dark');
    if (themeCss) injectCss(themeCss);
  }, []);

  const toggleDark = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem('urneo-dark', String(next));
      if (next) document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      return next;
    });
  }, []);

  const toggleLayout = useCallback(() => {
    setLayout((prev) => {
      const next = prev === 'topbar' ? 'sidebar' : 'topbar';
      localStorage.setItem('urneo-layout', next);
      return next;
    });
  }, []);

  const setActiveTheme = useCallback((id: string | null, css: string) => {
    setActiveThemeId(id);
    if (id && css) {
      injectCss(css);
      localStorage.setItem('urneo-theme-id', id);
      localStorage.setItem('urneo-theme-css', css);
    } else {
      removeCss();
      localStorage.removeItem('urneo-theme-id');
      localStorage.removeItem('urneo-theme-css');
    }
  }, []);

  const value = useMemo(
    () => ({ isDark, toggleDark, layout, toggleLayout, activeThemeId, setActiveTheme }),
    [isDark, toggleDark, layout, toggleLayout, activeThemeId, setActiveTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
