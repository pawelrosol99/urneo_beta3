'use client';

import { useState } from 'react';
import { User, MapPin, Calendar, Flame, Church, HandHeart, Package, Pencil, Car, Users, FileText, Box } from 'lucide-react';
import type { Funeral } from '@/modules/funerals/funerals.actions';
import { formatDateTimePL } from '@/lib/format';
import { AddFuneralModal } from './AddFuneralModal';

const sectionCard = 'bg-muted/20 rounded-2xl border border-border p-4 flex flex-col gap-4';
const sectionTitle = 'text-xs font-semibold text-foreground/70 uppercase tracking-wide';
const labelSm = 'block text-[10px] text-foreground/60 mb-1';
const valueClass = 'text-sm text-foreground';

const GRAVE_LABELS: Record<string, string> = { ziemny: 'Grób ziemny', murowany: 'Grób murowany', kolumbarium: 'Kolumbarium' };
const OPEN_CLOSE_LABELS: Record<string, string> = { cemetery: 'Cmentarz', own: 'Własne' };

type TabId = 'summary' | 'pickup' | 'data' | 'planning' | 'products' | 'zus';

interface Props {
  funeral: Funeral;
  branchId: string;
  companyId: string;
  isAdmin: boolean;
  isEditing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSaved: () => void;
}

export function FuneralExpandedContent({ funeral, branchId, companyId, isAdmin, isEditing, onEdit, onCancelEdit, onSaved }: Props) {
  const [tab, setTab] = useState<TabId>('summary');
  const deceasedName = [funeral.deceased_first_name, funeral.deceased_last_name].filter(Boolean).join(' ') || '—';
  const commissioningName = [funeral.commissioning_first_name, funeral.commissioning_last_name].filter(Boolean).join(' ') || '—';
  const events = funeral.events ?? [];
  const cremEv = events.find((e: { event_type: string }) => e.event_type === 'CREMATION');
  const fareEv = events.find((e: { event_type: string }) => e.event_type === 'FAREWELL');
  const massEv = events.find((e: { event_type: string }) => e.event_type === 'MASS');
  const row = funeral as unknown as Record<string, unknown>;
  const cemeteryName = (row.cemetery_custom_text as string) || null;
  const graveType = row.cemetery_grave_type as string | null;
  const graveOpening = row.cemetery_grave_opening as string | null;
  const graveClosing = row.cemetery_grave_closing as string | null;
  const funeralType = (row.funeral_type as string) || 'NORMAL';

  if (isEditing) {
    return (
      <div className="border-t border-border bg-card rounded-b-2xl shadow-lg overflow-hidden">
        <AddFuneralModal
          branchId={branchId}
          companyId={companyId}
          funeralId={funeral.id}
          funeralNumber={funeral.funeral_number}
          onClose={onCancelEdit}
          onSaved={onSaved}
          renderInline
        />
      </div>
    );
  }

  return (
    <div className="border-t border-border flex flex-col bg-card rounded-b-2xl shadow-lg overflow-hidden">
      {/* Pasek zakładek — i akcje */}
      <div className="flex items-center justify-between border-b border-border px-6 flex-wrap bg-muted/5">
        <div className="flex flex-wrap">
          <button
            type="button"
            onClick={() => setTab('summary')}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'summary' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            Podsumowanie
          </button>
          <button
            type="button"
            onClick={() => setTab('pickup')}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'pickup' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            Odbior ciała
          </button>
          <button
            type="button"
            onClick={() => setTab('data')}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'data' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            Dane
          </button>
          <button
            type="button"
            onClick={() => setTab('planning')}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'planning' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            Planowanie
          </button>
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'products' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            Produkty i usługi
          </button>
          <button
            type="button"
            onClick={() => setTab('zus')}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'zus' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            ZUS
          </button>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 my-1.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground shadow-sm hover:bg-muted transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" /> Edytuj
          </button>
        )}
      </div>

      <div className="p-5 overflow-y-auto flex flex-col gap-5 min-h-[200px]">
        {tab === 'summary' && (
          <>
            {/* Blok: Zmarły + Adres odbioru, wyjazd, karawan, pracownik */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <User className="w-3.5 h-3.5 text-primary" /> Zmarły
                </p>
                <p className="text-base font-semibold text-foreground">{deceasedName}</p>
                {funeral.deceased_date_of_death && (
                  <p className="text-sm text-muted-foreground">Data zgonu: {funeral.deceased_date_of_death}</p>
                )}
              </div>
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <MapPin className="w-3.5 h-3.5 text-primary" /> Adres odbioru · Wyjazd
                </p>
                <p className="text-sm font-medium text-foreground">
                  {funeral.body_pickup_address || (funeral.partner_company as { name?: string } | null)?.name || '—'}
                </p>
                <p className="text-sm text-foreground mt-1">
                  {funeral.body_pickup_departure_at ? formatDateTimePL(funeral.body_pickup_departure_at) : '—'}
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {funeral.vehicles?.length ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground bg-muted/60 rounded-lg px-2.5 py-1">
                      <Car className="w-3.5 h-3.5 text-primary" />
                      {funeral.vehicles.map((v) => v.name).join(', ')}
                    </span>
                  ) : null}
                  {funeral.employees?.length ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground bg-muted/60 rounded-lg px-2.5 py-1">
                      <Users className="w-3.5 h-3.5 text-primary" />
                      {funeral.employees.map((e) => `${e.first_name} ${e.last_name}`).join(', ')}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Plan: Pożegnanie, Kremacja, Msza */}
            <div className={sectionCard}>
              <p className={`${sectionTitle} flex items-center gap-2 mb-3`}>
                <Calendar className="w-3.5 h-3.5 text-primary" /> Plan
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex items-start gap-2">
                  <HandHeart className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Pożegnanie</p>
                    <p className="text-sm font-medium text-foreground">{fareEv?.scheduled_at ? formatDateTimePL(fareEv.scheduled_at) : (row.farewell_custom_text as string) || '—'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Flame className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Kremacja</p>
                    <p className="text-sm font-medium text-foreground">{cremEv?.scheduled_at ? formatDateTimePL(cremEv.scheduled_at) : '—'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Church className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Msza</p>
                    <p className="text-sm font-medium text-foreground">{massEv?.scheduled_at ? formatDateTimePL(massEv.scheduled_at) : (row.mass_custom_text as string) || '—'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Cmentarz: nazwa, kwatera, otwarcie/zamknięcie grobu, uwagi */}
            <div className={sectionCard}>
              <p className={`${sectionTitle} flex items-center gap-2 mb-3`}>
                <Church className="w-3.5 h-3.5 text-primary" /> Cmentarz
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {cemeteryName && <div><p className="text-[10px] text-muted-foreground uppercase tracking-wide">Nazwa</p><p className="text-sm font-medium text-foreground">{cemeteryName}</p></div>}
                {(row.cemetery_address as string) && <div><p className="text-[10px] text-muted-foreground uppercase tracking-wide">Kwatera / adres</p><p className="text-sm text-foreground">{row.cemetery_address as string}</p></div>}
                {graveOpening && <div><p className="text-[10px] text-muted-foreground uppercase tracking-wide">Otwarcie grobu</p><p className="text-sm text-foreground">{OPEN_CLOSE_LABELS[graveOpening] ?? graveOpening}</p></div>}
                {graveClosing && <div><p className="text-[10px] text-muted-foreground uppercase tracking-wide">Zamknięcie grobu</p><p className="text-sm text-foreground">{OPEN_CLOSE_LABELS[graveClosing] ?? graveClosing}</p></div>}
              </div>
              {(row.notes as string)?.trim() && (
                <div className="mt-2 pt-3 border-t border-border">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide flex items-center gap-1 mb-1"><FileText className="w-3 h-3" /> Uwagi do pogrzebu</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{row.notes as string}</p>
                </div>
              )}
            </div>

            {/* Grób: ziemny / murowany / kolumbarium · Rodzaj pogrzebu */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {graveType && (
                <div className={sectionCard}>
                  <p className={`${sectionTitle} flex items-center gap-2`}>
                    <Box className="w-3.5 h-3.5 text-primary" /> Grób
                  </p>
                  <p className="text-sm font-medium text-foreground">{GRAVE_LABELS[graveType] ?? graveType}</p>
                </div>
              )}
              <div className={sectionCard}>
                <p className={sectionTitle}>Rodzaj pogrzebu</p>
                <p className="text-sm font-medium text-foreground">{funeralType === 'CREMATION' ? 'Kremacja' : 'Pogrzeb tradycyjny'}</p>
              </div>
            </div>

            {/* Karawany i pracownicy (jeśli są) — osobna sekcja */}
            {((funeral.vehicles?.length ?? 0) > 0 || (funeral.employees?.length ?? 0) > 0) && (
              <div className={sectionCard}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {funeral.vehicles?.length ? (
                    <div>
                      <p className={`${sectionTitle} flex items-center gap-2 mb-2`}><Car className="w-3.5 h-3.5 text-primary" /> Karawany</p>
                      <div className="flex flex-wrap gap-2">
                        {funeral.vehicles.map((v) => (
                          <span key={v.id} className="text-sm font-medium text-foreground bg-muted/50 rounded-lg px-2.5 py-1">{v.name}{v.vehicle_number ? ` · ${v.vehicle_number}` : ''}</span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {funeral.employees?.length ? (
                    <div>
                      <p className={`${sectionTitle} flex items-center gap-2 mb-2`}><Users className="w-3.5 h-3.5 text-primary" /> Pracownicy</p>
                      <div className="flex flex-wrap gap-2">
                        {funeral.employees.map((e) => (
                          <span key={e.user_id} className="text-sm font-medium text-foreground bg-muted/50 rounded-lg px-2.5 py-1">{e.first_name} {e.last_name}</span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'pickup' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <User className="w-3.5 h-3.5 text-primary" /> Zmarły i adres odbioru
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div><span className={labelSm}>Imię zmarłego</span><p className={valueClass}>{funeral.deceased_first_name || '—'}</p></div>
                  <div><span className={labelSm}>Nazwisko</span><p className={valueClass}>{funeral.deceased_last_name || '—'}</p></div>
                </div>
                <div><span className={labelSm}>Adres odbioru ciała</span><p className={valueClass}>{funeral.body_pickup_address || (funeral.partner_company as { name?: string } | null)?.name || '—'}</p></div>
              </div>
              <div className={`${sectionCard} bg-primary/5 border-primary/20`}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <User className="w-3.5 h-3.5 text-primary" /> Osoba zlecająca
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div><span className={labelSm}>Imię</span><p className={valueClass}>{funeral.commissioning_first_name || '—'}</p></div>
                  <div><span className={labelSm}>Nazwisko</span><p className={valueClass}>{funeral.commissioning_last_name || '—'}</p></div>
                  <div className="col-span-2"><span className={labelSm}>Nr telefonu</span><p className={valueClass}>{funeral.commissioning_phone || '—'}</p></div>
                </div>
              </div>
            </div>
            <div className={sectionCard}>
              <p className={`${sectionTitle} flex items-center gap-2`}>
                <Calendar className="w-3.5 h-3.5 text-primary" /> Wyjazd · Pojazdy · Pracownicy
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><span className={labelSm}>Data i godzina wyjazdu</span><p className={valueClass}>{funeral.body_pickup_departure_at ? formatDateTimePL(funeral.body_pickup_departure_at) : '—'}</p></div>
                <div><span className={labelSm}>Pojazdy</span><p className={valueClass}>{funeral.vehicles?.length ? funeral.vehicles.map((v) => v.name).join(', ') : 'Brak'}</p></div>
                <div><span className={labelSm}>Pracownicy</span><p className={valueClass}>{funeral.employees?.length ? funeral.employees.map((e) => `${e.first_name} ${e.last_name}`).join(', ') : 'Brak'}</p></div>
              </div>
            </div>
          </>
        )}

        {tab === 'data' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={sectionCard}>
              <p className={sectionTitle}>Osoba zmarła</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className={labelSm}>Imię</span><p className={valueClass}>{funeral.deceased_first_name || '—'}</p></div>
                <div><span className={labelSm}>Nazwisko</span><p className={valueClass}>{funeral.deceased_last_name || '—'}</p></div>
                <div className="col-span-2"><span className={labelSm}>Ulica</span><p className={valueClass}>{funeral.deceased_street || '—'}</p></div>
                <div><span className={labelSm}>Kod pocztowy</span><p className={valueClass}>{funeral.deceased_postal_code || '—'}</p></div>
                <div><span className={labelSm}>Miasto</span><p className={valueClass}>{funeral.deceased_city || '—'}</p></div>
                <div><span className={labelSm}>Data zgonu</span><p className={valueClass}>{funeral.deceased_date_of_death || '—'}</p></div>
                <div><span className={labelSm}>Data urodzenia</span><p className={valueClass}>{funeral.deceased_date_of_birth || '—'}</p></div>
                <div><span className={labelSm}>Miejsce urodzenia</span><p className={valueClass}>{funeral.deceased_place_of_birth || '—'}</p></div>
                <div><span className={labelSm}>Nr aktu zgonu</span><p className={valueClass}>{funeral.death_certificate_number || '—'}</p></div>
                <div><span className={labelSm}>USC</span><p className={valueClass}>{funeral.registry_office || '—'}</p></div>
              </div>
            </div>
            <div className={sectionCard}>
              <p className={sectionTitle}>Osoba zlecająca</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className={labelSm}>Imię i nazwisko</span><p className={valueClass}>{commissioningName}</p></div>
                <div className="col-span-2"><span className={labelSm}>Ulica</span><p className={valueClass}>{funeral.commissioning_street || '—'}</p></div>
                <div><span className={labelSm}>Kod</span><p className={valueClass}>{funeral.commissioning_postal_code || '—'}</p></div>
                <div><span className={labelSm}>Miasto</span><p className={valueClass}>{funeral.commissioning_city || '—'}</p></div>
                <div><span className={labelSm}>Email</span><p className={valueClass}>{funeral.commissioning_email || '—'}</p></div>
                <div><span className={labelSm}>Telefon</span><p className={valueClass}>{funeral.commissioning_phone || '—'}</p></div>
              </div>
            </div>
          </div>
        )}

        {tab === 'planning' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <Flame className="w-3.5 h-3.5 text-primary" /> Kremacja
                </p>
                <p className={valueClass}>{cremEv?.scheduled_at ? formatDateTimePL(cremEv.scheduled_at) : '—'}</p>
              </div>
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <Church className="w-3.5 h-3.5 text-primary" /> Cmentarz
                </p>
                <p className={valueClass}>{(row.cemetery_custom_text as string) || (row.cemetery_address as string) || '—'}</p>
              </div>
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <Church className="w-3.5 h-3.5 text-primary" /> Msza
                </p>
                <p className={valueClass}>{massEv?.scheduled_at ? formatDateTimePL(massEv.scheduled_at) : (row.mass_custom_text as string) || '—'}</p>
              </div>
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <HandHeart className="w-3.5 h-3.5 text-primary" /> Pożegnanie
                </p>
                <p className={valueClass}>{fareEv?.scheduled_at ? formatDateTimePL(fareEv.scheduled_at) : (row.farewell_custom_text as string) || '—'}</p>
              </div>
            </div>
            {(row.notes as string)?.trim() && (
              <div className={sectionCard}>
                <p className={sectionTitle}>Uwagi do pogrzebu</p>
                <p className="text-sm text-foreground whitespace-pre-wrap">{row.notes as string}</p>
              </div>
            )}
          </>
        )}

        {tab === 'products' && (
          <div className={sectionCard}>
            <p className={`${sectionTitle} flex items-center gap-2`}>
              <Package className="w-3.5 h-3.5 text-primary" /> Produkty i usługi
            </p>
            {funeral.products?.length ? (
              <div className="space-y-2">
                {funeral.products.map((p) => (
                  <div key={p.id} className="flex justify-between items-center text-sm py-1 border-b border-border/50 last:border-0">
                    <span className="text-foreground">{p.link_name ?? '—'}: {p.product_number} — {p.product_name} × {p.quantity}</span>
                    <span className="font-medium tabular-nums text-foreground">{(p.quantity * p.unit_price).toFixed(2)} zł</span>
                  </div>
                ))}
                <p className="text-sm font-semibold text-foreground pt-2 flex justify-between">
                  <span>Razem</span>
                  <span className="tabular-nums">
                    {funeral.products.reduce((sum, p) => sum + p.quantity * p.unit_price, 0).toFixed(2)} zł
                  </span>
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Brak przypisanych produktów. Aby dodać, użyj przycisku „Edytuj”.</p>
            )}
          </div>
        )}

        {tab === 'zus' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={sectionCard}>
              <p className={sectionTitle}>Dane osoby zmarłej</p>
              <div className="grid grid-cols-1 gap-3 text-sm">
                <div><span className={labelSm}>Nr emerytury lub renty</span><p className={valueClass}>{(row.pension_number as string) || '—'}</p></div>
                <div><span className={labelSm}>NIP zakładu pracy lub dane pracodawcy</span><p className={valueClass}>{(row.employer_nip_or_data as string) || '—'}</p></div>
              </div>
            </div>
            <div className={sectionCard}>
              <p className={sectionTitle}>Dane osoby zlecającej</p>
              <div className="grid grid-cols-1 gap-3 text-sm">
                <div><span className={labelSm}>Numer konta bankowego</span><p className={valueClass}>{(row.commissioning_bank_account as string) || '—'}</p></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
