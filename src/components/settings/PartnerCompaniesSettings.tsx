'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import {
  Plus, Pencil, Trash2, Check, X, Building2, ChevronDown,
  Search, Tag as TagIcon, MapPin, Phone, Mail, User, Loader2,
  Download, Truck, Sparkles,
} from 'lucide-react';
import { getGusDataAction } from '@/modules/gus/gus.actions';
import {
  getPartnerBranchPageDataAction,
  addPartnerTagAction,
  updatePartnerTagAction,
  deletePartnerTagAction,
  addPartnerCompanyAction,
  updatePartnerCompanyAction,
  deletePartnerCompanyAction,
  getPartnerDriversAction,
  addPartnerDriverAction,
  deletePartnerDriverAction,
  type PartnerTag,
  type PartnerCompany,
  type PartnerDriver
} from '@/modules/partners/partners.actions';
import { runDeduped } from '@/lib/inflight-promise';

// ── Predefined tag colors ─────────────────────────────────────────
export const PRESET_COLORS = [
  { id: 'red',    hex: '#ef4444', label: 'Czerwony' },
  { id: 'orange', hex: '#f97316', label: 'Pomarańczowy' },
  { id: 'amber',  hex: '#f59e0b', label: 'Bursztynowy' },
  { id: 'lime',   hex: '#84cc16', label: 'Limonkowy' },
  { id: 'green',  hex: '#22c55e', label: 'Zielony' },
  { id: 'teal',   hex: '#14b8a6', label: 'Morski' },
  { id: 'cyan',   hex: '#06b6d4', label: 'Cyjan' },
  { id: 'blue',   hex: '#3b82f6', label: 'Niebieski' },
  { id: 'indigo', hex: '#6366f1', label: 'Indygo' },
  { id: 'violet', hex: '#8b5cf6', label: 'Fioletowy' },
  { id: 'pink',   hex: '#ec4899', label: 'Różowy' },
  { id: 'gray',   hex: '#6b7280', label: 'Szary' },
] as const;

type ColorId = typeof PRESET_COLORS[number]['id'];

interface Props { branchId: string; companyId: string; isAdmin: boolean; }

function colorHex(id: string) { return PRESET_COLORS.find(c => c.id === id)?.hex ?? '#6b7280'; }

// ── Tag badge ─────────────────────────────────────────────────────
function TagBadge({ tag }: { tag: PartnerTag }) {
  const hex = colorHex(tag.color);
  return (
    <span
      style={{ backgroundColor: hex + '20', color: hex, borderColor: hex + '50' }}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border"
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: hex }} />
      {tag.name}
    </span>
  );
}

const inp = 'w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary placeholder:text-muted-foreground disabled:opacity-40';

// ── Tag manager (left column) ─────────────────────────────────────
function TagManager({ branchId, companyId, tags, onReload }: { branchId: string; companyId: string; tags: PartnerTag[]; onReload: () => void }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<ColorId>('blue');
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState<ColorId>('blue');
  const [saving, setSaving] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await addPartnerTagAction({ name, color, branch_id: branchId, company_id: companyId });
      toast.success('Tag dodany');
      setName('');
      onReload();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    }
  }

  async function saveEdit() {
    if (!editId) return;
    setSaving(true);
    try {
      await updatePartnerTagAction(editId, { name: editName, color: editColor });
      toast.success('Zaktualizowano');
      setEditId(null);
      onReload();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, tagName: string) {
    if (!confirm(`Usunąć tag "${tagName}"?`)) return;
    try {
      await deletePartnerTagAction(id);
      toast.success('Tag usunięty');
      onReload();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Add tag form */}
      <form onSubmit={handleAdd} className="flex flex-col gap-3 p-4 bg-muted/20 rounded-2xl border border-border">
        <p className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">Nowy tag</p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nazwa tagu"
          required
          className={inp}
        />
        {/* Color picker */}
        <div>
          <label className="block text-xs text-foreground/60 mb-1.5">Kolor</label>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                title={c.label}
                onClick={() => setColor(c.id)}
                className="relative w-6 h-6 rounded-full transition-transform hover:scale-110"
                style={{ backgroundColor: c.hex }}
              >
                {color === c.id && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <Check className="w-3 h-3 text-white drop-shadow" />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        <button type="submit" className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
          <Plus className="w-3.5 h-3.5" /> Dodaj tag
        </button>
      </form>

      {/* Tag list */}
      <div className="flex flex-col gap-1.5">
        {tags.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">Brak tagów</p>
        )}
        {tags.map((tag) => (
          <div key={tag.id} className="flex items-center gap-2 px-3 py-2 bg-card rounded-xl border border-border group">
            {editId === tag.id ? (
              <div className="flex flex-col gap-2 w-full">
                <input value={editName} onChange={(e) => setEditName(e.target.value)} className={inp} />
                <div className="flex flex-wrap gap-1">
                  {PRESET_COLORS.map((c) => (
                    <button key={c.id} type="button" onClick={() => setEditColor(c.id)}
                      className="relative w-5 h-5 rounded-full transition-transform hover:scale-110"
                      style={{ backgroundColor: c.hex }}
                    >
                      {editColor === c.id && <Check className="w-2.5 h-2.5 text-white absolute inset-0 m-auto drop-shadow" />}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1">
                  <button onClick={saveEdit} disabled={saving} className="flex-1 py-1 rounded-lg bg-green-500/10 text-green-600 text-xs hover:bg-green-500/20">
                    {saving ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : 'Zapisz'}
                  </button>
                  <button onClick={() => setEditId(null)} className="flex-1 py-1 rounded-lg text-muted-foreground text-xs hover:bg-muted">
                    Anuluj
                  </button>
                </div>
              </div>
            ) : (
              <>
                <TagBadge tag={tag} />
                <div className="flex gap-0.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => { setEditId(tag.id); setEditName(tag.name); setEditColor(tag.color as ColorId); }}
                    className="p-1 rounded text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button onClick={() => handleDelete(tag.id, tag.name)}
                    className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Driver row ────────────────────────────────────────────────────
function DriverRow({ driver, companyId: partnerCompanyId, onDelete }: { driver: PartnerDriver; companyId: string; onDelete: () => void }) {
  return (
    <div className="flex items-center gap-2 py-1.5 group">
      <User className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" />
      <span className="flex-1 text-sm text-foreground">{driver.full_name}</span>
      {driver.phone && <span className="text-xs text-muted-foreground">{driver.phone}</span>}
      <button
        onClick={async () => {
          if (!confirm(`Usunąć kierowcę "${driver.full_name}"?`)) return;
          try {
            await deletePartnerDriverAction(driver.id);
            toast.success('Kierowca usunięty');
            onDelete();
          } catch (err: any  ) {
            toast.error(err.message || 'Błąd');
          }
        }}
        className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-all"
      >
        <Trash2 className="w-3 h-3" />
      </button>
    </div>
  );
}

// ── Company card ─────────────────────────────────────────────────
function CompanyCard({ company, branchId, companyId: branchCompanyId, allTags, onReload }: {
  company: PartnerCompany;
  branchId: string;
  companyId: string;
  allTags: PartnerTag[];
  onReload: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [drivers, setDrivers] = useState<PartnerDriver[]>(company.drivers ?? []);
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [addingDriver, setAddingDriver] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: company.name,
    nip: company.nip || '',
    street: company.street || '',
    city: company.city || '',
    phone: company.phone || '',
    email: company.email || '',
    notes: company.notes || '',
    tag_ids: company.tags.map((t) => t.tag?.id).filter(Boolean) as string[],
  });
  const [saving, setSaving] = useState(false);

  async function loadDrivers() {
    try {
      const data = await getPartnerDriversAction(company.id);
      setDrivers(data);
    } catch (err) {
      console.error('Błąd pobierania kierowców', err);
    }
  }

  async function addDriver(e: React.FormEvent) {
    e.preventDefault();
    if (!driverName.trim()) return;
    setAddingDriver(true);
    try {
      await addPartnerDriverAction({
        full_name: driverName,
        phone: driverPhone,
        branch_id: branchId,
        company_id: branchCompanyId,
        partner_company_id: company.id
      });
      toast.success('Kierowca dodany');
      setDriverName('');
      setDriverPhone('');
      await loadDrivers();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    } finally {
      setAddingDriver(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Usunąć firmę "${company.name}"?`)) return;
    try {
      await deletePartnerCompanyAction(company.id);
      toast.success('Firma usunięta');
      onReload();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editForm.name.trim()) return;
    setSaving(true);
    try {
      await updatePartnerCompanyAction(company.id, {
        ...editForm,
        nip: editForm.nip || null,
        street: editForm.street || null,
        city: editForm.city || null,
        phone: editForm.phone || null,
        email: editForm.email || null,
        notes: editForm.notes || null,
      });
      toast.success('Firma zaktualizowana');
      setIsEditing(false);
      onReload();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd zapisu');
    } finally {
      setSaving(false);
    }
  }

  const toggleTag = (tagId: string) => {
    setEditForm(prev => ({
      ...prev,
      tag_ids: prev.tag_ids.includes(tagId)
        ? prev.tag_ids.filter(id => id !== tagId)
        : [...prev.tag_ids, tagId]
    }));
  };

  const companyTags = company.tags.map((t) => t.tag).filter(Boolean);

  return (
    <div className="border border-border rounded-2xl overflow-hidden bg-card hover:border-primary/20 transition-colors">
      {/* Card header */}
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none"
        onClick={() => { setExpanded((v) => !v); if (!expanded) loadDrivers(); }}
      >
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Building2 className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-foreground truncate">{company.name}</p>
            {company.is_urneo_user && (
              <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-[10px] font-bold text-primary uppercase tracking-wider shrink-0">
                <Sparkles className="w-2.5 h-2.5" />
                Urneo
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            {company.nip && <span className="text-xs text-muted-foreground">NIP: {company.nip}</span>}
            {company.city && (
              <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                <MapPin className="w-2.5 h-2.5" />{company.city}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {companyTags.slice(0, 3).map((tag) => tag && <TagBadge key={tag.id} tag={tag} />)}
          {companyTags.length > 3 && (
            <span className="text-xs text-muted-foreground">+{companyTags.length - 3}</span>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); handleDelete(); }}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors ml-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {company.is_urneo_user && (
        <div className="mx-4 mb-3 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/10 flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
          <div className="w-5 h-5 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
             <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          </div>
          <span className="text-[9px] font-black text-primary uppercase tracking-widest">Firma korzysta z Urneo App</span>
        </div>
      )}

      {/* Expanded */}
      {expanded && (
        <div className="border-t border-border">
          {isEditing ? (
            <form onSubmit={handleUpdate} className="p-6 flex flex-col gap-6 bg-muted/5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-4">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wider">Podstawowe dane</p>
                  <div className="flex flex-col gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-muted-foreground uppercase ml-1">Nazwa firmy</label>
                      <input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="Nazwa firmy"
                        className={inp}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-muted-foreground uppercase ml-1">NIP</label>
                      <input
                        value={editForm.nip}
                        onChange={(e) => setEditForm({ ...editForm, nip: e.target.value })}
                        placeholder="NIP"
                        className={inp}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wider">Adres i kontakt</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-muted-foreground uppercase ml-1">Ulica</label>
                      <input
                        value={editForm.street}
                        onChange={(e) => setEditForm({ ...editForm, street: e.target.value })}
                        placeholder="Ulica"
                        className={inp}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-muted-foreground uppercase ml-1">Miasto</label>
                      <input
                        value={editForm.city}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                        placeholder="Miasto"
                        className={inp}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-muted-foreground uppercase ml-1">Telefon</label>
                      <input
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        placeholder="Telefon"
                        className={inp}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-muted-foreground uppercase ml-1">Email</label>
                      <input
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        placeholder="Email"
                        type="email"
                        className={inp}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wider">Tagi</p>
                <div className="flex flex-wrap gap-2 p-3 rounded-2xl bg-muted/10 border border-border/50">
                  {allTags.map((tag) => {
                    const active = editForm.tag_ids.includes(tag.id);
                    const hex = colorHex(tag.color);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleTag(tag.id)}
                        style={{
                          backgroundColor: active ? hex + '20' : 'transparent',
                          color: active ? hex : 'var(--muted-foreground)',
                          borderColor: active ? hex + '50' : 'var(--border)'
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${!active && 'hover:bg-muted/50'}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${!active && 'opacity-40'}`} style={{ backgroundColor: hex }} />
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                 <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wider">Uwagi</p>
                 <textarea
                   value={editForm.notes}
                   onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                   placeholder="Dodatkowe uwagi..."
                   rows={3}
                   className={`${inp} resize-none min-h-[80px]`}
                 />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Zapisz zmiany
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-0 divide-x divide-border">
              {/* Left: details */}
              <div className="p-4 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide">Dane firmy</p>
                  <button
                    onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 text-primary text-[10px] font-bold hover:bg-primary/20 transition-colors uppercase tracking-tight"
                  >
                    <Pencil className="w-3 h-3" /> Edytuj dane
                  </button>
                </div>
                <div className="flex flex-col gap-2.5 text-sm">
                  {company.nip && (
                    <div className="flex gap-2 items-baseline">
                      <span className="text-[10px] font-bold text-muted-foreground w-16 shrink-0 uppercase">NIP</span>
                      <span className="text-foreground font-semibold tabular-nums">{company.nip}</span>
                    </div>
                  )}
                  {company.street && (
                    <div className="flex gap-2 items-baseline">
                      <span className="text-[10px] font-bold text-muted-foreground w-16 shrink-0 uppercase">Ulica</span>
                      <span className="text-foreground">{company.street}</span>
                    </div>
                  )}
                  {company.city && (
                    <div className="flex gap-2 items-baseline">
                      <span className="text-[10px] font-bold text-muted-foreground w-16 shrink-0 uppercase">Miasto</span>
                      <span className="text-foreground">{company.city}</span>
                    </div>
                  )}
                  {(company.phone || company.email) && (
                    <div className="grid grid-cols-1 gap-2 pt-1">
                      {company.phone && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/30 border border-border/50">
                          <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="text-foreground font-medium">{company.phone}</span>
                        </div>
                      )}
                      {company.email && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/30 border border-border/50">
                          <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="text-foreground font-medium truncate">{company.email}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {company.notes && (
                    <div className="mt-2 p-3 rounded-xl bg-amber-500/5 border border-amber-500/10">
                      <p className="text-[10px] font-bold text-amber-600 uppercase mb-1">Uwagi</p>
                      <p className="text-xs text-foreground/80 leading-relaxed whitespace-pre-wrap">{company.notes}</p>
                    </div>
                  )}
                </div>
                {companyTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {companyTags.map((tag) => tag && <TagBadge key={tag.id} tag={tag} />)}
                  </div>
                )}
              </div>

          {/* Right: drivers */}
          <div className="p-4 flex flex-col gap-3">
            <div className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-muted-foreground" />
              <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide">Kierowcy</p>
              <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full ml-auto">
                {drivers.length}
              </span>
            </div>

            {/* Driver list */}
            {drivers.length > 0 && (
              <div className="flex flex-col divide-y divide-border">
                {drivers.map((d) => (
                  <DriverRow key={d.id} driver={d} companyId={company.id} onDelete={loadDrivers} />
                ))}
              </div>
            )}

            {/* Add driver form */}
            <form onSubmit={addDriver} className="flex flex-col gap-2 pt-2 border-t border-border/50">
              <input
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Imię i nazwisko *"
                className={inp}
              />
              <input
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="Nr telefonu"
                className={inp}
              />
              <button
                type="submit"
                disabled={addingDriver || !driverName.trim()}
                className="flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors disabled:opacity-50"
              >
                {addingDriver ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                Dodaj kierowcę
              </button>
            </form>
          </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────
export function PartnerCompaniesSettings({ branchId, companyId, isAdmin }: Props) {
  const [tags, setTags] = useState<PartnerTag[]>([]);
  const [companies, setCompanies] = useState<PartnerCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Filters
  const [search, setSearch] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Company form
  const [form, setForm] = useState({ nip: '', name: '', street: '', city: '', phone: '', email: '', notes: '' });
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [addFormExpanded, setAddFormExpanded] = useState(false);
  const [gusLoading, setGusLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterTag, filterCity]);

  const loadAll = useCallback(async () => {
    try {
      const { tags: tagsData, companies: companiesData, total: totalRows } = await runDeduped(
        'partner-branch-page',
        `${branchId}\t${debouncedSearch}\t${filterTag}\t${filterCity}\t${page}`,
        () =>
          getPartnerBranchPageDataAction(branchId, {
            search: debouncedSearch || undefined,
            tagId: filterTag || undefined,
            city: filterCity || undefined,
            page,
            pageSize,
          })
      );
      setTags(tagsData);
      setCompanies(companiesData);
      setTotal(totalRows ?? companiesData.length);
    } catch (err: any  ) {
      toast.error('Błąd pobierania danych');
    } finally {
      setLoading(false);
    }
  }, [branchId, debouncedSearch, filterTag, filterCity, page]);

  useEffect(() => { loadAll(); }, [loadAll]);

  async function fetchGus() {
    if (!form.nip.trim()) { toast.error('Wpisz NIP'); return; }
    setGusLoading(true);
    try {
      const d = await getGusDataAction(form.nip);
      setForm((f) => ({ ...f, name: d.name ?? f.name, street: d.street ?? f.street, city: d.city ?? f.city }));
      toast.success('Dane pobrane z rejestru GUS');
    } catch (err: any  ) {
      toast.error(err.message || 'Nie znaleziono firmy');
    } finally {
      setGusLoading(false);
    }
  }

  function toggleTag(id: string) {
    setSelectedTagIds((prev) => prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]);
  }

  async function handleAddCompany(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      setSubmitting(true);
      await addPartnerCompanyAction({
        ...form,
        branch_id: branchId,
        company_id: companyId,
        tag_ids: selectedTagIds,
      });
      toast.success('Firma dodana');
      setForm({ nip: '', name: '', street: '', city: '', phone: '', email: '', notes: '' });
      setSelectedTagIds([]);
      await loadAll();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd dodawania');
    } finally {
      setSubmitting(false);
    }
  }

  // Unique cities for filter
  const cities = [...new Set(companies.map((c) => c.city).filter(Boolean))].sort() as string[];
  const filtered = companies;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[280px_1fr] gap-5 items-start">

      {/* ── LEFT: Tag manager ──────────────────────────────── */}
      <div>
        <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-3">Tagi firm</p>
        <TagManager branchId={branchId} companyId={companyId} tags={tags} onReload={loadAll} />
      </div>

      {/* ── RIGHT: Company management ──────────────────────── */}
      <div className="flex flex-col gap-5 min-w-0">

        {/* Add company form (collapsible) */}
        <div className="bg-muted/20 rounded-2xl border border-border overflow-hidden">
          <button
            type="button"
            onClick={() => setAddFormExpanded((e) => !e)}
            className="flex items-center justify-between w-full px-5 py-3 text-left hover:bg-muted/30 transition-colors"
          >
            <p className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">Dodaj firmę współpracującą</p>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${addFormExpanded ? 'rotate-180' : ''}`} />
          </button>
          {addFormExpanded && (
        <form onSubmit={handleAddCompany} className="flex flex-col gap-4 p-5 pt-0">
          {/* NIP row with GUS fetch */}
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs text-foreground/60 mb-1.5">NIP</label>
              <input
                value={form.nip}
                onChange={(e) => setForm((f) => ({ ...f, nip: e.target.value }))}
                placeholder="np. 1234567890"
                className={inp}
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={fetchGus}
                disabled={gusLoading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-50"
              >
                {gusLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Pobierz dane
              </button>
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs text-foreground/60 mb-1.5">Nazwa firmy *</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required placeholder="Nazwa" className={inp} />
          </div>

          {/* Street + City */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Ulica</label>
              <input value={form.street} onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))} placeholder="ul. Przykładowa 1" className={inp} />
            </div>
            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Miasto</label>
              <input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} placeholder="Warszawa" className={inp} />
            </div>
          </div>

          {/* Phone + Email */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Nr telefonu</label>
              <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+48 000 000 000" className={inp} />
            </div>
            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">E-mail</label>
              <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="biuro@firma.pl" className={inp} />
            </div>
          </div>

          {/* Tags: tło przypisane do tagu, wybrany podświetlony */}
          {tags.length > 0 && (
            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Tagi</label>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => {
                  const active = selectedTagIds.includes(tag.id);
                  const hex = colorHex(tag.color);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      style={{
                        backgroundColor: hex + (active ? '35' : '18'),
                        color: hex,
                        borderColor: active ? hex : hex + '40',
                        boxShadow: active ? `0 0 0 2px ${hex}40` : undefined,
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-all hover:opacity-90"
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: hex }} />
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex items-center justify-center gap-2 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Dodaj firmę
          </button>
        </form>
          )}
        </div>

        {/* Filters: tagi w formie zakładek */}
        <div className="flex flex-col gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Szukaj po nazwie lub NIP..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-input text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground placeholder:text-muted-foreground"
            />
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setFilterTag('')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  !filterTag ? 'bg-primary text-primary-foreground border-primary' : 'border-border bg-muted/30 text-muted-foreground hover:bg-muted/50'
                }`}
              >
                Wszystkie tagi
              </button>
              {tags.map((t) => {
                const hex = colorHex(t.color);
                const active = filterTag === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilterTag(filterTag === t.id ? '' : t.id)}
                    style={{
                      backgroundColor: active ? hex + '30' : hex + '15',
                      color: hex,
                      borderColor: active ? hex : hex + '40',
                      boxShadow: active ? `0 0 0 2px ${hex}50` : undefined,
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border transition-all hover:opacity-90"
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex gap-2 flex-wrap items-center">
            {cities.length > 0 && (
              <select
                value={filterCity}
                onChange={(e) => setFilterCity(e.target.value)}
                className="rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="">Wszystkie miasta</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            <span className="text-xs text-muted-foreground ml-auto">
              {total} {total === 1 ? 'firma' : total < 5 ? 'firmy' : 'firm'}
            </span>
          </div>
        </div>
        {total > pageSize && (
          <div className="flex items-center justify-end gap-2">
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

        {/* Company list */}
        {filtered.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border rounded-2xl">
            <Building2 className="w-9 h-9 mx-auto mb-2 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">
              {total === 0 ? 'Brak firm współpracujących' : 'Brak wyników dla podanych filtrów'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map((company) => (
              <CompanyCard
                key={company.id}
                company={company}
                branchId={branchId}
                companyId={companyId}
                allTags={tags}
                onReload={loadAll}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
