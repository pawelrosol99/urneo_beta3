'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import type { CategoryGroup, Category } from '@/types';
import { createProductAction } from '@/modules/products/products.actions';
import { getCategoriesDataAction } from '@/modules/categories/categories.actions';
import { uploadProductImageAction } from '@/modules/upload/upload.actions';
import { toast } from 'sonner';
import {
  Upload, X, Package, ChevronDown, Image as ImageIcon,
  Layers, Settings2, Plus, Check, Loader2, Globe, Building2,
} from 'lucide-react';

interface AddProductFormProps {
  onAdded: () => void;
  onCancel: () => void;
  shopId?: string;
  branchId?: string;
  companyId?: string;
  isShop?: boolean;
}

const inputCls =
  'w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary disabled:opacity-40 placeholder:text-muted-foreground';

// ── Category picker (małe przyciski, grupy / kategorie / podkategorie, globalne + lokalne) ──
export interface CategoryPickerProps {
  groups: CategoryGroup[];
  categories: Category[];
  groupId: string;
  categoryId: string;
  subcategoryId: string;
  onGroupChange: (id: string) => void;
  onCategoryChange: (id: string) => void;
  onSubcategoryChange: (id: string) => void;
  isShop?: boolean;
  disabled?: boolean;
}

const btnBase = 'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors truncate max-w-full';
const btnActive = 'border-primary bg-primary/10 text-primary shadow-sm';
const btnInactive = 'border-border bg-muted/30 text-muted-foreground hover:border-primary/40 hover:bg-muted hover:text-foreground';
const btnDisabledCls = 'opacity-50 cursor-not-allowed pointer-events-none';

export function CategoryPicker({
  groups, categories, groupId, categoryId, subcategoryId,
  onGroupChange, onCategoryChange, onSubcategoryChange,
  isShop, disabled,
}: CategoryPickerProps) {
  const visibleGroups = isShop ? groups.filter((g) => g.is_products_type) : groups;
  const rootCats = categories.filter((c) => !c.parent_id && c.group_id === groupId);
  const subCats = categories.filter((c) => c.parent_id === categoryId);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-muted/20 rounded-xl border border-border">
      <div className="flex flex-col gap-1.5 min-w-0">
        <label className="block text-[10px] text-foreground/60 uppercase tracking-wide shrink-0">Grupa *</label>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
          {visibleGroups.length === 0 && <span className="text-xs text-muted-foreground">Brak grup</span>}
          {visibleGroups.map((g) => (
            <button
              key={g.id}
              type="button"
              disabled={disabled}
              onClick={() => onGroupChange(g.id)}
              className={`${btnBase} ${groupId === g.id ? btnActive : btnInactive} ${disabled ? btnDisabledCls : ''}`}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 min-w-0">
        <label className="block text-[10px] text-foreground/60 uppercase tracking-wide shrink-0">Kategoria *</label>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
          {!groupId && <span className="text-xs text-muted-foreground">Wybierz grupę</span>}
          {groupId && rootCats.length === 0 && <span className="text-xs text-muted-foreground">Brak kategorii</span>}
          {groupId && rootCats.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={disabled}
              onClick={() => onCategoryChange(c.id)}
              className={`${btnBase} ${categoryId === c.id ? btnActive : btnInactive} ${disabled ? btnDisabledCls : ''}`}
            >
              {c.is_global ? <Globe className="w-3 h-3 shrink-0 opacity-60" /> : <Building2 className="w-3 h-3 shrink-0 text-amber-500/80" />}
              <span className="truncate">{c.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 min-w-0">
        <label className="block text-[10px] text-foreground/60 uppercase tracking-wide shrink-0">Podkategoria</label>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
          {(!categoryId || subCats.length === 0) && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSubcategoryChange('')}
              className={`${btnBase} ${!subcategoryId ? btnActive : btnInactive} ${disabled ? btnDisabledCls : ''}`}
            >
              Brak
            </button>
          )}
          {categoryId && subCats.length > 0 && (
            <>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSubcategoryChange('')}
                className={`${btnBase} ${!subcategoryId ? btnActive : btnInactive} ${disabled ? btnDisabledCls : ''}`}
              >
                Brak
              </button>
              {subCats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSubcategoryChange(c.id)}
                  className={`${btnBase} ${subcategoryId === c.id ? btnActive : btnInactive} ${disabled ? btnDisabledCls : ''}`}
                >
                  {c.is_global ? <Globe className="w-3 h-3 shrink-0 opacity-60" /> : <Building2 className="w-3 h-3 shrink-0 text-amber-500/80" />}
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

type Tab = 'single' | 'multi';

interface SingleForm {
  file: File | null;
  previewUrl: string;
  name: string;
  dimensions: string;
  purchase_price: string;
  sale_price: string;
  initial_quantity: string;
  category_group_id: string;
  category_id: string;
  subcategory_id: string;
  unit: string;
  is_service: boolean;
}

interface ProductRow {
  localId: string;
  file: File;
  previewUrl: string;
  name: string;
  dimensions: string;
  purchase_price: string;
  sale_price: string;
  initial_quantity: string;
  category_group_id: string;
  category_id: string;
  subcategory_id: string;
  unit: string;
  is_service: boolean;
  error?: string;
  saving?: boolean;
  saved?: boolean;
}

function makeRow(file: File): ProductRow {
  return {
    localId: Math.random().toString(36).slice(2),
    file,
    previewUrl: URL.createObjectURL(file),
    name: file.name.replace(/\.[^.]+$/, ''),
    dimensions: '',
    purchase_price: '',
    sale_price: '',
    initial_quantity: '0',
    category_group_id: '',
    category_id: '',
    subcategory_id: '',
    unit: 'Sztuka',
    is_service: false,
  };
}

const EMPTY_SINGLE: SingleForm = {
  file: null,
  previewUrl: '',
  name: '',
  dimensions: '',
  purchase_price: '',
  sale_price: '',
  initial_quantity: '0',
  category_group_id: '',
  category_id: '',
  subcategory_id: '',
  unit: 'Sztuka',
  is_service: false,
};

export function AddProductForm({ onAdded, onCancel, shopId, branchId, companyId, isShop }: AddProductFormProps) {
  const [tab, setTab] = useState<Tab>('single');
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [single, setSingle] = useState<SingleForm>(EMPTY_SINGLE);
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulk, setBulk] = useState({
    dimensions: '',
    purchase_price: '',
    sale_price: '',
    initial_quantity: '',
    category_group_id: '',
    category_id: '',
    subcategory_id: '',
    unit: '',
  });

  const singlePhotoRef = useRef<HTMLInputElement>(null);
  const multiFileRef = useRef<HTMLInputElement>(null);

  const isService = groups.find(g => g.id === single.category_group_id)?.type === 'SERVICE';

  useEffect(() => {
    getCategoriesDataAction(isShop ? undefined : companyId ?? undefined)
      .then((d) => {
        setGroups(d.groups ?? []);
        setCategories(d.categories ?? []);
      })
      .catch(() => {
        setGroups([]);
        setCategories([]);
      });
  }, [isShop, companyId]);

  // Clean up preview URLs on unmount
  useEffect(() => {
    return () => {
      if (single.previewUrl) URL.revokeObjectURL(single.previewUrl);
      rows.forEach((r) => URL.revokeObjectURL(r.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Single tab helpers ---
  function setSingleField<K extends keyof SingleForm>(key: K, val: SingleForm[K]) {
    setSingle((f) => ({ ...f, [key]: val }));
  }

  function handleSinglePhoto(file: File | null) {
    if (single.previewUrl) URL.revokeObjectURL(single.previewUrl);
    setSingle((f) => ({ ...f, file: file ?? null, previewUrl: file ? URL.createObjectURL(file) : '' }));
  }

  // --- Multi tab helpers ---
  function addFiles(files: FileList) {
    const imgs = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) return;
    setRows((prev) => [...prev, ...imgs.map(makeRow)]);
  }

  function updateRow(localId: string, patch: Partial<ProductRow>) {
    setRows((prev) => prev.map((r) => (r.localId === localId ? { ...r, ...patch } : r)));
  }

  function removeRow(localId: string) {
    setRows((prev) => {
      const r = prev.find((x) => x.localId === localId);
      if (r) URL.revokeObjectURL(r.previewUrl);
      return prev.filter((x) => x.localId !== localId);
    });
  }

  function applyBulk() {
    setRows((prev) =>
      prev.map((row) => {
        const patch: Partial<ProductRow> = {};
        if (bulk.dimensions) patch.dimensions = bulk.dimensions;
        if (bulk.purchase_price) patch.purchase_price = bulk.purchase_price;
        if (bulk.sale_price) patch.sale_price = bulk.sale_price;
        if (bulk.initial_quantity) patch.initial_quantity = bulk.initial_quantity;
        if (bulk.category_group_id) {
          patch.category_group_id = bulk.category_group_id;
          if (bulk.category_group_id !== row.category_group_id) {
            patch.category_id = '';
            patch.subcategory_id = '';
          }
        }
        if (bulk.category_id) { patch.category_id = bulk.category_id; patch.subcategory_id = ''; }
        if (bulk.subcategory_id) patch.subcategory_id = bulk.subcategory_id;
        if (bulk.unit) patch.unit = bulk.unit;
        return { ...row, ...patch };
      })
    );
    toast.success('Zastosowano ustawienia do wszystkich produktów');
  }

  // --- Upload helper ---
  async function uploadPhoto(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const url = await uploadProductImageAction(fd);
      return url;
    } catch {
      return null;
    }
  }

  // --- Single submit ---
  async function handleSingleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const photo_url = single.file ? await uploadPhoto(single.file) : null;
      await createProductAction({
        name: single.name,
        dimensions: single.dimensions || undefined,
        purchase_price: parseFloat(single.purchase_price),
        sale_price: parseFloat(single.sale_price),
        initial_quantity: parseInt(single.initial_quantity || '0'),
        category_group_id: single.category_group_id,
        category_id: single.category_id,
        subcategory_id: single.subcategory_id || undefined,
        photo_url: photo_url || undefined,
        created_by_shop_id: shopId,
        created_by_branch_id: branchId,
        unit: single.unit,
        is_service: single.is_service,
      });
      toast.success('Produkt został dodany');
      onAdded();
      onCancel();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd połączenia');
    } finally {
      setSaving(false);
    }
  }

  // --- Multi submit ---
  async function handleMultiSubmit() {
    const pending = rows.filter((r) => !r.saved);
    if (!pending.length) { toast.info('Brak produktów do zapisania'); return; }

    const invalid = pending.filter((r) => !r.name || !r.purchase_price || !r.sale_price || !r.category_group_id || !r.category_id);
    if (invalid.length) {
      setRows((prev) => prev.map((r) =>
        invalid.find((i) => i.localId === r.localId) ? { ...r, error: 'Uzupełnij wymagane pola' } : r
      ));
      toast.error('Uzupełnij wymagane pola dla wszystkich produktów');
      return;
    }

    setSaving(true);
    let ok = 0;
    for (const row of pending) {
      updateRow(row.localId, { saving: true, error: undefined });
      try {
        const photo_url = await uploadPhoto(row.file);
        await createProductAction({
          name: row.name,
          dimensions: row.dimensions || undefined,
          purchase_price: parseFloat(row.purchase_price),
          sale_price: parseFloat(row.sale_price),
          initial_quantity: parseInt(row.initial_quantity || '0'),
          category_group_id: row.category_group_id,
          category_id: row.category_id,
          subcategory_id: row.subcategory_id || undefined,
          photo_url: photo_url || undefined,
          created_by_shop_id: shopId,
          created_by_branch_id: branchId,
          unit: row.unit,
          is_service: row.is_service,
        });
        updateRow(row.localId, { saved: true, saving: false });
        ok++;
      } catch (err: any  ) {
        updateRow(row.localId, { error: err.message || 'Błąd zapisu', saving: false });
      }
    }
    setSaving(false);
    if (ok > 0) {
      toast.success(`Dodano ${ok} ${ok === 1 ? 'produkt' : ok < 5 ? 'produkty' : 'produktów'}`);
      onAdded();
      if (ok === pending.length) onCancel();
    }
  }

  const pendingCount = rows.filter((r) => !r.saved).length;

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
      {/* Tab bar */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-muted/10">
        <div className="flex gap-2 bg-muted/30 p-1.5 rounded-2xl border border-border overflow-x-auto shadow-sm">
          <button
            onClick={() => setTab('single')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-colors whitespace-nowrap ${tab === 'single' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
          >
            <Package className="w-4 h-4" />
            Pojedynczy produkt
          </button>
          <button
            onClick={() => setTab('multi')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-colors whitespace-nowrap ${tab === 'multi' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
          >
            <Layers className="w-4 h-4" />
            Dodaj zbiorczo
          </button>
        </div>
        <button
          onClick={onCancel}
          className="ml-auto p-2 rounded-xl text-muted-foreground hover:text-foreground border border-transparent hover:border-border hover:bg-card hover:shadow-sm transition-all"
          title="Zamknij"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-6">
        {/* ── SINGLE TAB ── */}
        {tab === 'single' && (
          <form onSubmit={handleSingleSubmit} className="flex flex-col gap-5">
            <div className="flex gap-6">
              {/* Photo */}
              <div className="shrink-0 flex flex-col items-center gap-2">
                <div
                  onClick={() => singlePhotoRef.current?.click()}
                  className="w-36 h-36 rounded-2xl border-2 border-dashed border-border bg-muted/30 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-all overflow-hidden group"
                >
                  {single.previewUrl ? (
                    <img src={single.previewUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <>
                      <ImageIcon className="w-8 h-8 text-muted-foreground/40 group-hover:text-primary/50 transition-colors" />
                      <span className="text-xs text-muted-foreground text-center px-2 leading-tight">
                        Kliknij aby dodać zdjęcie
                      </span>
                    </>
                  )}
                </div>
                {single.previewUrl && (
                  <button
                    type="button"
                    onClick={() => handleSinglePhoto(null)}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <X className="w-3 h-3" /> Usuń zdjęcie
                  </button>
                )}
                <input
                  ref={singlePhotoRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleSinglePhoto(e.target.files?.[0] ?? null)}
                />
              </div>

                <div className="flex-1 flex flex-col gap-3">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">
                      {isService ? 'Nazwa usługi *' : 'Nazwa produktu *'}
                    </label>
                    <input
                      value={single.name}
                      onChange={(e) => setSingleField('name', e.target.value)}
                      required
                      placeholder={isService ? 'Wpisz nazwę usługi' : 'Wpisz nazwę produktu'}
                      className={inputCls}
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-3">
                    {!isService ? (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-1">Wymiary</label>
                          <input
                            value={single.dimensions}
                            onChange={(e) => setSingleField('dimensions', e.target.value)}
                            placeholder="np. 10×20×5 cm"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-1">C. zakupu (zł) *</label>
                          <input
                            type="number" step="0.01" min="0"
                            value={single.purchase_price}
                            onChange={(e) => setSingleField('purchase_price', e.target.value)}
                            required placeholder="0.00"
                            className={inputCls}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="col-span-2">
                        <label className="block text-sm font-medium text-foreground mb-1">Jednostka *</label>
                        <div className="flex gap-2">
                          {['Godzina', 'Doba', 'Kilometr', 'Sztuka'].map((u) => (
                            <button
                              key={u}
                              type="button"
                              onClick={() => setSingleField('unit', u)}
                              className={`flex-1 py-2 text-xs font-semibold rounded-xl border transition-all ${
                                single.unit === u 
                                  ? 'bg-primary/10 border-primary shadow-sm shadow-primary/10' 
                                  : 'border-border bg-muted/5 text-muted-foreground hover:bg-muted'
                              }`}
                            >
                              {u}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">C. sprzedaży (zł) *</label>
                      <input
                        type="number" step="0.01" min="0"
                        value={single.sale_price}
                        onChange={(e) => setSingleField('sale_price', e.target.value)}
                        required placeholder="0.00"
                        className={inputCls}
                      />
                    </div>
                    
                    {!isService && (
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-1">Ilość (szt.)</label>
                        <input
                          type="number" min="0"
                          value={single.initial_quantity}
                          onChange={(e) => setSingleField('initial_quantity', e.target.value)}
                          className={inputCls}
                        />
                      </div>
                    )}
                  </div>

                  <CategoryPicker
                    groups={groups}
                    categories={categories}
                    groupId={single.category_group_id}
                    categoryId={single.category_id}
                    subcategoryId={single.subcategory_id}
                    onGroupChange={(id) => {
                      const chosen = groups.find(g => g.id === id);
                      setSingle((f) => ({ 
                        ...f, 
                        category_group_id: id, 
                        category_id: '', 
                        subcategory_id: '',
                        is_service: chosen?.type === 'SERVICE',
                        unit: chosen?.type === 'SERVICE' ? 'Godzina' : 'Sztuka'
                      }));
                    }}
                    onCategoryChange={(id) => setSingle((f) => ({ ...f, category_id: id, subcategory_id: '' }))}
                    onSubcategoryChange={(id) => setSingleField('subcategory_id', id)}
                    isShop={isShop}
                  />
                </div>
            </div>

            <div className="flex gap-3 pt-2 border-t border-border">
              <Button type="submit" loading={saving}>
                <Plus className="w-4 h-4" />
                Dodaj produkt
              </Button>
              <Button type="button" variant="ghost" onClick={onCancel}>Anuluj</Button>
            </div>
          </form>
        )}

        {/* ── MULTI TAB ── */}
        {tab === 'multi' && (
          <div className="flex flex-col gap-4">
            {/* Bulk settings panel */}
            <div className="border border-border rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => setBulkOpen((v) => !v)}
                className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-medium text-foreground hover:bg-muted/40 transition-colors"
              >
                <Settings2 className="w-4 h-4 text-muted-foreground" />
                Ustawienia zbiorcze
                <span className="text-xs text-muted-foreground font-normal ml-1">
                  — zastosuj do wszystkich produktów naraz
                </span>
                <ChevronDown className={`w-4 h-4 text-muted-foreground ml-auto transition-transform duration-200 ${bulkOpen ? 'rotate-180' : ''}`} />
              </button>

              {bulkOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-border bg-muted/20">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Wymiary</label>
                      <input value={bulk.dimensions} onChange={(e) => setBulk((b) => ({ ...b, dimensions: e.target.value }))} placeholder="np. 10×20×5" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">C. zakupu (zł)</label>
                      <input type="number" step="0.01" min="0" value={bulk.purchase_price} onChange={(e) => setBulk((b) => ({ ...b, purchase_price: e.target.value }))} placeholder="0.00" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">C. sprzedaży (zł)</label>
                      <input type="number" step="0.01" min="0" value={bulk.sale_price} onChange={(e) => setBulk((b) => ({ ...b, sale_price: e.target.value }))} placeholder="0.00" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Ilość (szt.)</label>
                      <input type="number" min="0" value={bulk.initial_quantity} onChange={(e) => setBulk((b) => ({ ...b, initial_quantity: e.target.value }))} placeholder="0" className={inputCls} />
                    </div>
                  </div>
                  <div className="mb-4">
                    <CategoryPicker
                      groups={groups}
                      categories={categories}
                      groupId={bulk.category_group_id}
                      categoryId={bulk.category_id}
                      subcategoryId={bulk.subcategory_id}
                      onGroupChange={(id) => setBulk((b) => ({ ...b, category_group_id: id, category_id: '', subcategory_id: '' }))}
                      onCategoryChange={(id) => setBulk((b) => ({ ...b, category_id: id, subcategory_id: '' }))}
                      onSubcategoryChange={(id) => setBulk((b) => ({ ...b, subcategory_id: id }))}
                      isShop={isShop}
                    />
                  </div>
                  <Button size="sm" variant="outline" type="button" onClick={applyBulk}>
                    Zastosuj do wszystkich
                  </Button>
                </div>
              )}
            </div>

            {/* Drop zone */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); }}
              onClick={() => multiFileRef.current?.click()}
              className="border-2 border-dashed border-border rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-primary/50 hover:bg-muted/20 transition-all"
            >
              <div className="w-14 h-14 rounded-2xl bg-muted/50 flex items-center justify-center">
                <Upload className="w-7 h-7 text-muted-foreground/50" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-foreground">Przeciągnij zdjęcia lub kliknij aby wybrać</p>
                <p className="text-xs text-muted-foreground mt-1">Każde zdjęcie stanie się osobnym produktem · JPG, PNG, WEBP do 10 MB</p>
              </div>
              <input ref={multiFileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => e.target.files && addFiles(e.target.files)} />
            </div>

            {/* Product rows */}
            {rows.length > 0 && (
              <>
                <div className="flex flex-col gap-2">
                  {rows.map((row) => {
                    const isDisabled = row.saved || row.saving;

                    return (
                      <div
                        key={row.localId}
                        className={`border rounded-2xl p-4 transition-all ${row.saved ? 'border-green-400/40 bg-green-50/10' : row.error ? 'border-destructive/40 bg-destructive/5' : 'border-border bg-muted/10 hover:bg-muted/20'}`}
                      >
                        <div className="flex gap-4 items-start">
                          {/* Thumbnail */}
                          <div className="w-16 h-16 rounded-xl bg-muted overflow-hidden shrink-0 border border-border">
                            <img src={row.previewUrl} alt="" className="w-full h-full object-cover" />
                          </div>

                          {/* Fields */}
                          <div className="flex-1 flex flex-col gap-2 min-w-0">
                            {/* Name row */}
                            <div className="flex items-center gap-2">
                              <input
                                value={row.name}
                                onChange={(e) => updateRow(row.localId, { name: e.target.value })}
                                placeholder="Nazwa produktu *"
                                className={`flex-1 rounded-xl border border-border bg-input px-3 py-2 text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary disabled:opacity-40 placeholder:text-muted-foreground`}
                                disabled={isDisabled}
                              />
                              {row.saving ? (
                                <div className="p-2 text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /></div>
                              ) : row.saved ? (
                                <div className="p-2 rounded-lg bg-green-500/10 text-green-600"><Check className="w-4 h-4" /></div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => removeRow(row.localId)}
                                  className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            {/* Numeric fields */}
                            <div className="grid grid-cols-4 gap-2">
                              <input
                                value={row.dimensions}
                                onChange={(e) => updateRow(row.localId, { dimensions: e.target.value })}
                                placeholder="Wymiary"
                                disabled={isDisabled}
                                className={inputCls}
                              />
                              <input
                                type="number" step="0.01" min="0"
                                value={row.purchase_price}
                                onChange={(e) => updateRow(row.localId, { purchase_price: e.target.value })}
                                placeholder="C. zakupu *"
                                disabled={isDisabled}
                                className={inputCls}
                              />
                              <input
                                type="number" step="0.01" min="0"
                                value={row.sale_price}
                                onChange={(e) => updateRow(row.localId, { sale_price: e.target.value })}
                                placeholder="C. sprzedaży *"
                                disabled={isDisabled}
                                className={inputCls}
                              />
                              <input
                                type="number" min="0"
                                value={row.initial_quantity}
                                onChange={(e) => updateRow(row.localId, { initial_quantity: e.target.value })}
                                placeholder="Ilość"
                                disabled={isDisabled}
                                className={inputCls}
                              />
                            </div>

                            {/* Category picker */}
                            <CategoryPicker
                              groups={groups}
                              categories={categories}
                              groupId={row.category_group_id}
                              categoryId={row.category_id}
                              subcategoryId={row.subcategory_id}
                              onGroupChange={(id) => {
                                const chosen = groups.find(g => g.id === id);
                                updateRow(row.localId, { 
                                  category_group_id: id, 
                                  category_id: '', 
                                  subcategory_id: '',
                                  is_service: chosen?.type === 'SERVICE',
                                  unit: chosen?.type === 'SERVICE' ? 'Godzina' : 'Sztuka'
                                });
                              }}
                              onCategoryChange={(id) => updateRow(row.localId, { category_id: id, subcategory_id: '' })}
                              onSubcategoryChange={(id) => updateRow(row.localId, { subcategory_id: id })}
                              isShop={isShop}
                              disabled={isDisabled}
                            />

                            {row.error && (
                              <p className="text-xs text-destructive">{row.error}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-border">
                  <Button type="button" onClick={handleMultiSubmit} loading={saving} disabled={pendingCount === 0}>
                    <Plus className="w-4 h-4" />
                    Zapisz {pendingCount} {pendingCount === 1 ? 'produkt' : pendingCount < 5 ? 'produkty' : 'produktów'}
                  </Button>
                  <Button type="button" variant="ghost" onClick={onCancel}>Anuluj</Button>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {rows.filter((r) => r.saved).length} / {rows.length} zapisanych
                  </span>
                </div>
              </>
            )}

            {rows.length === 0 && (
              <div className="flex gap-3">
                <Button type="button" variant="ghost" onClick={onCancel}>Anuluj</Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
