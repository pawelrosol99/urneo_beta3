'use client';

import { useState, useEffect } from 'react';
import { Banknote, Plus, User, Loader2, TrendingDown } from 'lucide-react';
import { addSalaryAdvanceAction } from '@/modules/payroll/payroll.actions';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';

interface Props {
  branchId?: string;
  shopId?: string;
}

export function AdvancesWidget({ branchId, shopId }: Props) {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Selection
  const [selectedUserId, setSelectedUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, shopId]);

  async function loadUsers() {
    try {
      let q;
      if (branchId) {
        q = supabase.from('user_company_roles').select('user_id, user:users(id, first_name, last_name, photo_url)').eq('branch_id', branchId);
      } else {
        q = supabase.from('user_shop_roles').select('user_id, user:users(id, first_name, last_name, photo_url)').eq('shop_id', shopId!);
      }
      const { data } = await q;
      setUsers(data?.map(d => d.user) || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId || !amount) return;

    setSaving(true);
    try {
      await addSalaryAdvanceAction({
        userId: selectedUserId,
        branchId: branchId || null,
        shopId: shopId || null,
        amount: parseFloat(amount),
        notes,
        givenAt: new Date().toISOString()
      });
      toast.success('Zaliczka przyznana');
      setSelectedUserId('');
      setAmount('');
      setNotes('');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="h-full flex flex-col bg-card rounded-2xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Banknote className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground uppercase tracking-tight">Przyznaj Zaliczkę</h3>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 ml-1">Pracownik</label>
            <div className="grid grid-cols-4 gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : users.map(user => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className={`relative w-10 h-10 rounded-full border-2 transition-all shrink-0 ${selectedUserId === user.id ? 'border-primary ring-2 ring-primary/20 scale-110' : 'border-transparent hover:border-muted-foreground/30'}`}
                  title={`${user.first_name} ${user.last_name}`}
                >
                  {user.photo_url ? (
                    <img src={user.photo_url} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <div className="w-full h-full rounded-full bg-muted flex items-center justify-center text-[10px] font-bold">
                      {user.first_name[0]}{user.last_name[0]}
                    </div>
                  )}
                  {selectedUserId === user.id && (
                    <div className="absolute -bottom-1 -right-1 bg-primary text-white p-0.5 rounded-full ring-1 ring-card">
                      <Plus className="w-2.5 h-2.5" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 ml-1">Kwota (PLN)</label>
              <input 
                type="number" 
                value={amount} 
                onChange={e => setAmount(e.target.value)}
                placeholder="0.00" 
                className="w-full bg-muted/40 border-border border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary/40 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 ml-1">Notatka</label>
              <input 
                type="text" 
                value={notes} 
                onChange={e => setNotes(e.target.value)}
                placeholder="np. zakupy" 
                className="w-full bg-muted/40 border-border border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary/40 outline-none transition-all"
              />
            </div>
          </div>

          <Button type="submit" className="w-full" size="sm" disabled={saving || !selectedUserId || !amount}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Przyznaj Zaliczkę
          </Button>
        </form>
      </div>
    </div>
  );
}
