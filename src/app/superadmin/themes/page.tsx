'use client';

import { useState, useEffect, useCallback } from 'react';
import { createThemeAction, deleteThemeAction, updateThemeAction, updateThemeContentAction } from '@/modules/themes/themes.actions';
import { updateSettingsAction } from '@/modules/settings/settings.actions';
import { Palette, Plus, Trash2, Check, Globe, X, Upload, ChevronDown, ChevronUp, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/contexts/ThemeContext';
import { useAppBootstrap } from '@/contexts/AppBootstrapContext';

interface Theme {
  id: string;
  name: string;
  css_code: string;
  is_default: boolean;
  created_at: string;
}

interface AppSettings {
  theme_control: string;
  default_theme_id: string;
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

function ColorSwatch({ color, size = 'md' }: { color: string; size?: 'sm' | 'md' }) {
  const dim = size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';
  return (
    <div
      className={`${dim} rounded-full border border-white/30 shadow-sm shrink-0`}
      style={{ background: color }}
      title={color}
    />
  );
}

function ThemeCard({
  theme,
  isActive,
  themeControl,
  onEdit,
  onDelete,
  onSetDefault,
  onApply,
}: {
  theme: Theme;
  isActive: boolean;
  themeControl: string;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
  onApply: () => void;
}) {
  const colors = extractColors(theme.css_code);
  const bgColor = colors[0] || '#f5f5f5';

  return (
    <div className={[
      'group rounded-2xl border-2 transition-all duration-200 overflow-hidden',
      isActive ? 'border-primary shadow-lg' : 'border-border hover:border-primary/40',
    ].join(' ')}>
      {/* Preview strip */}
      <div
        className="h-20 relative flex items-center justify-center gap-2 px-4"
        style={{ background: bgColor }}
      >
        <div className="flex gap-1.5">
          {colors.map((c, i) => (
            <ColorSwatch key={i} color={c} />
          ))}
        </div>
        {isActive && (
          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
            <Check className="w-3 h-3 text-primary-foreground" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4 bg-card">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
              <h3 className="text-sm font-semibold text-foreground truncate">{theme.name}</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              {new Date(theme.created_at).toLocaleDateString('pl-PL')}
            </p>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              onClick={onEdit}
              className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center text-foreground hover:bg-muted transition-all"
              title="Edytuj motyw"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onDelete}
              className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center text-destructive hover:bg-destructive/10 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex gap-2 mt-3">
          <button
            onClick={onSetDefault}
            className={[
              'flex-1 text-xs px-2 py-1.5 rounded-lg font-medium transition-colors',
              theme.is_default
                ? 'bg-primary/15 text-primary cursor-default'
                : 'bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary',
            ].join(' ')}
          >
            {theme.is_default ? 'Domyślny' : 'Ustaw domyślny'}
          </button>
          {themeControl === 'per_user' && (
            <button
              onClick={onApply}
              className="flex-1 text-xs px-2 py-1.5 rounded-lg font-medium bg-foreground text-background hover:bg-foreground/80 transition-colors"
            >
              {isActive ? 'Aktywny' : 'Zastosuj'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ThemesPage() {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ theme_control: 'system', default_theme_id: '' });
  const [loading, setLoading] = useState(true);
  const [showImport, setShowImport] = useState(false);
  const [importing, setImporting] = useState(false);
  const [showCssPreview, setShowCssPreview] = useState<string | null>(null);
  const [editingTheme, setEditingTheme] = useState<Theme | null>(null);
  const [editName, setEditName] = useState('');
  const [editCss, setEditCss] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [importName, setImportName] = useState('');
  const [importCss, setImportCss] = useState('');
  const [importError, setImportError] = useState('');

  const { activeThemeId, setActiveTheme } = useTheme();
  const { refresh: refreshBootstrap, settings: bsSettings, themes: bsThemes, ready: bootstrapReady } =
    useAppBootstrap();

  useEffect(() => {
    if (!bootstrapReady) return;
    setThemes(
      (Array.isArray(bsThemes) ? bsThemes : []).map((t) => ({
        id: t.id,
        name: t.name,
        css_code: t.css_code,
        is_default: !!t.is_default,
        created_at: t.created_at || '',
      }))
    );
    setSettings({
      theme_control: bsSettings.theme_control || 'system',
      default_theme_id: bsSettings.default_theme_id || '',
    });
    setLoading(false);
  }, [bootstrapReady, bsThemes, bsSettings]);

  const reloadFromServer = useCallback(async () => {
    setLoading(true);
    try {
      await refreshBootstrap();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [refreshBootstrap]);

  // Apply default theme on load
  useEffect(() => {
    if (!settings.default_theme_id) return;
    const defaultTheme = themes.find((t) => t.id === settings.default_theme_id);
    if (defaultTheme && settings.theme_control === 'system') {
      setActiveTheme(defaultTheme.id, defaultTheme.css_code);
    }
  }, [settings, themes, setActiveTheme]);

  async function handleImport() {
    if (!importName.trim()) { setImportError('Podaj nazwę motywu'); return; }
    if (!importCss.trim()) { setImportError('Wklej kod CSS'); return; }
    if (!importCss.includes(':root')) { setImportError('Kod CSS musi zawierać blok :root z zmiennymi'); return; }

    setImporting(true);
    setImportError('');
    try {
      await createThemeAction(importName.trim(), importCss.trim());
      setImportName('');
      setImportCss('');
      setShowImport(false);
      await reloadFromServer();
    } catch (err: any  ) {
      setImportError(err.message || 'Błąd importu');
    } finally {
      setImporting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Usunąć ten motyw?')) return;
    try {
      await deleteThemeAction(id);
      if (activeThemeId === id) setActiveTheme(null, '');
      await reloadFromServer();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSetDefault(theme: Theme) {
    if (theme.is_default) return;
    try {
      await updateThemeAction(theme.id, true);
      if (settings.theme_control === 'system') {
        setActiveTheme(theme.id, theme.css_code);
      }
      await reloadFromServer();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleThemeControl(value: string) {
    setSettings((s) => ({ ...s, theme_control: value }));
    try {
      await updateSettingsAction({ theme_control: value });
      const { themes: freshThemes } = await refreshBootstrap();
      if (value === 'system') {
        const defaultTheme = freshThemes.find((t) => t.is_default);
        if (defaultTheme) setActiveTheme(defaultTheme.id, defaultTheme.css_code);
        else setActiveTheme(null, '');
      }
    } catch (err) {
      console.error(err);
    }
  }

  function openEditModal(theme: Theme) {
    setEditingTheme(theme);
    setEditName(theme.name);
    setEditCss(theme.css_code);
    setEditError('');
  }

  function closeEditModal() {
    setEditingTheme(null);
    setEditName('');
    setEditCss('');
    setEditError('');
  }

  async function handleSaveEdit() {
    if (!editingTheme) return;
    if (!editName.trim()) { setEditError('Podaj nazwę motywu'); return; }
    if (!editCss.trim()) { setEditError('Wklej kod CSS'); return; }
    if (!editCss.includes(':root')) { setEditError('Kod CSS musi zawierać blok :root z zmiennymi'); return; }

    setSavingEdit(true);
    setEditError('');
    try {
      await updateThemeContentAction(editingTheme.id, editName.trim(), editCss.trim());
      if (activeThemeId === editingTheme.id) {
        setActiveTheme(editingTheme.id, editCss.trim());
      }
      await reloadFromServer();
      closeEditModal();
    } catch (err: any) {
      setEditError(err.message || 'Błąd zapisu');
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Palette className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">Motywy</h1>
          </div>
          <p className="text-muted-foreground text-sm">Zarządzaj motywami kolorystycznymi aplikacji</p>
        </div>
        <Button onClick={() => setShowImport((v) => !v)} variant={showImport ? 'secondary' : 'primary'} size="sm">
          {showImport ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showImport ? 'Anuluj' : 'Importuj motyw'}
        </Button>
      </div>

      {/* Theme control mode */}
      <div className="bg-card rounded-2xl border border-border p-5">
        <h2 className="text-sm font-semibold text-foreground mb-3">Tryb zarządzania motywami</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          {[
            { value: 'system', label: 'System-wide', desc: 'Super Admin ustawia jeden motyw dla wszystkich użytkowników' },
            { value: 'per_user', label: 'Per użytkownik', desc: 'Każdy użytkownik wybiera motyw z dostępnej listy' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => handleThemeControl(opt.value)}
              className={[
                'flex-1 text-left p-4 rounded-xl border-2 transition-all',
                settings.theme_control === opt.value
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/30',
              ].join(' ')}
            >
              <div className="flex items-center gap-2 mb-1">
                <div className={[
                  'w-4 h-4 rounded-full border-2 flex items-center justify-center',
                  settings.theme_control === opt.value ? 'border-primary' : 'border-border',
                ].join(' ')}>
                  {settings.theme_control === opt.value && <div className="w-2 h-2 rounded-full bg-primary" />}
                </div>
                <span className="text-sm font-medium text-foreground">{opt.label}</span>
              </div>
              <p className="text-xs text-muted-foreground pl-6">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Import form */}
      {showImport && (
        <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Upload className="w-4 h-4 text-primary" />
            <h2 className="text-base font-semibold text-foreground">Importuj nowy motyw</h2>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Nazwa motywu</label>
            <input
              value={importName}
              onChange={(e) => setImportName(e.target.value)}
              placeholder="np. Motyw Zielony, Dark Ocean..."
              className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Kod CSS motywu</label>
            <textarea
              value={importCss}
              onChange={(e) => setImportCss(e.target.value)}
              placeholder={`Wklej pełny kod CSS motywu z blokiem :root { --background: ...; --primary: ...; } oraz .dark { ... }`}
              rows={12}
              className="w-full rounded-xl border border-border bg-input px-4 py-3 text-sm text-foreground placeholder-muted-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-y"
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              Motyw musi zawierać blok <code className="bg-muted px-1 rounded">:root</code> ze zmiennymi CSS oraz opcjonalnie blok <code className="bg-muted px-1 rounded">.dark</code>. Opcjonalnie w <code className="bg-muted px-1 rounded">:root</code> możesz ustawić <code className="bg-muted px-1 rounded">--font-sans</code>{' '}
              (np. <code className="bg-muted px-1 rounded">--font-sans: &apos;Nazwa Czcionki&apos;, sans-serif;</code>) — wtedy aplikacja użyje tej czcionki gdy motyw jest aktywny.
            </p>
          </div>

          {importError && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-xl px-4 py-2.5">{importError}</p>
          )}

          {/* Preview */}
          {importCss.trim() && (
            <div>
              <button
                onClick={() => setShowCssPreview(showCssPreview ? null : importCss)}
                className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                {showCssPreview ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                Podgląd kolorów
              </button>
              {showCssPreview && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {extractColors(importCss).map((c, i) => (
                    <div key={i} className="flex items-center gap-2 bg-muted/50 rounded-xl px-3 py-1.5">
                      <div className="w-5 h-5 rounded-lg shadow-sm border border-white/20" style={{ background: c }} />
                      <span className="text-xs text-muted-foreground font-mono">{c.slice(0, 20)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button onClick={handleImport} loading={importing} size="md">
              Zapisz motyw
            </Button>
            <Button onClick={() => { setShowImport(false); setImportError(''); }} variant="ghost" size="md">
              Anuluj
            </Button>
          </div>
        </div>
      )}

      {/* Modal edycji motywu */}
      {editingTheme && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => !savingEdit && closeEditModal()}>
          <div
            className="bg-card border border-border rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
              <div className="flex items-center gap-2">
                <Pencil className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">Edytuj motyw</h2>
              </div>
              <button
                onClick={closeEditModal}
                disabled={savingEdit}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Nazwa motywu</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="np. Motyw Zielony, Dark Ocean..."
                  className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Kod CSS motywu</label>
                <textarea
                  value={editCss}
                  onChange={(e) => setEditCss(e.target.value)}
                  placeholder=":root { --background: ...; --primary: ...; }"
                  rows={14}
                  className="w-full rounded-xl border border-border bg-input px-4 py-3 text-sm text-foreground placeholder-muted-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-y"
                />
                <p className="text-xs text-muted-foreground mt-1.5">
                  Motyw musi zawierać blok <code className="bg-muted px-1 rounded">:root</code> ze zmiennymi CSS oraz opcjonalnie blok <code className="bg-muted px-1 rounded">.dark</code>. Opcjonalnie ustaw <code className="bg-muted px-1 rounded">--font-sans</code> w <code className="bg-muted px-1 rounded">:root</code>, aby zmienić czcionkę aplikacji przy tym motywie.
                </p>
              </div>
              {editError && (
                <p className="text-sm text-destructive bg-destructive/10 rounded-xl px-4 py-2.5">{editError}</p>
              )}
            </div>
            <div className="flex gap-3 p-4 border-t border-border shrink-0">
              <Button onClick={handleSaveEdit} loading={savingEdit} size="md" className="flex-1 sm:flex-none">
                Zapisz zmiany
              </Button>
              <Button onClick={closeEditModal} variant="ghost" size="md" disabled={savingEdit}>
                Anuluj
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Themes grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-border bg-card overflow-hidden animate-pulse">
              <div className="h-20 bg-muted" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-muted rounded w-2/3" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : themes.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Palette className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Brak motywów. Zaimportuj pierwszy motyw.</p>
        </div>
      ) : (
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-4">
            Dostępne motywy ({themes.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {themes.map((theme) => (
              <ThemeCard
                key={theme.id}
                theme={theme}
                isActive={activeThemeId === theme.id}
                themeControl={settings.theme_control}
                onEdit={() => openEditModal(theme)}
                onDelete={() => handleDelete(theme.id)}
                onSetDefault={() => handleSetDefault(theme)}
                onApply={() => setActiveTheme(theme.id, theme.css_code)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
