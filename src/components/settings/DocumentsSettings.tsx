'use client';

import { useState, useEffect, useCallback } from 'react';
import { FileText, Plus, FolderOpen, Folder, ChevronDown, ChevronRight } from 'lucide-react';
import {
  getDocumentCategoriesAction,
  getDocumentTemplatesAction,
  createDocumentTemplateAction,
  updateDocumentTemplateAction,
  deleteDocumentTemplateAction,
  type DocumentCategory,
  type DocumentTemplate,
  type DocumentTemplateContent,
} from '@/modules/documents/documents.actions';
import { runDeduped } from '@/lib/inflight-promise';
import { DocumentEditorModal } from '@/components/documents/DocumentEditorModal';
import { toast } from 'sonner';

const defaultContent: DocumentTemplateContent = {
  layers: [],
  width: 595,
  height: 842,
};

interface Props {
  branchId?: string | null;
  shopId?: string | null;
  isAdmin: boolean;
}

export function DocumentsSettings({ branchId, shopId, isAdmin }: Props) {
  const [categories, setCategories] = useState<DocumentCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<DocumentTemplate | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;

  const loadCategories = useCallback(async () => {
    try {
      const data = await getDocumentCategoriesAction();
      setCategories(data);
      setExpanded(new Set(data.map((c) => c.id)));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    setPage(1);
  }, [selectedCategoryId]);

  useEffect(() => {
    if (!selectedCategoryId) {
      setTemplates([]);
      setTotal(0);
      return;
    }
    let mounted = true;
    setTemplatesLoading(true);
    const tk = `${selectedCategoryId}\t${branchId ?? ''}\t${shopId ?? ''}\t${page}`;
    runDeduped('document-templates', tk, () =>
      getDocumentTemplatesAction(selectedCategoryId, {
        branchId: branchId ?? undefined,
        shopId: shopId ?? undefined,
        page,
        pageSize,
      })
    )
      .then((res) => {
        if (mounted) {
          setTemplates(res.data);
          setTotal(res.total);
        }
      })
      .catch(() => {
        if (mounted) {
          setTemplates([]);
          setTotal(0);
        }
      })
      .finally(() => {
        if (mounted) setTemplatesLoading(false);
      });
    return () => { mounted = false; };
  }, [selectedCategoryId, branchId, shopId, page]);

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleNewDocument() {
    if (!selectedCategoryId) {
      toast.error('Wybierz kategorię');
      return;
    }
    setEditingTemplate(null);
    setEditorOpen(true);
  }

  function handleEditTemplate(t: DocumentTemplate) {
    setEditingTemplate(t);
    setEditorOpen(true);
  }

  async function handleSaveTemplate(
    name: string,
    orientation: 'portrait' | 'landscape',
    content: DocumentTemplateContent
  ) {
    if (!selectedCategoryId) return;
    try {
      if (editingTemplate) {
        await updateDocumentTemplateAction(editingTemplate.id, { name, orientation, content });
        toast.success('Wzór zaktualizowany');
      } else {
        await createDocumentTemplateAction({
          document_category_id: selectedCategoryId,
          name,
          orientation,
          content,
          branch_id: branchId ?? null,
          shop_id: shopId ?? null,
        });
        toast.success('Wzór dodany');
      }
      setEditorOpen(false);
      setEditingTemplate(null);
      setTemplatesLoading(true);
      getDocumentTemplatesAction(selectedCategoryId, {
        branchId: branchId ?? undefined,
        shopId: shopId ?? undefined,
        page,
        pageSize,
      })
        .then((res) => {
          setTemplates(res.data);
          setTotal(res.total);
        })
        .finally(() => setTemplatesLoading(false));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Błąd zapisu');
    }
  }

  async function handleDeleteTemplate(id: string) {
    if (!confirm('Usunąć ten wzór dokumentu?')) return;
    try {
      await deleteDocumentTemplateAction(id);
      toast.success('Wzór usunięty');
      if (selectedCategoryId)
        setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Błąd');
    }
  }

  function renderCategory(cat: DocumentCategory, depth: number) {
    const hasChildren = cat.children && cat.children.length > 0;
    const isExpanded = expanded.has(cat.id);
    const isSelected = selectedCategoryId === cat.id;
    return (
      <div key={cat.id}>
        <button
          type="button"
          onClick={() => setSelectedCategoryId(cat.id)}
          className={`w-full flex items-center gap-2 py-2 px-2 rounded-lg text-left transition-colors ${isSelected ? 'bg-primary/15 text-primary' : 'hover:bg-muted/50'}`}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
        >
          <span
            onClick={(e) => { e.stopPropagation(); toggleExpand(cat.id); }}
            className="p-0.5 rounded shrink-0 inline-flex items-center justify-center cursor-pointer hover:bg-muted"
          >
            {hasChildren ? (
              isExpanded ? (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              )
            ) : (
              <span className="w-4 inline-block" />
            )}
          </span>
          {hasChildren ? (
            <FolderOpen className="w-4 h-4 shrink-0 text-primary" />
          ) : (
            <Folder className="w-4 h-4 shrink-0 text-muted-foreground" />
          )}
          <span className="text-sm font-medium truncate">{cat.name}</span>
        </button>
        {hasChildren && isExpanded && cat.children!.map((c) => renderCategory(c, depth + 1))}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 bg-card rounded-2xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            Kategorie dokumentów
          </h3>
        </div>
        <div className="p-2 max-h-[400px] overflow-y-auto">
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Brak kategorii</p>
          ) : (
            categories.map((c) => renderCategory(c, 0))
          )}
        </div>
      </div>

      <div className="lg:col-span-2 bg-card rounded-2xl border border-border overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold text-foreground">
            {selectedCategoryId ? 'Wzory dokumentów' : 'Wybierz kategorię'}
          </h3>
          {selectedCategoryId && isAdmin && (
            <button
              type="button"
              onClick={handleNewDocument}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" />
              Nowy dokument
            </button>
          )}
        </div>
        <div className="p-4 flex-1 min-h-[200px]">
          {!selectedCategoryId && (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Folder className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">Wybierz kategorię z listy po lewej</p>
            </div>
          )}
          {selectedCategoryId && templatesLoading && (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {selectedCategoryId && !templatesLoading && (
            <div className="flex flex-col gap-2">
              {total > pageSize && (
                <div className="flex items-center justify-end gap-2 pb-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="px-2.5 py-1 rounded-lg border border-border text-xs text-muted-foreground disabled:opacity-50"
                  >
                    Poprzednia
                  </button>
                  <span className="text-xs text-muted-foreground">
                    Strona {page} / {Math.max(1, Math.ceil(total / pageSize))}
                  </span>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page >= Math.ceil(total / pageSize)}
                    className="px-2.5 py-1 rounded-lg border border-border text-xs text-muted-foreground disabled:opacity-50"
                  >
                    Następna
                  </button>
                </div>
              )}
              {templates.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
                  <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Brak wzorów w tej kategorii</p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleNewDocument}
                      className="mt-3 text-sm font-medium text-primary hover:underline"
                    >
                      Dodaj pierwszy wzór
                    </button>
                  )}
                </div>
              ) : (
                templates.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between py-3 px-4 rounded-xl border border-border hover:border-primary/40 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-5 h-5 text-primary shrink-0" />
                      <span className="font-medium text-foreground truncate">{t.name}</span>
                      <span className="text-xs text-muted-foreground shrink-0">{t.orientation === 'portrait' ? 'Pion' : 'Poziom'}</span>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => handleEditTemplate(t)}
                          className="px-2 py-1 rounded-lg text-sm text-primary hover:bg-primary/10"
                        >
                          Edytuj
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(t.id)}
                          className="px-2 py-1 rounded-lg text-sm text-destructive hover:bg-destructive/10"
                        >
                          Usuń
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {editorOpen && selectedCategoryId && (
        <DocumentEditorModal
          branchId={branchId || null}
          initialName={editingTemplate?.name ?? ''}
          initialOrientation={editingTemplate?.orientation ?? 'portrait'}
          initialContent={editingTemplate?.content ?? defaultContent}
          onClose={() => { setEditorOpen(false); setEditingTemplate(null); }}
          onSave={handleSaveTemplate}
        />
      )}
    </div>
  );
}
