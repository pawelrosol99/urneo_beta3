'use client';

import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { CategoryGroup, Category } from '@/types';
import { createProductAction } from '@/modules/products/products.actions';
import { getCategoriesDataAction } from '@/modules/categories/categories.actions';
import { CategoryPicker } from './AddProductForm';

interface AddProductModalProps {
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
  shopId?: string;
  branchId?: string;
  companyId?: string;
  isShop?: boolean;
}

export function AddProductModal({ open, onClose, onAdded, shopId, branchId, companyId, isShop }: AddProductModalProps) {
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    description: '',
    dimensions: '',
    purchase_price: '',
    sale_price: '',
    category_group_id: '',
    category_id: '',
    subcategory_id: '',
    initial_quantity: '0',
  });

  useEffect(() => {
    if (!open) return;
    getCategoriesDataAction(isShop ? undefined : companyId ?? undefined)
      .then((d) => {
        setGroups(d.groups ?? []);
        setCategories(d.categories ?? []);
      })
      .catch(() => {
        setGroups([]);
        setCategories([]);
      });
  }, [open, isShop, companyId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      await createProductAction({
        ...form,
        purchase_price: parseFloat(form.purchase_price),
        sale_price: parseFloat(form.sale_price),
        initial_quantity: parseInt(form.initial_quantity),
        created_by_shop_id: shopId,
        created_by_branch_id: branchId,
        subcategory_id: form.subcategory_id || undefined,
      });

      onAdded();
      onClose();
      setForm({ name: '', description: '', dimensions: '', purchase_price: '', sale_price: '', category_group_id: '', category_id: '', subcategory_id: '', initial_quantity: '0' });
    } catch (err: any  ) {
      setError(err.message || 'Błąd zapisu');
    } finally {
      setSaving(false);
    }
  }

  function set(key: string) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  return (
    <Modal open={open} onClose={onClose} title="Dodaj produkt" size="lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm">{error}</div>}

        <Input label="Nazwa produktu" value={form.name} onChange={set('name')} required />

        <div className="grid grid-cols-2 gap-4">
          <Input label="Cena zakupu (zł)" type="number" step="0.01" min="0" value={form.purchase_price} onChange={set('purchase_price')} required />
          <Input label="Cena sprzedaży (zł)" type="number" step="0.01" min="0" value={form.sale_price} onChange={set('sale_price')} required />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Wymiary" placeholder="np. 10x20x5 cm" value={form.dimensions} onChange={set('dimensions')} />
          <Input label="Stan początkowy (szt.)" type="number" min="0" value={form.initial_quantity} onChange={set('initial_quantity')} />
        </div>

        <div>
          <label className="text-sm font-medium text-foreground block mb-1.5">Grupa, kategoria, podkategoria</label>
          <CategoryPicker
            groups={groups}
            categories={categories}
            groupId={form.category_group_id}
            categoryId={form.category_id}
            subcategoryId={form.subcategory_id}
            onGroupChange={(id) => setForm((f) => ({ ...f, category_group_id: id, category_id: '', subcategory_id: '' }))}
            onCategoryChange={(id) => setForm((f) => ({ ...f, category_id: id, subcategory_id: '' }))}
            onSubcategoryChange={(id) => setForm((f) => ({ ...f, subcategory_id: id }))}
            isShop={isShop}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-foreground block mb-1">Opis (opcjonalnie)</label>
          <textarea
            value={form.description}
            onChange={set('description')}
            rows={3}
            className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary resize-none"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" loading={saving} fullWidth>Dodaj produkt</Button>
          <Button type="button" variant="ghost" onClick={onClose}>Anuluj</Button>
        </div>
      </form>
    </Modal>
  );
}
