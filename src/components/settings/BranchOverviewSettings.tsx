'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Building2, Hash, Mail, MapPin, Phone, Save } from 'lucide-react';
import type { Branch } from '@/types';
import { updateBranchDetailsAction } from '@/modules/branches/branches.actions';
import { Button } from '@/components/ui/Button';

const inp =
  'w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground disabled:opacity-60';

interface Props {
  branch: Branch;
  isAdmin: boolean;
  onBranchUpdated?: () => void;
}

export function BranchOverviewSettings({ branch, isAdmin, onBranchUpdated }: Props) {
  const [name, setName] = useState(branch.name);
  const [street, setStreet] = useState(branch.street);
  const [city, setCity] = useState(branch.city);
  const [email, setEmail] = useState(branch.email);
  const [phone, setPhone] = useState(branch.phone);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(branch.name);
    setStreet(branch.street);
    setCity(branch.city);
    setEmail(branch.email);
    setPhone(branch.phone);
  }, [branch]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    try {
      await updateBranchDetailsAction(branch.id, { name, street, city, email, phone });
      toast.success('Zapisano dane oddziału');
      onBranchUpdated?.();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Błąd zapisu');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSave} className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Dane oddziału</h2>
              <p className="text-xs text-muted-foreground">
                {isAdmin ? 'Edytuj i zapisz podstawowe informacje' : 'Podgląd danych oddziału'}
              </p>
            </div>
          </div>
          {isAdmin && (
            <Button type="submit" size="sm" loading={saving}>
              <Save className="w-3.5 h-3.5" />
              Zapisz
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5 flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5" />
              Numer oddziału
            </label>
            <p className="text-sm font-semibold text-foreground py-2 px-3 rounded-xl bg-muted/40 border border-border/60">
              {branch.branch_number}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">Numer nadawany automatycznie</p>
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5">Nazwa</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!isAdmin}
              className={inp}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Ulica
            </label>
            <input
              type="text"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              disabled={!isAdmin}
              className={inp}
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5">Miasto</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              disabled={!isAdmin}
              className={inp}
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!isAdmin}
              className={inp}
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" />
              Telefon
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={!isAdmin}
              className={inp}
            />
          </div>
        </div>

      </form>
    </div>
  );
}
