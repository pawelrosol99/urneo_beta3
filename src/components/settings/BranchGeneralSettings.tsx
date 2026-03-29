'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Flower2, Plus, Pencil, Trash2, Check, X, Palette } from 'lucide-react';
import { getBranchGeneralSettingsBundleAction } from '@/modules/settings/settings-bundles.actions';
import {
  getBranchFuneralLinksAction,
  addBranchFuneralLinkAction,
  updateBranchFuneralLinkAction,
  deleteBranchFuneralLinkAction,
  type BranchFuneralLink,
} from '@/modules/funeral-links/funeral-links.actions';
import { updateBranchFuneralEventColorsAction } from '@/modules/funerals/funerals.actions';
import { runDeduped } from '@/lib/inflight-promise';
import {
  FUNERAL_EVENT_TYPES,
  DEFAULT_EVENT_COLORS,
  type BranchFuneralEventColors,
  type FuneralEventTypeKey,
} from '@/modules/funerals/funerals.event-colors';
import type { Category, CategoryGroup, Branch } from '@/types';
import { BillingCycleSettings } from './BillingCycleSettings';
import { updateBranchBillingCycleDayAction } from '@/modules/branches/branches.actions';

const EVENT_LABELS: Record<FuneralEventTypeKey, string> = {
  BODY_PICKUP: 'Wyjazd',
  FAREWELL: 'Pożegnanie',
  CREMATION: 'Kremacja',
  MASS: 'Msza',
};

const PRESET_COLORS = [
  '#3b82f6', '#22c55e', '#ef4444', '#f59e0b', '#8b5cf6', '#ec4899',
  '#06b6d4', '#84cc16', '#f97316', '#6366f1', '#14b8a6', '#a855f7',
  '#64748b', '#0ea5e9', '#e11d48',
];

const inp =
  'rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground disabled:opacity-40';

interface Props {
  branch: Branch;
  isAdmin: boolean;
}

function buildCategoryOptions(categories: Category[], groups: CategoryGroup[]): { value: string; label: string }[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const groupById = new Map(groups.map((g) => [g.id, g]));

  return categories
    .map((c) => {
      const group = groupById.get(c.group_id);
      const parent = c.parent_id ? byId.get(c.parent_id) : null;
      const groupName = group?.name ?? '';
      const parentPart = parent ? `${parent.name} › ` : '';
      const label = groupName ? `${groupName} › ${parentPart}${c.name}` : `${parentPart}${c.name}`;
      return { value: c.id, label };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
}

function getLinkCategoryLabel(link: BranchFuneralLink): string {
  const c = link.category;
  if (!c) return '—';
  const groupName = c.group?.name ?? '';
  const parentPart = c.parent ? `${c.parent.name} › ` : '';
  return groupName ? `${groupName} › ${parentPart}${c.name}` : `${parentPart}${c.name}`;
}

export function BranchGeneralSettings({ branch, isAdmin }: Props) {
  const [links, setLinks] = useState<BranchFuneralLink[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [addName, setAddName] = useState('');
  const [addCategoryId, setAddCategoryId] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [eventColors, setEventColors] = useState<BranchFuneralEventColors>(DEFAULT_EVENT_COLORS);
  const [colorsSaving, setColorsSaving] = useState(false);

  const refreshLinksOnly = useCallback(async () => {
    try {
      const data = await getBranchFuneralLinksAction(branch.id);
      setLinks(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd pobierania powiązań');
    }
  }, [branch.id]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await runDeduped(
        'branch-general-settings',
        `${branch.id}\0${branch.company_id}`,
        () => getBranchGeneralSettingsBundleAction(branch.id, branch.company_id)
      );
      setLinks(data.links);
      setCategories(data.categories);
      setGroups(data.groups);
      setEventColors(data.eventColors);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd ładowania ustawień');
      setEventColors(DEFAULT_EVENT_COLORS);
    } finally {
      setLoading(false);
    }
  }, [branch.id, branch.company_id]);

  useEffect(() => {
    load();
  }, [load]);

  const categoryOptions = buildCategoryOptions(categories, groups);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!addName.trim()) {
      toast.error('Podaj nazwę powiązania');
      return;
    }
    if (!addCategoryId) {
      toast.error('Wybierz kategorię lub podkategorię');
      return;
    }
    try {
      setSubmitting(true);
      await addBranchFuneralLinkAction(branch.id, addName.trim(), addCategoryId);
      toast.success('Powiązanie dodane');
      setAddName('');
      setAddCategoryId('');
      await refreshLinksOnly();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd dodawania');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(link: BranchFuneralLink) {
    setEditingId(link.id);
    setEditName(link.name);
    setEditCategoryId(link.category_id);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName('');
    setEditCategoryId('');
  }

  async function saveEdit() {
    if (!editingId) return;
    if (!editName.trim()) {
      toast.error('Podaj nazwę');
      return;
    }
    if (!editCategoryId) {
      toast.error('Wybierz kategorię');
      return;
    }
    try {
      setSubmitting(true);
      await updateBranchFuneralLinkAction(editingId, { name: editName.trim(), category_id: editCategoryId });
      toast.success('Powiązanie zaktualizowane');
      cancelEdit();
      await refreshLinksOnly();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd zapisu');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(link: BranchFuneralLink) {
    if (!confirm(`Usunąć powiązanie "${link.name}"?`)) return;
    try {
      setDeletingId(link.id);
      await deleteBranchFuneralLinkAction(link.id);
      toast.success('Powiązanie usunięte');
      await refreshLinksOnly();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd usuwania');
    } finally {
      setDeletingId(null);
    }
  }

  function setEventColor(type: FuneralEventTypeKey, color: string) {
    setEventColors((prev) => ({ ...prev, [type]: color }));
  }

  async function saveEventColors() {
    try {
      setColorsSaving(true);
      await updateBranchFuneralEventColorsAction(branch.id, eventColors);
      toast.success('Kolory zapisane');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd zapisu kolorów');
    } finally {
      setColorsSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Sekcja 0: Okres rozliczeniowy */}
      <BillingCycleSettings
        entityId={branch.id}
        initialDay={branch.billing_cycle_start_day}
        entityType="BRANCH"
        isAdmin={isAdmin}
        onUpdateAction={updateBranchBillingCycleDayAction}
      />

      {/* Sekcja 1: Powiązania */}
      <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Flower2 className="w-4 h-4 text-primary" />
          Powiązania
        </h2>
        <p className="text-sm text-muted-foreground">
          Nazwa powiązana z kategorią lub podkategorią z magazynu. Przeglądaj i edytuj powiązania.
        </p>
        {isAdmin && (
          <div className="rounded-xl border border-border bg-muted/10 p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" />
              Nowe powiązanie
            </h3>
          <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3 flex-wrap items-end">
            <div className="min-w-[200px] flex-1">
              <label className="block text-xs font-medium text-muted-foreground mb-1">Nazwa</label>
              <input
                type="text"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="np. Wieniec podstawowy"
                className={inp + ' w-full'}
              />
            </div>
            <div className="min-w-[220px] flex-1">
              <label className="block text-xs font-medium text-muted-foreground mb-1">Kategoria / podkategoria</label>
              <select
                value={addCategoryId}
                onChange={(e) => setAddCategoryId(e.target.value)}
                className={inp + ' w-full'}
              >
                <option value="">— Wybierz —</option>
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
            >
              {submitting ? (
                <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Dodaj
            </button>
          </form>
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Powiązania ({links.length})</h3>
        {links.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border border-dashed border-border bg-muted/20 text-muted-foreground">
            <Flower2 className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Brak powiązań. Dodaj pierwsze powiązanie powyżej.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {links.map((link) => (
              <div
                key={link.id}
                className="rounded-xl border border-border bg-card p-4 flex flex-col gap-2 group"
              >
                {editingId === link.id ? (
                  <>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className={inp + ' w-full'}
                      placeholder="Nazwa"
                    />
                    <select
                      value={editCategoryId}
                      onChange={(e) => setEditCategoryId(e.target.value)}
                      className={inp + ' w-full'}
                    >
                      <option value="">— Wybierz —</option>
                      {categoryOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2 mt-1">
                      <button
                        type="button"
                        onClick={saveEdit}
                        disabled={submitting}
                        className="flex-1 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Zapisz
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="py-1.5 px-3 rounded-lg border border-border text-sm font-medium hover:bg-muted"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="font-medium text-foreground">{link.name}</p>
                    <p className="text-xs text-muted-foreground truncate" title={getLinkCategoryLabel(link)}>
                      {getLinkCategoryLabel(link)}
                    </p>
                    {isAdmin && (
                      <div className="flex gap-1 mt-auto pt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => startEdit(link)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                          title="Edytuj"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(link)}
                          disabled={deletingId === link.id}
                          className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 disabled:opacity-50"
                          title="Usuń"
                        >
                          {deletingId === link.id ? (
                            <span className="w-3.5 h-3.5 border-2 border-destructive border-t-transparent rounded-full animate-spin inline-block" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        </div>
      </div>

      {/* Sekcja 2: Kolory wydarzeń */}
      <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Palette className="w-4 h-4 text-primary" />
          Kolory wydarzeń na osi czasu
        </h2>
        <p className="text-sm text-muted-foreground">
          Ustaw kolor dla każdego typu wydarzenia (wyjazd, pożegnanie, kremacja, msza). Kolory będą widoczne na zakładkach i osi czasu w widoku Pogrzeby.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FUNERAL_EVENT_TYPES.map((eventType) => (
            <div key={eventType} className="rounded-xl border border-border bg-muted/10 p-4 flex flex-col gap-3">
              <p className="text-sm font-medium text-foreground">{EVENT_LABELS[eventType]}</p>
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setEventColor(eventType, hex)}
                    className={`w-7 h-7 rounded-lg border-2 transition-all shrink-0 ${
                      eventColors[eventType].toLowerCase() === hex.toLowerCase()
                        ? 'border-foreground scale-110 ring-2 ring-offset-2 ring-offset-background ring-primary'
                        : 'border-border hover:border-foreground/50'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="color"
                    value={eventColors[eventType]}
                    onChange={(e) => setEventColor(eventType, e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border border-border bg-transparent"
                  />
                  <span className="text-xs text-muted-foreground">Własny</span>
                </label>
              </div>
            </div>
          ))}
        </div>
        {isAdmin && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={saveEventColors}
              disabled={colorsSaving}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
            >
              {colorsSaving ? (
                <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              Zapisz kolory
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
