'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { Car, Plus, Loader2, ImagePlus, User } from 'lucide-react';
import { formatDateTimePL } from '@/lib/format';
import { getBranchVehiclesAction, addVehicleAction } from '@/modules/vehicles/vehicles.actions';
import { runDeduped } from '@/lib/inflight-promise';
import { uploadVehicleImageAction } from '@/modules/upload/upload.actions';

const FUEL_TYPES = [
  { value: '', label: '— Rodzaj paliwa —' },
  { value: 'benzyna', label: 'Benzyna' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'lpg', label: 'LPG' },
  { value: 'cng', label: 'CNG' },
  { value: 'elektryczny', label: 'Elektryczny' },
  { value: 'hybryda', label: 'Hybryda' },
  { value: 'wodór', label: 'Wodór' },
];

interface Vehicle {
  id: string;
  vehicle_number: string;
  name: string;
  photo_url?: string | null;
  model?: string | null;
  manufacturer?: string | null;
  fuel_type?: string | null;
  seats_count?: number | null;
  color?: string | null;
  registration_number?: string | null;
  inspection_date?: string | null;
  insurance_date?: string | null;
  added_at: string;
  added_by?: { id: string; first_name: string; last_name: string; user_number: string } | null;
}

interface Props {
  branchId: string;
  companyId: string;
  isAdmin: boolean;
}

const inp =
  'rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground disabled:opacity-40';

export function FleetSettings({ branchId, companyId, isAdmin }: Props) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: '',
    photo_url: '',
    model: '',
    manufacturer: '',
    fuel_type: '',
    seats_count: '',
    color: '',
    registration_number: '',
    inspection_date: '',
    insurance_date: '',
  });

  const load = useCallback(async () => {
    try {
      const data = await runDeduped('branch-fleet', branchId, () => getBranchVehiclesAction(branchId));
      setVehicles(data);
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd pobierania pojazdów');
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    const fd = new FormData();
    fd.set('file', file);
    try {
      const url = await uploadVehicleImageAction(fd);
      setForm((f) => ({ ...f, photo_url: url }));
      toast.success('Zdjęcie dodane');
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd uploadu');
    }
    setUploadingPhoto(false);
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Nazwa jest wymagana');
      return;
    }
    try {
      setSubmitting(true);
      const payload = {
        name: form.name.trim(),
        branch_id: branchId,
        company_id: companyId,
        photo_url: form.photo_url || null,
        model: form.model.trim() || null,
        manufacturer: form.manufacturer.trim() || null,
        fuel_type: form.fuel_type || null,
        seats_count: form.seats_count === '' ? null : parseInt(form.seats_count, 10),
        color: form.color.trim() || null,
        registration_number: form.registration_number.trim() || null,
        inspection_date: form.inspection_date || null,
        insurance_date: form.insurance_date || null,
      };
      
      await addVehicleAction(payload);
      
      toast.success('Pojazd dodany');
      setForm({
        name: '',
        photo_url: '',
        model: '',
        manufacturer: '',
        fuel_type: '',
        seats_count: '',
        color: '',
        registration_number: '',
        inspection_date: '',
        insurance_date: '',
      });
      await load();
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd dodawania');
    } finally {
      setSubmitting(false);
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
    <div className={isAdmin ? 'grid grid-cols-1 md:grid-cols-[340px_1fr] gap-6 items-start' : 'flex flex-col gap-5'}>
      {isAdmin && (
        <div className="md:sticky md:top-24">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5 bg-muted/20 rounded-2xl border border-border">
            <p className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">Dodaj pojazd</p>

            {/* Zdjęcie (opcja) */}
            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Zdjęcie (opcjonalnie)</label>
              <div className="flex items-center gap-3">
                <div className="w-20 h-20 rounded-xl border border-border bg-muted/30 flex items-center justify-center overflow-hidden shrink-0">
                  {form.photo_url ? (
                    <img src={form.photo_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <ImagePlus className="w-8 h-8 text-muted-foreground/50" />
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="text-xs text-primary hover:underline disabled:opacity-50"
                  >
                    {uploadingPhoto ? 'Wysyłanie…' : 'Wybierz zdjęcie'}
                  </button>
                  {form.photo_url && (
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, photo_url: '' }))}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Usuń zdjęcie
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Nazwa *</label>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="np. Ford Transit"
                required
                className={`${inp} w-full`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-foreground/60 mb-1.5">Producent</label>
                <input
                  value={form.manufacturer}
                  onChange={(e) => setForm((f) => ({ ...f, manufacturer: e.target.value }))}
                  placeholder="np. Ford"
                  className={`${inp} w-full`}
                />
              </div>
              <div>
                <label className="block text-xs text-foreground/60 mb-1.5">Model</label>
                <input
                  value={form.model}
                  onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
                  placeholder="np. Transit"
                  className={`${inp} w-full`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Rodzaj paliwa</label>
              <select
                value={form.fuel_type}
                onChange={(e) => setForm((f) => ({ ...f, fuel_type: e.target.value }))}
                className={`${inp} w-full`}
              >
                {FUEL_TYPES.map((opt) => (
                  <option key={opt.value || 'empty'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-foreground/60 mb-1.5">Ilość miejsc</label>
                <input
                  type="number"
                  min={1}
                  value={form.seats_count}
                  onChange={(e) => setForm((f) => ({ ...f, seats_count: e.target.value }))}
                  placeholder="—"
                  className={`${inp} w-full`}
                />
              </div>
              <div>
                <label className="block text-xs text-foreground/60 mb-1.5">Kolor</label>
                <input
                  value={form.color}
                  onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                  placeholder="np. biały"
                  className={`${inp} w-full`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-foreground/60 mb-1.5">Nr rejestracyjny</label>
              <input
                value={form.registration_number}
                onChange={(e) => setForm((f) => ({ ...f, registration_number: e.target.value.toUpperCase() }))}
                placeholder="np. WA 12345"
                className={`${inp} w-full`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-foreground/60 mb-1.5">Data przeglądu</label>
                <input
                  type="date"
                  value={form.inspection_date}
                  onChange={(e) => setForm((f) => ({ ...f, inspection_date: e.target.value }))}
                  className={`${inp} w-full`}
                />
              </div>
              <div>
                <label className="block text-xs text-foreground/60 mb-1.5">Data ubezpieczenia</label>
                <input
                  type="date"
                  value={form.insurance_date}
                  onChange={(e) => setForm((f) => ({ ...f, insurance_date: e.target.value }))}
                  className={`${inp} w-full`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Dodaj pojazd
            </button>
          </form>
        </div>
      )}

      <div className="min-w-0">
        {vehicles.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-2xl">
            <Car className="w-9 h-9 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Brak pojazdów w flocie</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="flex gap-4 p-4 bg-card rounded-2xl border border-border hover:border-primary/20 transition-colors"
              >
                <div className="w-20 h-20 rounded-xl bg-muted/30 flex items-center justify-center overflow-hidden shrink-0">
                  {v.photo_url ? (
                    <img src={v.photo_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Car className="w-8 h-8 text-muted-foreground/50" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground">
                    {v.name}
                    <span className="ml-2 text-xs text-muted-foreground font-normal">#{v.vehicle_number}</span>
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1 text-xs text-muted-foreground">
                    {v.manufacturer && v.model && <span>{v.manufacturer} {v.model}</span>}
                    {v.registration_number && <span>{v.registration_number}</span>}
                    {v.fuel_type && <span>{v.fuel_type}</span>}
                    {v.seats_count != null && <span>{v.seats_count} miejsc</span>}
                    {v.color && <span>{v.color}</span>}
                  </div>
                  {(v.added_by || v.added_at) && (
                    <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {v.added_by
                        ? `${v.added_by.first_name} ${v.added_by.last_name} (${v.added_by.user_number})`
                        : '—'}
                      {' · '}
                      {v.added_at ? formatDateTimePL(v.added_at) : '—'}
                    </p>
                  )}
                  {(v.inspection_date || v.insurance_date) && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Przegląd: {v.inspection_date ?? '—'} · Ubezpieczenie: {v.insurance_date ?? '—'}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
