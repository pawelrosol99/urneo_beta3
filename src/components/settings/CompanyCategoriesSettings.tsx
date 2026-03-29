'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import {
  Globe, Building2, Plus, Trash2, ChevronDown, ChevronRight,
  FolderOpen, FolderClosed, Tag, Check, X,
} from 'lucide-react';
import type { CategoryGroup, Category } from '@/types';
import { getCategoriesDataAction, addCategoryAction, deleteCategoryAction } from '@/modules/categories/categories.actions';
import { runDeduped } from '@/lib/inflight-promise';

interface Props {
  companyId: string;
  isAdmin: boolean;
}

interface CategoryNode {
  cat: Category;
  children: CategoryNode[];
}

function buildTree(categories: Category[], groupId: string, parentId: string | null): CategoryNode[] {
  return categories
    .filter((c) => c.group_id === groupId && c.parent_id === parentId)
    .sort((a, b) => {
      // Global first, then local; within same type alphabetically
      if (a.is_global !== b.is_global) return a.is_global ? -1 : 1;
      return a.name.localeCompare(b.name, 'pl');
    })
    .map((cat) => ({
      cat,
      children: buildTree(categories, groupId, cat.id),
    }));
}

// ── Inline add form ────────────────────────────────────────────────
function InlineAddForm({
  onSave,
  onCancel,
  placeholder,
}: {
  onSave: (name: string) => Promise<void>;
  onCancel: () => void;
  placeholder?: string;
}) {
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  async function handleSave() {
    if (!value.trim()) { toast.error('Podaj nazwę kategorii'); return; }
    setSaving(true);
    await onSave(value.trim());
    setSaving(false);
  }

  return (
    <div className="flex items-center gap-2 mt-1">
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') onCancel(); }}
        placeholder={placeholder ?? 'Nazwa kategorii'}
        className="flex-1 rounded-xl border border-primary/50 bg-input px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
      />
      <button
        onClick={handleSave}
        disabled={saving}
        className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50"
      >
        <Check className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={onCancel}
        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ── Recursive category node ────────────────────────────────────────
function CategoryTreeNode({
  node,
  depth,
  companyId,
  isAdmin,
  addingTo,
  setAddingTo,
  onAdd,
  onDelete,
}: {
  node: CategoryNode;
  depth: number;
  companyId: string;
  isAdmin: boolean;
  addingTo: string | null; // 'parent:catId' or 'group:groupId'
  setAddingTo: (key: string | null) => void;
  onAdd: (name: string, groupId: string, parentId: string | null) => Promise<void>;
  onDelete: (id: string, name: string) => Promise<void>;
}) {
  const { cat, children } = node;
  const [expanded, setExpanded] = useState(depth < 2);
  const isLocal = !cat.is_global;
  const addKey = `parent:${cat.id}`;

  const hasChildren = children.length > 0 || addingTo === addKey;

  return (
    <div className={`${depth > 0 ? 'ml-5 border-l border-border pl-3' : ''}`}>
      <div className="flex items-center gap-1.5 group py-1">
        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="w-4 h-4 shrink-0 text-muted-foreground/40 hover:text-muted-foreground transition-colors"
        >
          {hasChildren || children.length > 0
            ? (expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />)
            : <span className="w-3 h-3 inline-block" />
          }
        </button>

        {/* Icon */}
        {cat.is_global
          ? <Globe className="w-3.5 h-3.5 shrink-0 text-blue-500/70" />
          : <Building2 className="w-3.5 h-3.5 shrink-0 text-amber-500/80" />
        }

        {/* Name */}
        <span className={`text-sm flex-1 min-w-0 truncate ${isLocal ? 'text-foreground' : 'text-foreground/90'}`}>
          {cat.name}
        </span>

        {/* Global badge */}
        {cat.is_global && (
          <span className="text-[10px] text-blue-500/60 bg-blue-500/8 border border-blue-500/20 px-1.5 py-0.5 rounded-full font-medium shrink-0">
            globalna
          </span>
        )}

        {/* Action buttons — only visible on hover */}
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          {isAdmin && (
            <button
              onClick={() => setAddingTo(addKey)}
              title="Dodaj podkategorię lokalną"
              className="w-5 h-5 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          )}
          {isAdmin && isLocal && (
            <button
              onClick={() => onDelete(cat.id, cat.name)}
              title="Usuń kategorię"
              className="w-5 h-5 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Children + inline add form */}
      {expanded && (
        <>
          {children.map((child) => (
            <CategoryTreeNode
              key={child.cat.id}
              node={child}
              depth={depth + 1}
              companyId={companyId}
              isAdmin={isAdmin}
              addingTo={addingTo}
              setAddingTo={setAddingTo}
              onAdd={onAdd}
              onDelete={onDelete}
            />
          ))}

          {addingTo === addKey && (
            <div className="ml-5 border-l border-border pl-3">
              <div className="flex items-center gap-1.5 py-1">
                <span className="w-4 h-4 shrink-0" />
                <Tag className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                <InlineAddForm
                  placeholder={`Podkategoria w "${cat.name}"`}
                  onSave={(name) => onAdd(name, cat.group_id, cat.id)}
                  onCancel={() => setAddingTo(null)}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Group section ──────────────────────────────────────────────────
function GroupSection({
  group,
  categories,
  companyId,
  isAdmin,
  addingTo,
  setAddingTo,
  onAdd,
  onDelete,
}: {
  group: CategoryGroup;
  categories: Category[];
  companyId: string;
  isAdmin: boolean;
  addingTo: string | null;
  setAddingTo: (key: string | null) => void;
  onAdd: (name: string, groupId: string, parentId: string | null) => Promise<void>;
  onDelete: (id: string, name: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(true);
  const tree = buildTree(categories, group.id, null);
  const groupAddKey = `group:${group.id}`;

  const localCount = categories.filter((c) => c.group_id === group.id && !c.is_global).length;
  const globalCount = categories.filter((c) => c.group_id === group.id && c.is_global).length;

  return (
    <div className="border border-border rounded-2xl overflow-hidden">
      {/* Group header */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-muted/30 hover:bg-muted/50 transition-colors"
      >
        {open
          ? <FolderOpen className="w-4 h-4 text-primary shrink-0" />
          : <FolderClosed className="w-4 h-4 text-muted-foreground shrink-0" />
        }
        <span className="font-semibold text-sm text-foreground flex-1 text-left">{group.name}</span>
        {group.is_products_type && (
          <span className="text-[10px] text-green-600 bg-green-500/10 border border-green-500/20 px-1.5 py-0.5 rounded-full font-medium">
            produkty
          </span>
        )}
        <span className="text-xs text-muted-foreground">
          {globalCount} globalnych{localCount > 0 ? ` · ${localCount} lokalnych` : ''}
        </span>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="px-4 py-3">
          {tree.length === 0 && addingTo !== groupAddKey && (
            <p className="text-sm text-muted-foreground/60 italic py-2 pl-5">Brak kategorii w tej grupie</p>
          )}

          {tree.map((node) => (
            <CategoryTreeNode
              key={node.cat.id}
              node={node}
              depth={0}
              companyId={companyId}
              isAdmin={isAdmin}
              addingTo={addingTo}
              setAddingTo={setAddingTo}
              onAdd={onAdd}
              onDelete={onDelete}
            />
          ))}

          {/* Inline add at root level of group */}
          {addingTo === groupAddKey && (
            <div className="flex items-center gap-1.5 py-1">
              <span className="w-4 h-4 shrink-0" />
              <Tag className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <InlineAddForm
                placeholder={`Nowa kategoria w "${group.name}"`}
                onSave={(name) => onAdd(name, group.id, null)}
                onCancel={() => setAddingTo(null)}
              />
            </div>
          )}

          {/* Add root category button */}
          {isAdmin && addingTo !== groupAddKey && (
            <button
              onClick={() => setAddingTo(groupAddKey)}
              className="flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-xl text-xs text-muted-foreground hover:text-primary hover:bg-primary/5 border border-dashed border-border hover:border-primary/40 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Dodaj kategorię lokalną
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────
export function CompanyCategoriesSettings({ companyId, isAdmin }: Props) {
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingTo, setAddingTo] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await runDeduped('company-categories-settings', companyId, () => getCategoriesDataAction(companyId));
      setCategories(data.categories);
      setGroups(data.groups);
    } catch (err) {
      toast.error('Błąd pobierania kategorii');
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => { load(); }, [load]);

  async function handleAdd(name: string, groupId: string, parentId: string | null) {
    try {
      await addCategoryAction({
        name,
        group_id: groupId,
        parent_id: parentId,
        is_global: false,
        company_id: companyId,
      });
      toast.success('Kategoria lokalna dodana');
      setAddingTo(null);
      await load();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Błąd dodawania kategorii');
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Usunąć kategorię "${name}"?`)) return;
    try {
      await deleteCategoryAction(id);
      toast.success(`Kategoria "${name}" usunięta`);
      await load();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Błąd usuwania');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <FolderClosed className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">Brak grup kategorii. Grupy tworzone są przez Super Admina.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground bg-muted/30 rounded-2xl px-4 py-2.5 border border-border">
        <div className="flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-blue-500" />
          <span>Kategoria globalna (Super Admin) — tylko do odczytu</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-amber-500" />
          <span>Kategoria lokalna (Twoja firma)</span>
        </div>
      </div>

      {/* Groups */}
      {groups.map((group) => (
        <GroupSection
          key={group.id}
          group={group}
          categories={categories.filter((c) => c.group_id === group.id)}
          companyId={companyId}
          isAdmin={isAdmin}
          addingTo={addingTo}
          setAddingTo={setAddingTo}
          onAdd={handleAdd}
          onDelete={handleDelete}
        />
      ))}
    </div>
  );
}
