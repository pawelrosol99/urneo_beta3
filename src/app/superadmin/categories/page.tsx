'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import {
  Globe, Plus, Trash2, Tag, ChevronDown, ChevronRight,
  FolderOpen, Layers, PackageCheck, X, Check,
} from 'lucide-react';
import { getCategoriesDataAction, addCategoryAction, deleteCategoryAction, addCategoryGroupAction, deleteCategoryGroupAction } from '@/modules/categories/categories.actions';
import type { Category, CategoryGroup } from '@/types';

function GlobalBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-blue-500 bg-blue-50 dark:bg-blue-950 dark:text-blue-300 rounded-md px-1.5 py-0.5">
      <Globe className="w-2.5 h-2.5" />
      Globalna
    </span>
  );
}

export default function SuperAdminCategoriesPage() {
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupForm, setGroupForm] = useState<{ name: string; is_products_type: boolean; type: 'PRODUCT' | 'SERVICE' }>({ 
    name: '', 
    is_products_type: false,
    type: 'PRODUCT'
  });
  const [groupSaving, setGroupSaving] = useState(false);
  const [groupError, setGroupError] = useState('');

  const [showCatForm, setShowCatForm] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', group_id: '', parent_id: '' });
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState('');

  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const data = await getCategoriesDataAction();
        if (mounted) {
          setGroups(data.groups);
          setExpandedGroups(new Set(data.groups.map((x: CategoryGroup) => x.id)));
          setCategories(data.categories);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    init();
    return () => { mounted = false; };
  }, []);

  function toggleGroup(id: string) {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleAddGroup(e: React.FormEvent) {
    e.preventDefault();
    setGroupSaving(true);
    setGroupError('');
    try {
      await addCategoryGroupAction({
        name: groupForm.name,
        is_products_type: groupForm.is_products_type,
        type: groupForm.type,
      });
      setShowGroupForm(false);
      setGroupForm({ name: '', is_products_type: false, type: 'PRODUCT' });
      window.location.reload();
    } catch (err) {
      setGroupError('Błąd zapisu');
    }
    setGroupSaving(false);
  }

  async function handleDeleteGroup(id: string) {
    if (!confirm('Czy na pewno usunąć tę grupę? Usunięte zostaną również wszystkie jej kategorie.')) return;
    try {
      await deleteCategoryGroupAction(id);
      window.location.reload();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDeleteCategory(id: string) {
    if (!confirm('Czy na pewno usunąć tę kategorię?')) return;
    try {
      await deleteCategoryAction(id);
      window.location.reload();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    setCatSaving(true);
    setCatError('');
    try {
      await addCategoryAction({
        name: catForm.name,
        group_id: catForm.group_id,
        parent_id: catForm.parent_id || null,
        is_global: true
      });
      setShowCatForm(false);
      setCatForm({ name: '', group_id: '', parent_id: '' });
      window.location.reload();
    } catch (err) {
      const error = err as Error;
      setCatError(error.message || 'Błąd zapisu');
    }
    setCatSaving(false);
  }

  const rootCats = (groupId: string) => categories.filter((c) => !c.parent_id && c.group_id === groupId);
  const subCats = (parentId: string) => categories.filter((c) => c.parent_id === parentId);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const selectedGroupCats = catForm.group_id ? categories.filter((c) => !c.parent_id && c.group_id === catForm.group_id) : [];

  return (
    <div className="flex flex-col gap-8 max-w-5xl">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
          <Globe className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Kategorie i sklepy</h1>
          <p className="text-muted-foreground text-sm">Globalne grupy kategorii widoczne w całym systemie</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* LEFT: Groups + inline add */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <Layers className="w-4 h-4 text-muted-foreground" />
              Grupy kategorii
              <span className="text-xs font-normal text-muted-foreground ml-1">({groups.length})</span>
            </h2>
            {!showGroupForm && (
              <button
                onClick={() => setShowGroupForm(true)}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Nowa grupa
              </button>
            )}
          </div>

          {/* Inline add group form */}
          {showGroupForm && (
            <form onSubmit={handleAddGroup} className="bg-card rounded-2xl border-2 border-primary/30 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-blue-400" />
                  Nowa grupa globalna
                </p>
                <button type="button" onClick={() => { setShowGroupForm(false); setGroupError(''); }} className="p-1 rounded-lg hover:bg-muted transition-colors">
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>

              {groupError && <p className="text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-2">{groupError}</p>}

              <Input
                placeholder="Nazwa grupy, np. Elektronika"
                value={groupForm.name}
                onChange={(e) => setGroupForm((f) => ({ ...f, name: e.target.value }))}
                required
              />

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1">Typ grupy</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setGroupForm({ ...groupForm, type: 'PRODUCT', is_products_type: true })}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      groupForm.type === 'PRODUCT' 
                        ? 'bg-primary/10 border-primary text-primary shadow-sm shadow-primary/10' 
                        : 'border-border bg-muted/5 text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    Produkty
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupForm({ ...groupForm, type: 'SERVICE', is_products_type: false })}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      groupForm.type === 'SERVICE' 
                        ? 'bg-primary/10 border-primary text-primary shadow-sm shadow-primary/10' 
                        : 'border-border bg-muted/5 text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    Usługi
                  </button>
                </div>
              </div>

              {groupForm.type === 'PRODUCT' && (
                <label className="flex items-start gap-2.5 cursor-pointer group/cb p-2 rounded-xl hover:bg-muted/50 transition-colors">
                  <div
                    className={[
                      'w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all',
                      groupForm.is_products_type ? 'bg-primary border-primary' : 'border-border group-hover/cb:border-primary',
                    ].join(' ')}
                    onClick={() => setGroupForm((f) => ({ ...f, is_products_type: !f.is_products_type }))}
                  >
                    {groupForm.is_products_type && <Check className="w-3 h-3 text-primary-foreground" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">Widoczne w magazynie</p>
                    <p className="text-[10px] text-muted-foreground leading-tight">Pozwala oddziałom na przypisywanie produktów do tej grupy</p>
                  </div>
                </label>
              )}

              <div className="flex gap-2 pt-1">
                <Button type="submit" size="sm" loading={groupSaving} fullWidth>
                  <Check className="w-3.5 h-3.5" />
                  Utwórz grupę
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => { setShowGroupForm(false); setGroupError(''); }}>Anuluj</Button>
              </div>
            </form>
          )}

          {/* Groups list */}
          <div className="flex flex-col gap-2">
            {groups.length === 0 && !showGroupForm && (
              <div className="text-center py-10 text-muted-foreground bg-card rounded-2xl border border-dashed border-border">
                <Layers className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Brak grup kategorii</p>
                <p className="text-xs mt-1">Kliknij &bdquo;Nowa grupa&quot; aby dodać pierwszą</p>
              </div>
            )}

            {groups.map((g) => (
              <div key={g.id} className="bg-card rounded-xl border border-border p-3 flex items-center gap-3 group hover:border-primary/30 hover:shadow-sm transition-all">
                <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  <FolderOpen className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground truncate">{g.name}</span>
                    <GlobalBadge />
                    {g.type === 'SERVICE' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-500 bg-amber-500/10 rounded-md px-1.5 py-0.5 border border-amber-500/20">
                        <Tag className="w-2.5 h-2.5" />
                        Usługi
                      </span>
                    ) : g.is_products_type && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-primary bg-primary/10 rounded-md px-1.5 py-0.5 border border-primary/20">
                        <PackageCheck className="w-2.5 h-2.5" />
                        Produkty
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {rootCats(g.id).length} kat. · {categories.filter((c) => c.group_id === g.id).length} łącznie
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteGroup(g.id)}
                  className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-muted-foreground/50 hover:text-destructive transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: Categories tree + inline add */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <Tag className="w-4 h-4 text-muted-foreground" />
              Kategorie globalne
              <span className="text-xs font-normal text-muted-foreground ml-1">({categories.length})</span>
            </h2>
            {!showCatForm && groups.length > 0 && (
              <button
                onClick={() => setShowCatForm(true)}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Nowa kategoria
              </button>
            )}
          </div>

          {/* Inline add category form */}
          {showCatForm && (
            <form onSubmit={handleAddCategory} className="bg-card rounded-2xl border-2 border-primary/30 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-blue-400" />
                  Nowa kategoria globalna
                </p>
                <button type="button" onClick={() => { setShowCatForm(false); setCatError(''); }} className="p-1 rounded-lg hover:bg-muted transition-colors">
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>

              {catError && <p className="text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-2">{catError}</p>}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1">Grupa *</label>
                  <select
                    value={catForm.group_id}
                    onChange={(e) => setCatForm((f) => ({ ...f, group_id: e.target.value, parent_id: '' }))}
                    required
                    className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                  >
                    <option value="">Wybierz grupę</option>
                    {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1">Kategoria nadrzędna</label>
                  <select
                    value={catForm.parent_id}
                    onChange={(e) => setCatForm((f) => ({ ...f, parent_id: e.target.value }))}
                    disabled={!catForm.group_id}
                    className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary disabled:opacity-40"
                  >
                    <option value="">Brak (główna)</option>
                    {selectedGroupCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <Input
                placeholder="Nazwa kategorii, np. Smartfony"
                value={catForm.name}
                onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                required
              />

              <div className="flex gap-2">
                <Button type="submit" size="sm" loading={catSaving} fullWidth>
                  <Check className="w-3.5 h-3.5" />
                  Utwórz kategorię
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => { setShowCatForm(false); setCatError(''); }}>Anuluj</Button>
              </div>
            </form>
          )}

          {/* Category tree per group */}
          {groups.length === 0 && (
            <div className="text-center py-10 text-muted-foreground bg-card rounded-2xl border border-dashed border-border">
              <Tag className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Najpierw utwórz grupę kategorii</p>
            </div>
          )}

          <div className="flex flex-col gap-3">
            {groups.map((group) => {
              const roots = rootCats(group.id);
              const isExpanded = expandedGroups.has(group.id);
              return (
                <div key={group.id} className="bg-card rounded-2xl border border-border overflow-hidden">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleGroup(group.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleGroup(group.id); }}
                    className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors select-none"
                  >
                    <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <FolderOpen className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="flex-1 flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-foreground">{group.name}</span>
                      <GlobalBadge />
                      {group.type === 'SERVICE' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-500 bg-amber-500/10 rounded-md px-1.5 py-0.5 border border-amber-500/20">
                          <Tag className="w-2.5 h-2.5" />
                          Usługi
                        </span>
                      ) : group.is_products_type && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-primary bg-primary/10 rounded-md px-1.5 py-0.5 border border-primary/20">
                          <PackageCheck className="w-2.5 h-2.5" />
                          Produkty
                        </span>
                      )}
                      <Badge variant="gray">{roots.length} kat.</Badge>
                    </div>
                    {isExpanded
                      ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                      : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    }
                  </div>

                  {isExpanded && (
                    <div className="border-t border-border px-4 pb-3 pt-2">
                      {roots.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-3 text-center">Brak kategorii w tej grupie</p>
                      ) : (
                        <div className="flex flex-col gap-1 mt-1">
                          {roots.map((cat) => {
                            const subs = subCats(cat.id);
                            return (
                              <div key={cat.id}>
                                <div className="flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-muted/30 group/cat transition-colors">
                                  <Tag className="w-3.5 h-3.5 text-primary shrink-0" />
                                  <span className="text-sm text-foreground flex-1">{cat.name}</span>
                                  <GlobalBadge />
                                  {subs.length > 0 && <span className="text-[10px] text-muted-foreground">{subs.length} podkat.</span>}
                                  <button
                                    onClick={() => handleDeleteCategory(cat.id)}
                                    className="p-1 rounded opacity-0 group-hover/cat:opacity-100 hover:bg-destructive/10 text-muted-foreground/40 hover:text-destructive transition-all"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>

                                {subs.map((sub) => (
                                  <div key={sub.id} className="flex items-center gap-2 py-1 pl-8 pr-2 rounded-lg hover:bg-muted/30 group/sub transition-colors">
                                    <div className="w-1 h-1 rounded-full bg-border shrink-0" />
                                    <Tag className="w-3 h-3 text-muted-foreground shrink-0" />
                                    <span className="text-xs text-muted-foreground flex-1">{sub.name}</span>
                                    <GlobalBadge />
                                    <button
                                      onClick={() => handleDeleteCategory(sub.id)}
                                      className="p-1 rounded opacity-0 group-hover/sub:opacity-100 hover:bg-destructive/10 text-muted-foreground/40 hover:text-destructive transition-all"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
