'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Check, X, Banknote } from 'lucide-react';
import {
  getPaySupplementsAction,
  addPaySupplementAction,
  updatePaySupplementAction,
  deletePaySupplementAction,
  type PaySupplement
} from '@/modules/supplements/supplements.actions';
import { runDeduped } from '@/lib/inflight-promise';

interface Props {
  branchId: string;
  companyId: string;
  isAdmin: boolean;
}

const inp = 'rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary placeholder:text-muted-foreground disabled:opacity-40';

export function PaySupplementsSettings({ branchId, companyId, isAdmin }: Props) {
  const [items, setItems] = useState<PaySupplement[]>([]);
  const [loading, setLoading] = useState(true);

  // Add form
  const [addName, setAddName] = useState('');
  const [addAmount, setAddAmount] = useState('');
  const [adding, setAdding] = useState(false);

  // Edit state: { id, name, amount }
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getPaySupplementsAction(branchId, companyId);
      setItems(data);
    } catch (err: any  ) {
      toast.error('Błąd pobierania dodatków');
    } finally {
      setLoading(false);
    }
  }, [branchId, companyId]);

  useEffect(() => { load(); }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!addName.trim() || !addAmount) return;
    try {
      setAdding(true);
      await addPaySupplementAction({
        name: addName,
        amount: parseFloat(addAmount),
        branch_id: branchId,
        company_id: companyId
      });
      toast.success('Dodatek płacowy dodany');
      setAddName('');
      setAddAmount('');
      await load();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd dodawania');
    } finally {
      setAdding(false);
    }
  }

  function startEdit(item: PaySupplement) {
    setEditId(item.id);
    setEditName(item.name);
    setEditAmount(item.amount.toString());
  }

  async function saveEdit() {
    if (!editId || !editName.trim()) return;
    try {
      setSaving(true);
      await updatePaySupplementAction(editId, { name: editName, amount: parseFloat(editAmount) });
      toast.success('Zaktualizowano');
      setEditId(null);
      await load();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd zapisu');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Usunąć dodatek "${name}"?`)) return;
    try {
      await deletePaySupplementAction(id);
      toast.success('Usunięto');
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
    <div className={isAdmin ? 'grid grid-cols-1 md:grid-cols-[320px_1fr] gap-6 items-start' : 'flex flex-col gap-5'}>
      {/* Left column: Add form (only for admin) */}
      {isAdmin && (
        <div className="md:sticky md:top-24">
          <form onSubmit={handleAdd} className="flex flex-col gap-4 p-4 bg-muted/20 rounded-2xl border border-border">
            <p className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">Dodaj dodatek</p>
            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Nazwa dodatku *</label>
              <input
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="np. Premia miesięczna"
                required
                className={`${inp} w-full`}
              />
            </div>
            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Kwota (zł) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={addAmount}
                onChange={(e) => setAddAmount(e.target.value)}
                placeholder="0.00"
                required
                className={`${inp} w-full`}
              />
            </div>
            <button
              type="submit"
              disabled={adding}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Dodaj
            </button>
          </form>
        </div>
      )}

      {/* Right column (or full width): List */}
      <div className="min-w-0">
        {items.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-2xl">
            <Banknote className="w-9 h-9 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Brak dodatków płacowych</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-4 px-4 py-3 bg-card rounded-xl border border-border hover:border-primary/20 transition-colors group"
            >
              {editId === item.id ? (
                <>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className={`${inp} flex-1`}
                    autoFocus
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className={`${inp} w-32`}
                  />
                  <button
                    onClick={saveEdit}
                    disabled={saving}
                    className="p-1.5 rounded-lg bg-green-500/10 text-green-600 hover:bg-green-500/20 transition-colors"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditId(null)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <Banknote className="w-4 h-4 text-muted-foreground/50 shrink-0" />
                  <span className="flex-1 text-sm font-medium text-foreground">{item.name}</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {item.amount.toFixed(2)} zł
                  </span>
                  {isAdmin && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => startEdit(item)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id, item.name)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}

            {/* Total */}
            <div className="flex items-center justify-between px-4 py-2 mt-1 bg-muted/30 rounded-xl border border-border">
              <span className="text-xs text-muted-foreground">Suma dodatków</span>
              <span className="text-sm font-bold text-foreground tabular-nums">
                {items.reduce((s, i) => s + i.amount, 0).toFixed(2)} zł
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
