'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { ClipboardList, Plus, Loader2, Trash2, GripVertical, Pencil, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  getBranchChecklistsAction,
  createChecklistAction,
  updateChecklistNameAction,
  deleteChecklistAction,
  addChecklistItemAction,
  updateChecklistItemAction,
  deleteChecklistItemAction,
  type Checklist,
  type ChecklistItem
} from '@/modules/checklists/checklists.actions';
import { runDeduped } from '@/lib/inflight-promise';

interface Props {
  branchId: string;
  companyId: string;
  isAdmin: boolean;
}

const inp =
  'rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground disabled:opacity-40';

export function ChecklistSettings({ branchId, companyId, isAdmin }: Props) {
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingChecklistId, setEditingChecklistId] = useState<string | null>(null);
  const [editingChecklistName, setEditingChecklistName] = useState('');
  const [addingItemForId, setAddingItemForId] = useState<string | null>(null);
  const [newItemContent, setNewItemContent] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemContent, setEditingItemContent] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await runDeduped('branch-checklists', branchId, () => getBranchChecklistsAction(branchId));
      setChecklists(data);
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd pobierania list');
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreateChecklist(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Nazwa jest wymagana');
      return;
    }
    try {
      setSubmitting(true);
      await createChecklistAction(branchId, newName.trim());
      toast.success('Check lista utworzona');
      setNewName('');
      await load();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd tworzenia');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateChecklistName(checklistId: string) {
    const name = editingChecklistName.trim();
    if (!name) {
      toast.error('Nazwa jest wymagana');
      return;
    }
    try {
      setSubmitting(true);
      await updateChecklistNameAction(checklistId, name);
      toast.success('Nazwa zaktualizowana');
      setEditingChecklistId(null);
      await load();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd zapisu');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteChecklist(checklistId: string) {
    if (!confirm('Czy na pewno usunąć tę check listę?')) return;
    try {
      setDeletingId(checklistId);
      await deleteChecklistAction(checklistId);
      toast.success('Check lista usunięta');
      await load();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd usuwania');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleAddItem(checklistId: string) {
    if (!newItemContent.trim()) {
      toast.error('Treść pozycji jest wymagana');
      return;
    }
    try {
      setSubmitting(true);
      await addChecklistItemAction(checklistId, newItemContent.trim());
      toast.success('Pozycja dodana');
      setNewItemContent('');
      setAddingItemForId(null);
      await load();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd dodawania');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateItem(itemId: string) {
    const content = editingItemContent.trim();
    if (!content) {
      toast.error('Treść pozycji jest wymagana');
      return;
    }
    try {
      setSubmitting(true);
      await updateChecklistItemAction(itemId, content);
      toast.success('Pozycja zaktualizowana');
      setEditingItemId(null);
      await load();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd zapisu');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteItem(itemId: string) {
    try {
      await deleteChecklistItemAction(itemId);
      toast.success('Pozycja usunięta');
      await load();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd usuwania');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {isAdmin && (
        <form onSubmit={handleCreateChecklist} className="flex flex-wrap items-end gap-3 p-4 bg-muted/20 rounded-2xl border border-border">
          <div className="min-w-[200px] flex-1">
            <label className="block text-xs text-foreground/60 mb-1.5">Nowa check lista</label>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="np. Kontrola otwarcia sklepu"
              className={`${inp} w-full`}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Utwórz
          </button>
        </form>
      )}

      {checklists.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-2xl">
          <ClipboardList className="w-9 h-9 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Brak check list</p>
          <p className="text-xs mt-1">Utwórz pierwszą check listę, aby móc dodawać pozycje</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {checklists.map((cl) => (
            <div
              key={cl.id}
              className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col min-h-[180px]"
            >
              <div className="p-3 border-b border-border bg-muted/20 flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {editingChecklistId === cl.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        value={editingChecklistName}
                        onChange={(e) => setEditingChecklistName(e.target.value)}
                        className={`${inp} flex-1 min-w-0 text-sm py-1.5`}
                        placeholder="Nazwa"
                        autoFocus
                      />
                      <Button size="sm" variant="ghost" className="shrink-0 h-8 w-8 p-0" onClick={() => handleUpdateChecklistName(cl.id)} disabled={submitting}>
                        <Check className="w-3.5 h-3.5 text-green-600" />
                      </Button>
                      <Button size="sm" variant="ghost" className="shrink-0 h-8 w-8 p-0" onClick={() => setEditingChecklistId(null)}>
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <p className="font-medium text-foreground text-sm truncate">{cl.name}</p>
                      <p className="text-xs text-muted-foreground">#{cl.checklist_number}</p>
                    </>
                  )}
                </div>
                {isAdmin && editingChecklistId !== cl.id && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => { setEditingChecklistId(cl.id); setEditingChecklistName(cl.name); }} title="Edytuj nazwę">
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => handleDeleteChecklist(cl.id)} disabled={deletingId === cl.id} title="Usuń">
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                )}
              </div>
              <div className="p-3 flex-1 flex flex-col min-h-0">
                <ul className="space-y-1.5 text-sm text-foreground flex-1 overflow-y-auto max-h-[200px]">
                  {cl.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-1.5 group">
                      <GripVertical className="w-3 h-3 text-muted-foreground/40 shrink-0" />
                      {editingItemId === item.id ? (
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          <input
                            value={editingItemContent}
                            onChange={(e) => setEditingItemContent(e.target.value)}
                            className={`${inp} flex-1 min-w-0 py-1 text-xs`}
                            placeholder="Treść"
                            autoFocus
                          />
                          <Button size="sm" variant="ghost" className="h-6 w-6 p-0 shrink-0" onClick={() => handleUpdateItem(item.id)} disabled={submitting}>
                            <Check className="w-3 h-3 text-green-600" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-6 w-6 p-0 shrink-0" onClick={() => setEditingItemId(null)}>
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <span className="flex-1 truncate">{item.content}</span>
                          {isAdmin && (
                            <div className="flex items-center gap-0 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                              <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => { setEditingItemId(item.id); setEditingItemContent(item.content); }} title="Edytuj">
                                <Pencil className="w-3 h-3" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => handleDeleteItem(item.id)} title="Usuń">
                                <Trash2 className="w-3 h-3 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
                {isAdmin && (
                  <div className="mt-2 pt-2 border-t border-border">
                    {addingItemForId === cl.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          value={newItemContent}
                          onChange={(e) => setNewItemContent(e.target.value)}
                          placeholder="Nowa pozycja"
                          className={`${inp} flex-1 min-w-0 py-1.5 text-sm`}
                          autoFocus
                        />
                        <Button size="sm" variant="ghost" className="shrink-0" onClick={() => handleAddItem(cl.id)} disabled={submitting}>
                          <Check className="w-4 h-4 text-green-600" />
                        </Button>
                        <Button size="sm" variant="ghost" className="shrink-0" onClick={() => { setAddingItemForId(null); setNewItemContent(''); }}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingItemForId(cl.id)}
                        className="flex items-center gap-1.5 text-xs text-primary hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Dodaj pozycję
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
