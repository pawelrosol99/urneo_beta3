'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { toast } from 'sonner';
import { Pencil, Trash2, Check, X, Plus } from 'lucide-react';
import {
  getNoticeCategoriesAction,
  addNoticeCategoryAction,
  updateNoticeCategoryAction,
  deleteNoticeCategoryAction,
  getNoticeSubcategoriesAction,
  addNoticeSubcategoryAction,
  updateNoticeSubcategoryAction,
  deleteNoticeSubcategoryAction,
  type NoticeCategory,
  type NoticeSubcategory,
} from '@/modules/notices/notices.actions';

export default function SuperAdminNoticesPage() {
  const [categories, setCategories] = useState<NoticeCategory[]>([]);
  const [subcategories, setSubcategories] = useState<Record<string, NoticeSubcategory[]>>({});
  const [loading, setLoading] = useState(true);

  // Edycja kategorii
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');

  // Edycja podkategorii
  const [editingSubcategory, setEditingSubcategory] = useState<string | null>(null);
  const [editSubcategoryName, setEditSubcategoryName] = useState('');

  // Nowa kategoria
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  // Nowa podkategoria
  const [newSubcategories, setNewSubcategories] = useState<Record<string, string>>({});
  const [addingSubcategoryFor, setAddingSubcategoryFor] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const cats = await getNoticeCategoriesAction();
      setCategories(cats);

      const subcats = await getNoticeSubcategoriesAction();
      const grouped: Record<string, NoticeSubcategory[]> = {};
      cats.forEach((c) => {
        grouped[c.id] = subcats.filter((s) => s.category_id === c.id);
      });
      setSubcategories(grouped);
    } catch (err: any) {
      toast.error(err.message || 'Błąd ładowania danych');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Kategorie
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      setAddingCategory(true);
      await addNoticeCategoryAction(newCategoryName);
      toast.success('Kategoria dodana');
      setNewCategoryName('');
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Błąd dodawania kategorii');
    } finally {
      setAddingCategory(false);
    }
  };

  const handleUpdateCategory = async (id: string) => {
    if (!editCategoryName.trim()) return;
    try {
      await updateNoticeCategoryAction(id, editCategoryName);
      toast.success('Zaktualizowano');
      setEditingCategory(null);
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Błąd aktualizacji');
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(`Usunąć kategorię "${name}" i jej wszystkie podkategorie oraz ogłoszenia?`)) return;
    try {
      await deleteNoticeCategoryAction(id);
      toast.success('Kategoria usunięta');
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Błąd usuwania kategorii');
    }
  };

  // Podkategorie
  const handleAddSubcategory = async (categoryId: string) => {
    const name = newSubcategories[categoryId];
    if (!name?.trim()) return;
    try {
      setAddingSubcategoryFor(categoryId);
      await addNoticeSubcategoryAction(categoryId, name);
      toast.success('Podkategoria dodana');
      setNewSubcategories((prev) => ({ ...prev, [categoryId]: '' }));
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Błąd dodawania podkategorii');
    } finally {
      setAddingSubcategoryFor(null);
    }
  };

  const handleUpdateSubcategory = async (id: string) => {
    if (!editSubcategoryName.trim()) return;
    try {
      await updateNoticeSubcategoryAction(id, editSubcategoryName);
      toast.success('Zaktualizowano');
      setEditingSubcategory(null);
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Błąd aktualizacji');
    }
  };

  const handleDeleteSubcategory = async (id: string, name: string) => {
    if (!confirm(`Usunąć podkategorię "${name}" i powiązane z nią ogłoszenia?`)) return;
    try {
      await deleteNoticeSubcategoryAction(id);
      toast.success('Podkategoria usunięta');
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Błąd usuwania podkategorii');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Tablica ogłoszeń</h1>
        <p className="text-muted-foreground mt-1">Zarządzaj kategoriami i podkategoriami ogłoszeń.</p>
      </div>

      <Card>
        <CardHeader title="Dodaj nową kategorię" />
        <form onSubmit={handleAddCategory} className="p-4 flex gap-3">
          <Input
            placeholder="Nazwa kategorii"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            className="max-w-xs"
          />
          <Button type="submit" disabled={addingCategory || !newCategoryName.trim()}>
            Dodaj
          </Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {categories.map((category) => (
          <Card key={category.id} className="flex flex-col">
            <div className="p-4 border-b border-border bg-muted/20 flex items-center justify-between">
              {editingCategory === category.id ? (
                <div className="flex items-center gap-2 flex-1 mr-4">
                  <Input
                    value={editCategoryName}
                    onChange={(e) => setEditCategoryName(e.target.value)}
                    autoFocus
                    className="h-8 py-1"
                  />
                  <button onClick={() => handleUpdateCategory(category.id)} className="p-1.5 text-green-600 hover:bg-green-500/10 rounded">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => setEditingCategory(null)} className="p-1.5 text-muted-foreground hover:bg-muted rounded">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-foreground">{category.name}</h3>
                  <div className="flex items-center gap-1 opacity-50 hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => {
                        setEditingCategory(category.id);
                        setEditCategoryName(category.name);
                      }}
                      className="p-1 text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(category.id, category.name)}
                      className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            <div className="p-4 flex flex-col gap-2 flex-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Podkategorie</p>
              
              {subcategories[category.id]?.length === 0 && (
                <p className="text-sm text-muted-foreground italic mb-2">Brak podkategorii</p>
              )}

              {subcategories[category.id]?.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-muted/30 group">
                  {editingSubcategory === sub.id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <Input
                        value={editSubcategoryName}
                        onChange={(e) => setEditSubcategoryName(e.target.value)}
                        autoFocus
                        className="h-7 py-0.5 text-sm"
                      />
                      <button onClick={() => handleUpdateSubcategory(sub.id)} className="p-1 text-green-600 hover:bg-green-500/10 rounded">
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setEditingSubcategory(null)} className="p-1 text-muted-foreground hover:bg-muted rounded">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm text-foreground">{sub.name}</span>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            setEditingSubcategory(sub.id);
                            setEditSubcategoryName(sub.name);
                          }}
                          className="p-1 text-muted-foreground hover:text-primary transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteSubcategory(sub.id, sub.name)}
                          className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}

              <div className="mt-auto pt-4 flex items-center gap-2">
                <Input
                  placeholder="Nowa podkategoria..."
                  value={newSubcategories[category.id] || ''}
                  onChange={(e) => setNewSubcategories({ ...newSubcategories, [category.id]: e.target.value })}
                  className="h-8 text-sm"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSubcategory(category.id);
                    }
                  }}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={addingSubcategoryFor === category.id || !newSubcategories[category.id]?.trim()}
                  onClick={() => handleAddSubcategory(category.id)}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
