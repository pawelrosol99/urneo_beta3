'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FileText, Plus, Trash2, ChevronDown, ChevronRight, FolderOpen, Folder, X } from 'lucide-react';
import {
  getDocumentCategoriesAction,
  addDocumentCategoryAction,
  deleteDocumentCategoryAction,
  type DocumentCategory,
} from '@/modules/documents/documents.actions';

export default function SuperAdminDocumentsPage() {
  const [categories, setCategories] = useState<DocumentCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formParentId, setFormParentId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getDocumentCategoriesAction();
      setCategories(data);
      if (data.length) setExpanded((prev) => new Set([...prev, ...data.map((c) => c.id)]));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await addDocumentCategoryAction({ name: formName, parent_id: formParentId });
      setShowForm(false);
      setFormName('');
      setFormParentId(null);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Błąd zapisu');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Usunąć tę kategorię i wszystkie podkategorie?')) return;
    try {
      await deleteDocumentCategoryAction(id);
      await load();
    } catch (err) {
      console.error(err);
    }
  }

  function flattenCats(cats: DocumentCategory[], level = 0): { id: string; name: string; level: number }[] {
    const out: { id: string; name: string; level: number }[] = [];
    cats.forEach((c) => {
      out.push({ id: c.id, name: c.name, level });
      if (c.children?.length) out.push(...flattenCats(c.children, level + 1));
    });
    return out;
  }
  const flatCategories = flattenCats(categories);

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function renderCategory(cat: DocumentCategory, depth: number) {
    const hasChildren = cat.children && cat.children.length > 0;
    const isExpanded = expanded.has(cat.id);
    return (
      <div key={cat.id} className="flex flex-col">
        <div
          className="flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-muted/50 group border border-transparent hover:border-border"
          style={{ paddingLeft: `${depth * 12 + 12}px` }}
        >
          <button type="button" onClick={() => toggleExpand(cat.id)} className="p-0.5 rounded">
            {hasChildren ? (
              isExpanded ? (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              )
            ) : (
              <span className="w-4 inline-block" />
            )}
          </button>
          {hasChildren ? (
            <FolderOpen className="w-4 h-4 text-primary shrink-0" />
          ) : (
            <Folder className="w-4 h-4 text-muted-foreground shrink-0" />
          )}
          <span className="text-sm font-medium text-foreground">{cat.name}</span>
          <button
            type="button"
            onClick={() => handleDelete(cat.id)}
            className="ml-auto p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
        {hasChildren && isExpanded && cat.children!.map((c) => renderCategory(c, depth + 1))}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 max-w-3xl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
          <FileText className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Kategorie dokumentów</h1>
          <p className="text-muted-foreground text-sm">Globalne kategorie i podkategorie wzorów dokumentów</p>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h2 className="font-semibold text-foreground">Kategorie i podkategorie</h2>
          {!showForm && (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => { setFormParentId(null); setShowForm(true); }}>
                <Plus className="w-3.5 h-3.5" />
                Nowa kategoria
              </Button>
              <Button size="sm" onClick={() => setShowForm(true)}>
                <Plus className="w-3.5 h-3.5" />
                Nowa podkategoria
              </Button>
            </div>
          )}
        </div>

        {showForm && (
          <form onSubmit={handleAdd} className="p-4 border-b border-border bg-muted/20 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-medium text-foreground/70 mb-1">Nazwa</label>
              <Input
                placeholder="Nazwa kategorii lub podkategorii"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
              />
            </div>
            <div className="w-48">
              <label className="block text-xs font-medium text-foreground/70 mb-1">Rodzic (opcjonalnie)</label>
              <select
                value={formParentId ?? ''}
                onChange={(e) => setFormParentId(e.target.value || null)}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm"
              >
                <option value="">— kategoria główna —</option>
                {flatCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.level ? '  '.repeat(c.level) + '→ ' : ''}{c.name}</option>
                ))}
              </select>
            </div>
            {formError && <p className="text-sm text-destructive w-full">{formError}</p>}
            <div className="flex gap-2">
              <Button type="submit" size="sm" loading={saving}>Dodaj</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => { setShowForm(false); setFormError(''); }}>Anuluj</Button>
            </div>
          </form>
        )}

        <div className="p-2 min-h-[120px]">
          {categories.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
              <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Brak kategorii</p>
              <p className="text-xs mt-1">Dodaj pierwszą kategorię dokumentów</p>
            </div>
          ) : (
            categories.map((c) => renderCategory(c, 0))
          )}
        </div>
      </div>
    </div>
  );
}
