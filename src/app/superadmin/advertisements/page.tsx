'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Megaphone, Plus, Trash2, Power, Store, Package } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { getAllShopsAction } from '@/modules/superadmin/superadmin.actions';
import { getInventoryAction } from '@/modules/products/products.actions';
import {
  listAdvertisementCampaignsAdminAction,
  createAdvertisementCampaignAdminAction,
  setAdvertisementCampaignActiveAdminAction,
  deleteAdvertisementCampaignAdminAction,
  type AdminAdCampaignRow,
} from '@/modules/advertisements/advertisements.actions';
import type { InventoryItem } from '@/types';

type ShopOption = { id: string; name: string; shop_number: string };

function toIsoFromLocalInput(v: string) {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function shopLabel(s: ShopOption) {
  return `${s.name} (${s.shop_number})`;
}

export default function SuperadminAdvertisementsPage() {
  const [campaigns, setCampaigns] = useState<AdminAdCampaignRow[]>([]);
  const [shops, setShops] = useState<ShopOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formShopId, setFormShopId] = useState('');
  const [formName, setFormName] = useState('');
  const [formStart, setFormStart] = useState('');
  const [formEnd, setFormEnd] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [invLoading, setInvLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [promos, setPromos] = useState<Record<string, string>>({});

  const loadCampaigns = useCallback(async () => {
    const rows = await listAdvertisementCampaignsAdminAction();
    setCampaigns(rows);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const [c, s] = await Promise.all([listAdvertisementCampaignsAdminAction(), getAllShopsAction()]);
      setCampaigns(c);
      setShops(
        (s ?? []).map((row: { id: string; name: string; shop_number: string }) => ({
          id: row.id,
          name: row.name,
          shop_number: row.shop_number,
        }))
      );
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!formShopId) {
      setInventory([]);
      return;
    }
    let cancelled = false;
    setInvLoading(true);
    getInventoryAction('SHOP', formShopId)
      .then((rows) => {
        if (!cancelled) setInventory(rows);
      })
      .catch(() => {
        if (!cancelled) setInventory([]);
      })
      .finally(() => {
        if (!cancelled) setInvLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [formShopId]);

  const shopOptions = useMemo(
    () => [{ value: '', label: '— Wybierz sklep —' }, ...shops.map((s) => ({ value: s.id, label: shopLabel(s) }))],
    [shops]
  );

  function openModal() {
    setFormShopId('');
    setFormName('');
    setFormStart('');
    setFormEnd('');
    setFormActive(true);
    setSelectedIds(new Set());
    setPromos({});
    setModalOpen(true);
  }

  function toggleProduct(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleCreate() {
    if (!formName.trim()) {
      alert('Podaj nazwę kampanii');
      return;
    }
    const startsAt = toIsoFromLocalInput(formStart);
    const endsAt = toIsoFromLocalInput(formEnd);
    if (!startsAt || !endsAt) {
      alert('Uzupełnij datę startu i końca kampanii');
      return;
    }
    const items = [...selectedIds].map((productId) => ({
      productId,
      promoDescription: promos[productId] ?? '',
    }));
    try {
      setSaving(true);
      await createAdvertisementCampaignAdminAction({
        shopId: formShopId,
        name: formName,
        startsAt,
        endsAt,
        isActive: formActive,
        items,
      });
      setModalOpen(false);
      await loadCampaigns();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Błąd zapisu');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(id: string, next: boolean) {
    try {
      await setAdvertisementCampaignActiveAdminAction(id, next);
      await loadCampaigns();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Błąd');
    }
  }

  async function removeCampaign(id: string) {
    if (!confirm('Usunąć kampanię i powiązane produkty?')) return;
    try {
      await deleteAdvertisementCampaignAdminAction(id);
      await loadCampaigns();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Błąd');
    }
  }

  const now = Date.now();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/15 flex items-center justify-center">
            <Megaphone className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Reklamy</h1>
            <p className="text-sm text-muted-foreground">Kampanie produktów widoczne w panelu oddziału (zakładka Sklepy)</p>
          </div>
        </div>
        <Button onClick={openModal} className="gap-2 shrink-0">
          <Plus className="w-4 h-4" />
          Nowa kampania
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20 text-muted-foreground text-sm">Ładowanie…</div>
      ) : campaigns.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground border-dashed">
          <Megaphone className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>Brak kampanii. Utwórz pierwszą, aby promować produkty sklepów.</p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {campaigns.map((c) => {
            const shop = c.shop ?? null;
            const lines = c.shop_advertisement_products;
            const count = Array.isArray(lines) ? lines.length : 0;
            const start = new Date(c.starts_at).getTime();
            const end = new Date(c.ends_at).getTime();
            const inWindow = now >= start && now <= end;

            return (
              <Card key={c.id} className="overflow-hidden border-border">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-lg font-bold text-foreground leading-tight">{c.name || `Kampania #${c.ad_number}`}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Store className="w-3.5 h-3.5" />
                        {shop ? `${shop.name} · ${shop.shop_number}` : c.shop_id}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Package className="w-3.5 h-3.5" />
                        {count} prod.
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground pt-1">
                      {new Date(c.starts_at).toLocaleString('pl-PL')} — {new Date(c.ends_at).toLocaleString('pl-PL')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {c.is_active && inWindow ? (
                      <Badge className="bg-green-500/15 text-green-700 dark:text-green-400 border-0">Aktywna</Badge>
                    ) : c.is_active ? (
                      <Badge variant="secondary">Włączona (poza oknem)</Badge>
                    ) : (
                      <Badge variant="secondary">Wyłączona</Badge>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => toggleActive(c.id, !c.is_active)}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {c.is_active ? 'Wyłącz' : 'Włącz'}
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => removeCampaign(c.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => !saving && setModalOpen(false)} title="Nowa kampania reklamowa" size="xl">
        <div className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto pr-1">
          <Select label="Sklep" options={shopOptions} value={formShopId} onChange={(e) => setFormShopId(e.target.value)} />
          <Input
            label="Nazwa kampanii"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            placeholder="np. Wiosenna wyprzedaż"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Start" type="datetime-local" value={formStart} onChange={(e) => setFormStart(e.target.value)} />
            <Input label="Koniec" type="datetime-local" value={formEnd} onChange={(e) => setFormEnd(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
            <input type="checkbox" checked={formActive} onChange={(e) => setFormActive(e.target.checked)} className="rounded border-border" />
            Aktywna po utworzeniu
          </label>

          <div className="border-t border-border pt-4">
            <p className="text-sm font-semibold text-foreground mb-2">Produkty z magazynu sklepu</p>
            {!formShopId && <p className="text-xs text-muted-foreground">Najpierw wybierz sklep.</p>}
            {formShopId && invLoading && <p className="text-xs text-muted-foreground">Ładowanie magazynu…</p>}
            {formShopId && !invLoading && inventory.length === 0 && (
              <p className="text-xs text-muted-foreground">Brak pozycji w magazynie tego sklepu.</p>
            )}
            <div className="flex flex-col gap-2 mt-2">
              {inventory.map((row) => {
                const p = row.product;
                if (!p) return null;
                const checked = selectedIds.has(p.id);
                return (
                  <div
                    key={row.id}
                    className={[
                      'rounded-xl border p-3 flex flex-col gap-2',
                      checked ? 'border-primary/40 bg-primary/5' : 'border-border bg-card',
                    ].join(' ')}
                  >
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProduct(p.id)}
                        className="mt-1 rounded border-border"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.product_number}</p>
                      </div>
                    </label>
                    {checked && (
                      <textarea
                        value={promos[p.id] ?? ''}
                        onChange={(e) => setPromos((prev) => ({ ...prev, [p.id]: e.target.value }))}
                        placeholder="Opis promocyjny (widoczny w karuzeli)"
                        rows={2}
                        className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Anuluj
            </Button>
            <Button
              type="button"
              onClick={handleCreate}
              disabled={saving || !formShopId || !formName.trim() || !formStart || !formEnd || selectedIds.size === 0}
            >
              {saving ? 'Zapisywanie…' : 'Utwórz kampanię'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
