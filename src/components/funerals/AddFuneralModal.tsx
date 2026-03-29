'use client';

import { useState, useEffect, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import { X, User, Calendar, Car, Users, Building2, Search, ChevronDown, ChevronUp, History, ImagePlus, FileText, Flame, Church, MapPin, HandHeart, Flower2, CheckCircle2, UserCircle, Package, Check, LayoutGrid, List } from 'lucide-react';
import { createFuneralAction, getFuneralByIdAction, updateFuneralAction, getFuneralEditHistoryAction, getNextFuneralNumberAction, type CreateFuneralInput, type UpdateFuneralInput } from '@/modules/funerals/funerals.actions';
import { getPartnerCompaniesAction, type PartnerCompany, type PartnerTag } from '@/modules/partners/partners.actions';
import { getBranchVehiclesAction } from '@/modules/vehicles/vehicles.actions';
import { getBranchEmployeesAction } from '@/modules/employees/employees.actions';
import { getBranchFuneralLinksAction, type BranchFuneralLink } from '@/modules/funeral-links/funeral-links.actions';
import { getInventoryAction, updateInventoryQuantityAction, restoreInventoryQuantitiesAction } from '@/modules/products/products.actions';
import { uploadFuneralDocumentAction } from '@/modules/upload/upload.actions';
import { toast } from 'sonner';
import { formatDateTimePL } from '@/lib/format';

// Styl pól i etykiet jak w zakładce Firmy współpracujące
const inp = 'w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary placeholder:text-muted-foreground disabled:opacity-40';
const inpSm = 'w-full rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary placeholder:text-muted-foreground disabled:opacity-40';
const labelClass = 'block text-xs text-foreground/60 mb-1.5';
const labelSm = 'block text-[10px] text-foreground/60 mb-1';
const sectionCard = 'bg-muted/20 rounded-2xl border border-border p-4 flex flex-col gap-4';
const sectionTitle = 'text-xs font-semibold text-foreground/70 uppercase tracking-wide';

interface Props {
  branchId: string;
  companyId: string;
  funeralId?: string;
  funeralNumber?: string | null;
  onClose: () => void;
  onSaved: () => void;
  /** Gdy true, formularz renderowany inline (np. w rozwijanej karcie) bez overlay */
  renderInline?: boolean;
}

interface VehicleOption {
  id: string;
  name: string;
  vehicle_number?: string;
  photo_url?: string | null;
  registration_number?: string | null;
  color?: string | null;
}

interface EmployeeOption {
  user_id: string;
  first_name: string;
  last_name: string;
  photo_url?: string | null;
  phone?: string | null;
}

function isImageFile(f: File) {
  return f.type.startsWith('image/');
}

function syncTwoSlotPreviews(
  files: [File | null, File | null],
  setter: (p: [{ url: string; isImage: boolean } | null, { url: string; isImage: boolean } | null]) => void
) {
  const next: [{ url: string; isImage: boolean } | null, { url: string; isImage: boolean } | null] = [
    files[0] ? { url: URL.createObjectURL(files[0]), isImage: isImageFile(files[0]) } : null,
    files[1] ? { url: URL.createObjectURL(files[1]), isImage: isImageFile(files[1]) } : null,
  ];
  setter(next);
  return () => next.forEach((p) => p && URL.revokeObjectURL(p.url));
}

function syncSinglePreview(
  file: File | null,
  setter: (p: { url: string; isImage: boolean } | null) => void
) {
  if (!file) {
    setter(null);
    return () => {};
  }
  const next = { url: URL.createObjectURL(file), isImage: isImageFile(file) };
  setter(next);
  return () => URL.revokeObjectURL(next.url);
}

const WarehouseProductCard = memo(function WarehouseProductCard({
  productNumber,
  name,
  salePrice,
  availableQty,
  photoUrl,
  onAdd,
}: {
  productNumber: string;
  name: string;
  salePrice: number;
  availableQty: number;
  photoUrl?: string | null;
  onAdd: (quantity: number) => void;
}) {
  const [qty, setQty] = useState(1);
  const validQty = Math.min(Math.max(1, qty), availableQty);
  return (
    <div className="rounded-xl border border-border bg-card p-3 flex flex-col gap-2">
      <div className="flex gap-3">
        <div className="w-14 h-14 rounded-lg bg-muted shrink-0 overflow-hidden flex items-center justify-center">
          {photoUrl ? (
            <img src={photoUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <Package className="w-6 h-6 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground truncate">{productNumber}</p>
          <p className="text-sm font-medium text-foreground line-clamp-2">{name}</p>
          <p className="text-xs text-foreground/70 mt-0.5">{salePrice.toFixed(2)} zł/szt. · dostępne: {availableQty}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={1}
          max={availableQty}
          value={validQty}
          onChange={(e) => setQty(parseInt(e.target.value, 10) || 1)}
          className="w-16 rounded-lg border border-border bg-input px-2 py-1.5 text-xs text-foreground"
        />
        <button
          type="button"
          onClick={() => onAdd(validQty)}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
        >
          <Check className="w-3.5 h-3.5" /> Dodaj do pogrzebu
        </button>
      </div>
    </div>
  );
});

const WarehouseProductTableRow = memo(function WarehouseProductTableRow({
  productNumber,
  name,
  salePrice,
  availableQty,
  onAdd,
}: {
  productNumber: string;
  name: string;
  salePrice: number;
  availableQty: number;
  onAdd: (quantity: number) => void;
}) {
  const [qty, setQty] = useState(1);
  const validQty = Math.min(Math.max(1, qty), availableQty);
  return (
    <tr className="border-b border-border last:border-0 hover:bg-muted/30">
      <td className="px-3 py-2 text-foreground/90">{productNumber}</td>
      <td className="px-3 py-2 text-foreground font-medium">{name}</td>
      <td className="px-3 py-2 text-foreground/80">{salePrice.toFixed(2)} zł</td>
      <td className="px-3 py-2 text-muted-foreground">{availableQty}</td>
      <td className="px-3 py-2">
        <input
          type="number"
          min={1}
          max={availableQty}
          value={validQty}
          onChange={(e) => setQty(parseInt(e.target.value, 10) || 1)}
          className="w-full rounded border border-border bg-input px-2 py-1 text-xs text-foreground"
        />
      </td>
      <td className="px-3 py-2">
        <button
          type="button"
          onClick={() => onAdd(validQty)}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
        >
          <Check className="w-3.5 h-3.5" /> Dodaj do pogrzebu
        </button>
      </td>
    </tr>
  );
});

export type FuneralSelectedProduct = {
  product_id: string;
  product_number: string;
  name: string;
  sale_price: number;
  quantity: number;
};

export function AddFuneralModal({ branchId, companyId, funeralId, funeralNumber, onClose, onSaved, renderInline = false }: Props) {
  const [tab, setTab] = useState<'pickup' | 'data' | 'planning' | 'zus' | 'products'>('pickup');
  const [submitting, setSubmitting] = useState(false);
  const [partners, setPartners] = useState<PartnerCompany[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [showPartnerList, setShowPartnerList] = useState(false);
  const [partnerSearch, setPartnerSearch] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<{ edited_at: string; change_summary: string | null; user: { first_name: string; last_name: string } | null }[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [nextFuneralNumber, setNextFuneralNumber] = useState<string | null>(null);
  const [funeralDataLoading, setFuneralDataLoading] = useState(false);

  const [deceasedFirst, setDeceasedFirst] = useState('');
  const [deceasedLast, setDeceasedLast] = useState('');
  const [bodyPickupAddress, setBodyPickupAddress] = useState('');
  const [partnerCompanyId, setPartnerCompanyId] = useState<string | null>(null);
  const [commissioningFirst, setCommissioningFirst] = useState('');
  const [commissioningLast, setCommissioningLast] = useState('');
  const [commissioningPhone, setCommissioningPhone] = useState('');
  const [departureAt, setDepartureAt] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });
  const [vehicleIds, setVehicleIds] = useState<string[]>([]);
  const [employeeIds, setEmployeeIds] = useState<string[]>([]);

  const [deceasedStreet, setDeceasedStreet] = useState('');
  const [deceasedPostal, setDeceasedPostal] = useState('');
  const [deceasedCity, setDeceasedCity] = useState('');
  const [deceasedDateOfDeath, setDeceasedDateOfDeath] = useState('');
  const [deceasedDateOfBirth, setDeceasedDateOfBirth] = useState('');
  const [deceasedPlaceOfBirth, setDeceasedPlaceOfBirth] = useState('');
  const [deathCertNumber, setDeathCertNumber] = useState('');
  const [registryOffice, setRegistryOffice] = useState('');
  const [commissioningStreet, setCommissioningStreet] = useState('');
  const [commissioningPostal, setCommissioningPostal] = useState('');
  const [commissioningCity, setCommissioningCity] = useState('');
  const [commissioningIdNumber, setCommissioningIdNumber] = useState('');
  const [commissioningIdSeries, setCommissioningIdSeries] = useState('');
  const [commissioningEmail, setCommissioningEmail] = useState('');

  // Pliki dokumentów — osoba zmarła (2 sloty na dowód: [0] i [1])
  const [deceasedIdCardFiles, setDeceasedIdCardFiles] = useState<[File | null, File | null]>([null, null]);
  const [deceasedDeathCertFile, setDeceasedDeathCertFile] = useState<File | null>(null);
  const [deceasedZusCardFile, setDeceasedZusCardFile] = useState<File | null>(null);
  const [deceasedDeathCardFile, setDeceasedDeathCardFile] = useState<File | null>(null);
  // Pliki dokumentów — osoba zlecająca (2 sloty na dowód)
  const [commissioningIdCardFiles, setCommissioningIdCardFiles] = useState<[File | null, File | null]>([null, null]);
  // Uwagi do pogrzebu (w obu zakładkach)
  const [notes, setNotes] = useState('');
  
  // ZUS
  const [pensionNumber, setPensionNumber] = useState('');
  const [employerNipOrData, setEmployerNipOrData] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [zusStatus, setZusStatus] = useState('BRAK');
  const [zusAllowanceAmount, setZusAllowanceAmount] = useState<number | ''>(4000);
  const [zusDeathCertFile, setZusDeathCertFile] = useState<File | null>(null);
  const [zusKinshipFile, setZusKinshipFile] = useState<File | null>(null);
  const [zusEmploymentFile, setZusEmploymentFile] = useState<File | null>(null);
  const [zusDeathCertUrl, setZusDeathCertUrl] = useState<string | null>(null);
  const [zusKinshipUrl, setZusKinshipUrl] = useState<string | null>(null);
  const [zusEmploymentUrl, setZusEmploymentUrl] = useState<string | null>(null);
  const [zusDeathCertPreview, setZusDeathCertPreview] = useState<{ url: string; isImage: boolean } | null>(null);
  const [zusKinshipPreview, setZusKinshipPreview] = useState<{ url: string; isImage: boolean } | null>(null);
  const [zusEmploymentPreview, setZusEmploymentPreview] = useState<{ url: string; isImage: boolean } | null>(null);

  // Existing URLs for documents (when editing)
  const [deceasedIdFrontUrl, setDeceasedIdFrontUrl] = useState<string | null>(null);
  const [deceasedIdBackUrl, setDeceasedIdBackUrl] = useState<string | null>(null);
  const [deceasedDeathCertUrl, setDeceasedDeathCertUrl] = useState<string | null>(null);
  const [deceasedZusCardUrl, setDeceasedZusCardUrl] = useState<string | null>(null);
  const [deceasedDeathCardUrl, setDeceasedDeathCardUrl] = useState<string | null>(null);
  const [commissioningIdFrontUrl, setCommissioningIdFrontUrl] = useState<string | null>(null);
  const [commissioningIdBackUrl, setCommissioningIdBackUrl] = useState<string | null>(null);
  const [marriageCertUrl, setMarriageCertUrl] = useState<string | null>(null);

  // Planowanie
  const [funeralType, setFuneralType] = useState<'NORMAL' | 'CREMATION'>('NORMAL');
  const [cremationPartnerId, setCremationPartnerId] = useState<string | null>(null);
  const [cremationPartnerSearch, setCremationPartnerSearch] = useState('');
  const [cremationAt, setCremationAt] = useState('');
  const [cremationEmployeeIds, setCremationEmployeeIds] = useState<string[]>([]);
  const [cremationVehicleIds, setCremationVehicleIds] = useState<string[]>([]);
  const [cremationFamilyPresent, setCremationFamilyPresent] = useState<boolean | null>(null);
  const [cremationConfirmed, setCremationConfirmed] = useState(false);
  const [cemeteryPartnerId, setCemeteryPartnerId] = useState<string | null>(null);
  const [cemeteryPartnerSearch, setCemeteryPartnerSearch] = useState('');
  const [cemeteryCustomText, setCemeteryCustomText] = useState('');
  const [cemeteryAddress, setCemeteryAddress] = useState('');
  const [cemeteryGraveType, setCemeteryGraveType] = useState<'ziemny' | 'murowany' | 'kolumbarium' | ''>('');
  const [cemeteryGraveOpening, setCemeteryGraveOpening] = useState<'cemetery' | 'own' | ''>('');
  const [cemeteryGraveClosing, setCemeteryGraveClosing] = useState<'cemetery' | 'own' | ''>('');
  const [massPartnerId, setMassPartnerId] = useState<string | null>(null);
  const [massPartnerSearch, setMassPartnerSearch] = useState('');
  const [massCustomText, setMassCustomText] = useState('');
  const [massAt, setMassAt] = useState('');
  const [showFarewell, setShowFarewell] = useState(false);
  const [farewellPartnerId, setFarewellPartnerId] = useState<string | null>(null);
  const [farewellPartnerSearch, setFarewellPartnerSearch] = useState('');
  const [farewellCustomText, setFarewellCustomText] = useState('');
  const [farewellAt, setFarewellAt] = useState('');
  const [showCremationPartnerList, setShowCremationPartnerList] = useState(false);
  const [showCemeteryPartnerList, setShowCemeteryPartnerList] = useState(false);
  const [showMassPartnerList, setShowMassPartnerList] = useState(false);
  const [showFarewellPartnerList, setShowFarewellPartnerList] = useState(false);
  // Pełny ekran podglądu (url lub blob URL, czy PDF)
  const [fullscreenPreview, setFullscreenPreview] = useState<{ url: string; isPdf: boolean } | null>(null);
  // Preview URLs dla miniaturek (tworzone/revoke przy zmianie plików)
  const [deceasedIdCardPreviews, setDeceasedIdCardPreviews] = useState<[{ url: string; isImage: boolean } | null, { url: string; isImage: boolean } | null]>([null, null]);
  const [deceasedDeathCertPreview, setDeceasedDeathCertPreview] = useState<{ url: string; isImage: boolean } | null>(null);
  const [deceasedZusPreview, setDeceasedZusPreview] = useState<{ url: string; isImage: boolean } | null>(null);
  const [deceasedDeathCardPreview, setDeceasedDeathCardPreview] = useState<{ url: string; isImage: boolean } | null>(null);
  const [commissioningIdCardPreviews, setCommissioningIdCardPreviews] = useState<[{ url: string; isImage: boolean } | null, { url: string; isImage: boolean } | null]>([null, null]);

  // Produkty i usługi (zakładka)
  const [funeralLinks, setFuneralLinks] = useState<BranchFuneralLink[]>([]);
  const [branchInventory, setBranchInventory] = useState<Array<{ id: string; product_id: string; quantity: number; product?: { id: string; product_number: string; name: string; sale_price: number; category_id?: string; subcategory_id?: string } }>>([]);
  const [selectedProductsByLink, setSelectedProductsByLink] = useState<Record<string, FuneralSelectedProduct>>({});
  const [pendingDeductions, setPendingDeductions] = useState<{ product_id: string; quantity: number }[]>([]);
  const [pickerOpenForLinkId, setPickerOpenForLinkId] = useState<string | null>(null);
  const [productsTabLoading, setProductsTabLoading] = useState(false);
  const [warehouseModalView, setWarehouseModalView] = useState<'icons' | 'table'>('icons');

  const setDeceasedIdCardFileAt = (index: 0 | 1, file: File | null) => {
    setDeceasedIdCardFiles((prev) => [index === 0 ? file : prev[0], index === 1 ? file : prev[1]]);
  };
  const setCommissioningIdCardFileAt = (index: 0 | 1, file: File | null) => {
    setCommissioningIdCardFiles((prev) => [index === 0 ? file : prev[0], index === 1 ? file : prev[1]]);
  };
  useEffect(() => {
    return syncTwoSlotPreviews(deceasedIdCardFiles, setDeceasedIdCardPreviews);
  }, [deceasedIdCardFiles]);
  useEffect(() => {
    return syncSinglePreview(deceasedDeathCertFile, setDeceasedDeathCertPreview);
  }, [deceasedDeathCertFile]);
  useEffect(() => {
    return syncSinglePreview(deceasedZusCardFile, setDeceasedZusPreview);
  }, [deceasedZusCardFile]);
  useEffect(() => {
    return syncSinglePreview(deceasedDeathCardFile, setDeceasedDeathCardPreview);
  }, [deceasedDeathCardFile]);
  useEffect(() => {
    return syncTwoSlotPreviews(commissioningIdCardFiles, setCommissioningIdCardPreviews);
  }, [commissioningIdCardFiles]);
  useEffect(() => {
    return syncSinglePreview(zusDeathCertFile, setZusDeathCertPreview);
  }, [zusDeathCertFile]);
  useEffect(() => {
    return syncSinglePreview(zusKinshipFile, setZusKinshipPreview);
  }, [zusKinshipFile]);
  useEffect(() => {
    return syncSinglePreview(zusEmploymentFile, setZusEmploymentPreview);
  }, [zusEmploymentFile]);

  useEffect(() => {
    Promise.all([
      getPartnerCompaniesAction(branchId),
      getBranchVehiclesAction(branchId),
      getBranchEmployeesAction(branchId),
    ]).then(([p, v, e]) => {
      setPartners(Array.isArray(p) ? p : []);
      setVehicles((Array.isArray(v) ? v : []) as VehicleOption[]);
      setEmployees(
        (Array.isArray(e) ? e : []).map((x: EmployeeOption & { id?: string }) => ({
          user_id: x.user_id ?? (x as unknown as { id: string }).id,
          first_name: x.first_name,
          last_name: x.last_name,
          photo_url: x.photo_url ?? null,
          phone: x.phone ?? null,
        }))
      );
    });
  }, [branchId]);

  useEffect(() => {
    if (!funeralId && branchId) {
      getNextFuneralNumberAction(branchId)
        .then((num) => setNextFuneralNumber(num))
        .catch(() => setNextFuneralNumber(null));
    } else {
      setNextFuneralNumber(null);
    }
  }, [funeralId, branchId]);

  useEffect(() => {
    if (!funeralId) return;
    setFuneralDataLoading(true);
    getFuneralByIdAction(funeralId)
      .then((f) => {
        if (!f) return;
        setDeceasedFirst(f.deceased_first_name ?? '');
        setDeceasedLast(f.deceased_last_name ?? '');
        setBodyPickupAddress(f.body_pickup_address ?? (f.partner_company ? [f.partner_company.street, f.partner_company.city].filter(Boolean).join(', ') : '') ?? '');
        setPartnerCompanyId(f.partner_company_id ?? null);
        setCommissioningFirst(f.commissioning_first_name ?? '');
        setCommissioningLast(f.commissioning_last_name ?? '');
        setCommissioningPhone(f.commissioning_phone ?? '');
        setDepartureAt(f.body_pickup_departure_at ? new Date(f.body_pickup_departure_at).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16));
        setVehicleIds(f.vehicles?.map((v) => v.id) ?? []);
        setEmployeeIds(f.employees?.map((e) => e.user_id) ?? []);
        setDeceasedStreet(f.deceased_street ?? '');
        setDeceasedPostal(f.deceased_postal_code ?? '');
        setDeceasedCity(f.deceased_city ?? '');
        setDeceasedDateOfDeath(f.deceased_date_of_death ?? '');
        setDeceasedDateOfBirth(f.deceased_date_of_birth ?? '');
        setDeceasedPlaceOfBirth(f.deceased_place_of_birth ?? '');
        setDeathCertNumber(f.death_certificate_number ?? '');
        setRegistryOffice(f.registry_office ?? '');
        setCommissioningStreet(f.commissioning_street ?? '');
        setCommissioningPostal(f.commissioning_postal_code ?? '');
        setCommissioningCity(f.commissioning_city ?? '');
        setCommissioningIdNumber(f.commissioning_id_number ?? '');
        setCommissioningIdSeries(f.commissioning_id_series ?? '');
        setCommissioningEmail(f.commissioning_email ?? '');
        const ev = f.events ?? [];
        const bodyEv = ev.find((e: { event_type: string }) => e.event_type === 'BODY_PICKUP');
        const cremEv = ev.find((e: { event_type: string }) => e.event_type === 'CREMATION');
        const fareEv = ev.find((e: { event_type: string }) => e.event_type === 'FAREWELL');
        const massEv = ev.find((e: { event_type: string }) => e.event_type === 'MASS');
        if (bodyEv?.scheduled_at) setDepartureAt(new Date(bodyEv.scheduled_at).toISOString().slice(0, 16));
        setCremationAt(cremEv?.scheduled_at ? new Date(cremEv.scheduled_at).toISOString().slice(0, 16) : '');
        setFarewellAt(fareEv?.scheduled_at ? new Date(fareEv.scheduled_at).toISOString().slice(0, 16) : '');
        setMassAt(massEv?.scheduled_at ? new Date(massEv.scheduled_at).toISOString().slice(0, 16) : '');
        const row = f as unknown as Record<string, unknown>;
        setFuneralType((row.funeral_type as 'NORMAL' | 'CREMATION') ?? 'NORMAL');
        setCremationPartnerId((row.cremation_partner_company_id as string) ?? null);
        setCremationFamilyPresent((row.cremation_family_present as boolean | null) ?? null);
        setCremationConfirmed((row.cremation_confirmed as boolean) ?? false);
        setCremationEmployeeIds(Array.isArray(row.cremation_employee_ids) ? (row.cremation_employee_ids as string[]) : []);
        setCremationVehicleIds(Array.isArray(row.cremation_vehicle_ids) ? (row.cremation_vehicle_ids as string[]) : []);
        setCemeteryPartnerId((row.cemetery_partner_company_id as string) ?? null);
        setCemeteryCustomText((row.cemetery_custom_text as string) ?? '');
        setCemeteryAddress((row.cemetery_address as string) ?? '');
        setCemeteryGraveType((row.cemetery_grave_type as 'ziemny' | 'murowany' | 'kolumbarium' | '') ?? '');
        setCemeteryGraveOpening((row.cemetery_grave_opening as 'cemetery' | 'own' | '') ?? '');
        setCemeteryGraveClosing((row.cemetery_grave_closing as 'cemetery' | 'own' | '') ?? '');
        setMassPartnerId((row.mass_partner_company_id as string) ?? null);
        setMassCustomText((row.mass_custom_text as string) ?? '');
        setFarewellPartnerId((row.farewell_partner_company_id as string) ?? null);
        setFarewellCustomText((row.farewell_custom_text as string) ?? '');
        setShowFarewell(!!(row.farewell_partner_company_id || row.farewell_custom_text || fareEv?.scheduled_at));
        const prods = (f as { products?: { branch_funeral_link_id: string; product_id: string; product_name?: string; product_number?: string; quantity: number; unit_price: number }[] }).products ?? [];
        const byLink: Record<string, FuneralSelectedProduct> = {};
        prods.forEach((p) => {
          byLink[p.branch_funeral_link_id] = {
            product_id: p.product_id,
            product_number: p.product_number ?? '',
            name: p.product_name ?? '',
            sale_price: p.unit_price,
            quantity: p.quantity,
          };
        });
        setSelectedProductsByLink(byLink);
        
        // ZUS state initialization
        setPensionNumber((row.pension_number as string) ?? '');
        setEmployerNipOrData((row.employer_nip_or_data as string) ?? '');
        setBankAccountNumber((row.bank_account_number as string) ?? '');
        setZusStatus((row.zus_status as string) ?? 'BRAK');
        setZusAllowanceAmount((row.zus_allowance_amount as number) ?? 4000);
        setDeceasedIdFrontUrl((row.deceased_id_front_url as string) ?? null);
        setDeceasedIdBackUrl((row.deceased_id_back_url as string) ?? null);
        setDeceasedDeathCertUrl((row.deceased_death_cert_url as string) ?? null);
        setDeceasedZusCardUrl((row.deceased_zus_card_url as string) ?? null);
        setDeceasedDeathCardUrl((row.deceased_death_card_url as string) ?? null);
        setCommissioningIdFrontUrl((row.commissioning_id_front_url as string) ?? null);
        setCommissioningIdBackUrl((row.commissioning_id_back_url as string) ?? null);
        setZusDeathCertUrl((row.zus_death_cert_url as string) ?? null);
        setZusKinshipUrl((row.zus_kinship_url as string) ?? null);
        setZusEmploymentUrl((row.zus_employment_url as string) ?? null);
        setMarriageCertUrl((row.marriage_certificate_url as string) ?? null);
        
        setFuneralDataLoading(false);
      })
      .catch(() => toast.error('Błąd ładowania pogrzebu'))
      .finally(() => setFuneralDataLoading(false));
  }, [funeralId]);

  useEffect(() => {
    if (!historyOpen || !funeralId) return;
    setHistoryLoading(true);
    getFuneralEditHistoryAction(funeralId)
      .then((data) => setHistory(data.map((h) => ({ edited_at: h.edited_at, change_summary: h.change_summary, user: h.user }))))
      .catch(() => setHistory([]))
      .finally(() => setHistoryLoading(false));
  }, [funeralId, historyOpen]);

  const partnersByTag = useCallback(() => {
    const byTag = new Map<string, PartnerCompany[]>();
    partners.forEach((pc) => {
      const tagList = (pc.tags ?? []) as { tag: PartnerTag }[];
      if (tagList.length) tagList.forEach(({ tag }) => {
        const arr = byTag.get(tag.name) ?? [];
        arr.push(pc);
        byTag.set(tag.name, arr);
      });
      else {
        const arr = byTag.get('Bez tagu') ?? [];
        arr.push(pc);
        byTag.set('Bez tagu', arr);
      }
    });
    return byTag;
  }, [partners]);

  const filteredPartners = partnerSearch.length >= 3
    ? partners.filter((p) => p.name.toLowerCase().includes(partnerSearch.toLowerCase()))
    : [];
  const filteredPartnersByNipOrName = (query: string) =>
    query.length >= 2
      ? partners.filter(
          (p) =>
            p.name.toLowerCase().includes(query.toLowerCase()) ||
            (p.nip && p.nip.replace(/\s/g, '').includes(query.replace(/\s/g, '')))
        )
      : [];
  const filteredPartnersMin3 = (query: string) =>
    query.length >= 3 ? partners.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())) : [];

  const selectPartner = (pc: PartnerCompany) => {
    const addr = [pc.street, pc.city].filter(Boolean).join(', ');
    setBodyPickupAddress(addr || pc.name);
    setPartnerCompanyId(pc.id);
    setShowPartnerList(false);
    setPartnerSearch('');
  };

  const toggleVehicle = (id: string) => {
    setVehicleIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const toggleEmployee = (id: string) => {
    setEmployeeIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const buildPayload = (): CreateFuneralInput => ({
    branch_id: branchId,
    company_id: companyId,
    deceased_first_name: deceasedFirst.trim(),
    deceased_last_name: deceasedLast.trim() || null,
    body_pickup_address: bodyPickupAddress.trim() || null,
    partner_company_id: partnerCompanyId,
    commissioning_first_name: commissioningFirst.trim() || null,
    commissioning_last_name: commissioningLast.trim() || null,
    commissioning_phone: commissioningPhone.trim() || null,
    body_pickup_departure_at: departureAt ? new Date(departureAt).toISOString() : new Date().toISOString(),
    vehicle_ids: vehicleIds,
    employee_ids: employeeIds,
    deceased: tab === 'data' ? {
      deceased_street: deceasedStreet.trim() || null,
      deceased_postal_code: deceasedPostal.trim() || null,
      deceased_city: deceasedCity.trim() || null,
      deceased_date_of_death: deceasedDateOfDeath || null,
      deceased_date_of_birth: deceasedDateOfBirth || null,
      deceased_place_of_birth: deceasedPlaceOfBirth.trim() || null,
      death_certificate_number: deathCertNumber.trim() || null,
      registry_office: registryOffice.trim() || null,
    } : undefined,
    commissioning: tab === 'data' ? {
      commissioning_street: commissioningStreet.trim() || null,
      commissioning_postal_code: commissioningPostal.trim() || null,
      commissioning_city: commissioningCity.trim() || null,
      commissioning_id_number: commissioningIdNumber.trim() || null,
      commissioning_id_series: commissioningIdSeries.trim() || null,
      commissioning_email: commissioningEmail.trim() || null,
    } : undefined,
    funeral_type: funeralType,
    cremation_partner_company_id: cremationPartnerId || null,
    cremation_at: cremationAt ? new Date(cremationAt).toISOString() : null,
    cremation_family_present: cremationFamilyPresent,
    cremation_confirmed: cremationConfirmed,
    cremation_employee_ids: cremationEmployeeIds,
    cremation_vehicle_ids: cremationVehicleIds,
    cemetery_partner_company_id: cemeteryPartnerId || null,
    cemetery_custom_text: cemeteryCustomText.trim() || null,
    cemetery_address: cemeteryAddress.trim() || null,
    cemetery_grave_type: cemeteryGraveType || null,
    cemetery_grave_opening: cemeteryGraveOpening || null,
    cemetery_grave_closing: cemeteryGraveClosing || null,
    mass_partner_company_id: massPartnerId || null,
    mass_custom_text: massCustomText.trim() || null,
    mass_at: massAt ? new Date(massAt).toISOString() : null,
    farewell_partner_company_id: farewellPartnerId || null,
    farewell_custom_text: farewellCustomText.trim() || null,
    farewell_at: farewellAt ? new Date(farewellAt).toISOString() : null,
    funeral_products: Object.entries(selectedProductsByLink).map(([branch_funeral_link_id, sel]) => ({
      branch_funeral_link_id,
      product_id: sel.product_id,
      quantity: sel.quantity,
      unit_price: typeof sel.sale_price === 'number' ? sel.sale_price : 0,
    })),
    pension_number: pensionNumber.trim() || null,
    employer_nip_or_data: employerNipOrData.trim() || null,
    bank_account_number: bankAccountNumber.trim() || null,
    zus_status: zusStatus,
    zus_allowance_amount: typeof zusAllowanceAmount === 'number' ? zusAllowanceAmount : 4000,
    death_certificate_url: zusDeathCertUrl,
    kinship_certificate_url: zusKinshipUrl,
    employment_certificate_url: zusEmploymentUrl,
  });

  const buildUpdatePayload = (): UpdateFuneralInput => ({
    deceased_first_name: deceasedFirst.trim(),
    deceased_last_name: deceasedLast.trim() || null,
    body_pickup_address: bodyPickupAddress.trim() || null,
    partner_company_id: partnerCompanyId,
    commissioning_first_name: commissioningFirst.trim() || null,
    commissioning_last_name: commissioningLast.trim() || null,
    commissioning_phone: commissioningPhone.trim() || null,
    body_pickup_departure_at: departureAt ? new Date(departureAt).toISOString() : new Date().toISOString(),
    vehicle_ids: vehicleIds,
    employee_ids: employeeIds,
    deceased_street: deceasedStreet.trim() || null,
    deceased_postal_code: deceasedPostal.trim() || null,
    deceased_city: deceasedCity.trim() || null,
    deceased_date_of_death: deceasedDateOfDeath || null,
    deceased_date_of_birth: deceasedDateOfBirth || null,
    deceased_place_of_birth: deceasedPlaceOfBirth.trim() || null,
    death_certificate_number: deathCertNumber.trim() || null,
    registry_office: registryOffice.trim() || null,
    commissioning_street: commissioningStreet.trim() || null,
    commissioning_postal_code: commissioningPostal.trim() || null,
    commissioning_city: commissioningCity.trim() || null,
    commissioning_id_number: commissioningIdNumber.trim() || null,
    commissioning_id_series: commissioningIdSeries.trim() || null,
    commissioning_email: commissioningEmail.trim() || null,
    funeral_type: funeralType,
    cremation_partner_company_id: cremationPartnerId || null,
    cremation_at: cremationAt ? new Date(cremationAt).toISOString() : null,
    cremation_family_present: cremationFamilyPresent,
    cremation_confirmed: cremationConfirmed,
    cremation_employee_ids: cremationEmployeeIds,
    cremation_vehicle_ids: cremationVehicleIds,
    cemetery_partner_company_id: cemeteryPartnerId || null,
    cemetery_custom_text: cemeteryCustomText.trim() || null,
    cemetery_address: cemeteryAddress.trim() || null,
    cemetery_grave_type: cemeteryGraveType || null,
    cemetery_grave_opening: cemeteryGraveOpening || null,
    cemetery_grave_closing: cemeteryGraveClosing || null,
    mass_partner_company_id: massPartnerId || null,
    mass_custom_text: massCustomText.trim() || null,
    mass_at: massAt ? new Date(massAt).toISOString() : null,
    farewell_partner_company_id: farewellPartnerId || null,
    farewell_custom_text: farewellCustomText.trim() || null,
    farewell_at: farewellAt ? new Date(farewellAt).toISOString() : null,
    funeral_products: Object.entries(selectedProductsByLink).map(([branch_funeral_link_id, sel]) => ({
      branch_funeral_link_id,
      product_id: sel.product_id,
      quantity: sel.quantity,
      unit_price: typeof sel.sale_price === 'number' ? sel.sale_price : 0,
    })),
    pension_number: pensionNumber.trim() || null,
    employer_nip_or_data: employerNipOrData.trim() || null,
    bank_account_number: bankAccountNumber.trim() || null,
    zus_status: zusStatus,
    zus_allowance_amount: typeof zusAllowanceAmount === 'number' ? zusAllowanceAmount : 4000,
    deceased_id_front_url: deceasedIdFrontUrl,
    deceased_id_back_url: deceasedIdBackUrl,
    deceased_death_cert_url: deceasedDeathCertUrl,
    deceased_zus_card_url: deceasedZusCardUrl,
    deceased_death_card_url: deceasedDeathCardUrl,
    commissioning_id_front_url: commissioningIdFrontUrl,
    commissioning_id_back_url: commissioningIdBackUrl,
    marriage_certificate_url: marriageCertUrl,
    zus_death_cert_url: zusDeathCertUrl,
    zus_kinship_url: zusKinshipUrl,
    zus_employment_url: zusEmploymentUrl,
  });

  const uploadFile = async (file: File | null): Promise<string | null> => {
    if (!file) return null;
    const formData = new FormData();
    formData.append('file', file);
    return await uploadFuneralDocumentAction(formData);
  };

  const saveFuneral = async () => {
    if (!deceasedFirst.trim()) {
      toast.error('Imię zmarłego jest wymagane');
      return;
    }
    setSubmitting(true);
    try {
      // 1. Upload files if present
      const [
        up_deceasedIdFront,
        up_deceasedIdBack,
        up_deceasedDeathCert,
        up_deceasedZusCard,
        up_deceasedDeathCard,
        up_commIdFront,
        up_commIdBack,
        up_zusDeathCert,
        up_zusKinship,
        up_zusEmployment
      ] = await Promise.all([
        uploadFile(deceasedIdCardFiles[0]),
        uploadFile(deceasedIdCardFiles[1]),
        uploadFile(deceasedDeathCertFile),
        uploadFile(deceasedZusCardFile),
        uploadFile(deceasedDeathCardFile),
        uploadFile(commissioningIdCardFiles[0]),
        uploadFile(commissioningIdCardFiles[1]),
        uploadFile(zusDeathCertFile),
        uploadFile(zusKinshipFile),
        uploadFile(zusEmploymentFile),
      ]);

      // 2. Prepare final URLs (prefer newly uploaded over existing)
      const finalDeceasedIdFront = up_deceasedIdFront || deceasedIdFrontUrl;
      const finalDeceasedIdBack = up_deceasedIdBack || deceasedIdBackUrl;
      const finalDeceasedDeathCert = up_deceasedDeathCert || deceasedDeathCertUrl;
      const finalDeceasedZusCard = up_deceasedZusCard || deceasedZusCardUrl;
      const finalDeceasedDeathCard = up_deceasedDeathCard || deceasedDeathCardUrl;
      const finalCommIdFront = up_commIdFront || commissioningIdFrontUrl;
      const finalCommIdBack = up_commIdBack || commissioningIdBackUrl;
      const finalZusDeathCert = up_zusDeathCert || zusDeathCertUrl;
      const finalZusKinship = up_zusKinship || zusKinshipUrl;
      const finalZusEmployment = up_zusEmployment || zusEmploymentUrl;

      const payload = {
        ...(funeralId ? buildUpdatePayload() : buildPayload()),
        deceased_id_front_url: finalDeceasedIdFront,
        deceased_id_back_url: finalDeceasedIdBack,
        deceased_death_cert_url: finalDeceasedDeathCert,
        deceased_zus_card_url: finalDeceasedZusCard,
        deceased_death_card_url: finalDeceasedDeathCard,
        commissioning_id_front_url: finalCommIdFront,
        commissioning_id_back_url: finalCommIdBack,
        zus_death_cert_url: finalZusDeathCert,
        zus_kinship_url: finalZusKinship,
        zus_employment_url: finalZusEmployment,
      };

      if (funeralId) {
        await updateFuneralAction(funeralId, payload as UpdateFuneralInput);
        toast.success('Pogrzeb zaktualizowany');
      } else {
        await createFuneralAction(payload as CreateFuneralInput);
        toast.success('Pogrzeb zapisany');
      }
      onSaved();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Błąd zapisu');
    } finally {
      setSubmitting(false);
    }
  };

  const goToData = () => setTab('data');

  useEffect(() => {
    if (tab !== 'products') return;
    setProductsTabLoading(true);
    Promise.all([
      getBranchFuneralLinksAction(branchId),
      getInventoryAction('BRANCH', branchId),
    ])
      .then(([links, inv]) => {
        setFuneralLinks(Array.isArray(links) ? links : []);
        setBranchInventory(Array.isArray(inv) ? (inv as typeof branchInventory) : []);
      })
      .catch(() => {
        toast.error('Błąd ładowania powiązań lub magazynu');
      })
      .finally(() => setProductsTabLoading(false));
  }, [tab, branchId]);

  const inventoryForLink = useCallback(
    (link: BranchFuneralLink) =>
      branchInventory.filter(
        (row) =>
          row.product &&
          (row.product.category_id === link.category_id || row.product.subcategory_id === link.category_id) &&
          row.quantity > 0
      ),
    [branchInventory]
  );

  const assignProductToLink = async (linkId: string, productId: string, productNumber: string, name: string, salePrice: number, quantity: number) => {
    const row = branchInventory.find((r) => r.product_id === productId);
    if (!row || row.quantity < quantity) {
      toast.error('Niewystarczająca ilość na magazynie');
      return;
    }
    try {
      await updateInventoryQuantityAction(productId, 'BRANCH', branchId, row.quantity - quantity);
      setSelectedProductsByLink((prev) => ({
        ...prev,
        [linkId]: { product_id: productId, product_number: productNumber, name, sale_price: salePrice, quantity },
      }));
      setPendingDeductions((prev) => [...prev, { product_id: productId, quantity }]);
      setPickerOpenForLinkId(null);
      setBranchInventory((prev) =>
        prev.map((r) => (r.product_id === productId ? { ...r, quantity: r.quantity - quantity } : r))
      );
      toast.success('Produkt przypisany i ściągnięty z magazynu');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Błąd aktualizacji magazynu');
    }
  };

  const removeProductFromLink = async (linkId: string) => {
    const sel = selectedProductsByLink[linkId];
    if (!sel) return;
    try {
      await restoreInventoryQuantitiesAction(branchId, [{ product_id: sel.product_id, quantity: sel.quantity }]);
      setPendingDeductions((prev) => {
        const i = prev.findIndex((p) => p.product_id === sel.product_id && p.quantity === sel.quantity);
        if (i === -1) return prev;
        return prev.slice(0, i).concat(prev.slice(i + 1));
      });
      setSelectedProductsByLink((prev) => {
        const next = { ...prev };
        delete next[linkId];
        return next;
      });
      setBranchInventory((prev) =>
        prev.map((r) => (r.product_id === sel.product_id ? { ...r, quantity: r.quantity + sel.quantity } : r))
      );
      toast.success('Produkt odłączony i zwrócony na magazyn');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Błąd przywracania magazynu');
    }
  };

  const handleClose = useCallback(async () => {
    if (pendingDeductions.length > 0) {
      try {
        await restoreInventoryQuantitiesAction(branchId, pendingDeductions);
        toast.success('Produkty przywrócone na magazyn');
      } catch (e: unknown) {
        toast.error(e instanceof Error ? e.message : 'Błąd przywracania magazynu');
      }
    }
    onClose();
  }, [branchId, pendingDeductions, onClose]);

  const formContent = (
    <>
      {funeralDataLoading && (
        <div className="absolute inset-0 bg-card/80 backdrop-blur-sm flex items-center justify-center z-20 rounded-2xl">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {/* Nagłówek: tytuł (imię i nazwisko lub „Nowy pogrzeb”) + numer pogrzebu */}
      <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-border shrink-0">
        <h2 className="text-lg font-semibold text-foreground flex items-baseline gap-2 flex-wrap">
          <span>
            {[deceasedFirst.trim(), deceasedLast.trim()].filter(Boolean).length
              ? [deceasedFirst.trim(), deceasedLast.trim()].filter(Boolean).join(' ')
              : 'Nowy pogrzeb'}
          </span>
          <span className="text-sm font-normal text-muted-foreground">
            {funeralNumber ?? nextFuneralNumber ? `Nr ${funeralNumber ?? nextFuneralNumber}` : ''}
          </span>
        </h2>
        <button type="button" onClick={handleClose} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
          {renderInline ? <span className="text-sm font-medium">Anuluj</span> : <X className="w-4 h-4 text-muted-foreground" />}
        </button>
      </div>

        {/* Zakładki */}
        <div className="flex gap-2 mx-6 mt-4 bg-muted/30 p-1.5 rounded-2xl border border-border overflow-x-auto shadow-none">
          <button
            type="button"
            onClick={() => setTab('pickup')}
            className={`flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${tab === 'pickup' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
          >
            Odbiór ciała
          </button>
          <button
            type="button"
            onClick={() => setTab('data')}
            className={`flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${tab === 'data' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
          >
            Dane
          </button>
          <button
            type="button"
            onClick={() => setTab('planning')}
            className={`flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${tab === 'planning' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
          >
            Planowanie
          </button>
          <button
            type="button"
            onClick={() => setTab('zus')}
            className={`flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${tab === 'zus' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
          >
            ZUS
          </button>
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${tab === 'products' ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
          >
            Produkty i usługi
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 min-h-0 flex flex-col gap-5">
          {tab === 'pickup' && (
            <>
              {/* Rząd 1: Lewa — Zmarły. Prawa — Osoba zlecająca (podświetlona ~80%) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Lewa: Zmarły i adres — mniejsze pola */}
                <div className={sectionCard}>
                  <p className={`${sectionTitle} flex items-center gap-2`}>
                    <User className="w-3.5 h-3.5 text-primary" /> Zmarły i adres odbioru
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelSm}>Imię zmarłego *</label>
                      <input value={deceasedFirst} onChange={(e) => setDeceasedFirst(e.target.value)} className={inpSm} placeholder="Imię" />
                    </div>
                    <div>
                      <label className={labelSm}>Nazwisko</label>
                      <input value={deceasedLast} onChange={(e) => setDeceasedLast(e.target.value)} className={inpSm} placeholder="Nazwisko" />
                    </div>
                  </div>
                  <div>
                    <label className={labelSm}>Adres odbioru ciała</label>
                    <div className="relative">
                      <input
                        value={partnerSearch.length >= 3 ? partnerSearch : bodyPickupAddress}
                        onChange={(e) => {
                          const v = e.target.value;
                          setPartnerSearch(v);
                          if (v.length < 3) {
                            setBodyPickupAddress(v);
                            setPartnerCompanyId(null);
                            setShowPartnerList(false);
                          } else setShowPartnerList(true);
                        }}
                        onFocus={() => partnerSearch.length >= 3 && setShowPartnerList(true)}
                        className={inpSm + ' pr-8'}
                        placeholder="Wpisz lub wyszukaj firmę (min. 3 znaki)"
                      />
                      <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                    </div>
                    {showPartnerList && (
                      <div className="mt-1 rounded-lg border border-border bg-input/50 max-h-32 overflow-auto">
                        {filteredPartners.length ? (
                          filteredPartners.map((pc) => (
                            <button key={pc.id} type="button" onClick={() => selectPartner(pc)} className="w-full text-left px-2 py-1.5 hover:bg-muted text-xs text-foreground">
                              {pc.name} {pc.street || pc.city ? ` · ${[pc.street, pc.city].filter(Boolean).join(', ')}` : ''}
                            </button>
                          ))
                        ) : (
                          <p className="px-2 py-1.5 text-xs text-muted-foreground">Brak wyników</p>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => { setShowPartnerList(!showPartnerList); setPartnerSearch(''); }}
                      className="mt-1.5 flex items-center gap-1.5 text-[10px] text-primary hover:underline"
                    >
                      <Building2 className="w-3 h-3" />
                      Pokaż firmy współpracujące (tagi)
                    </button>
                    {showPartnerList && partnerSearch.length < 3 && partnersByTag().size > 0 && (
                      <div className="mt-1 rounded-lg border border-border bg-input/50 p-2 space-y-1 max-h-36 overflow-auto">
                        {Array.from(partnersByTag().entries()).map(([tagName, list]) => (
                          <div key={tagName}>
                            <p className={labelSm}>{tagName}</p>
                            {list.map((pc) => (
                              <button key={pc.id} type="button" onClick={() => selectPartner(pc)} className="block w-full text-left px-2 py-1 rounded hover:bg-muted text-xs text-foreground">
                                {pc.name}
                              </button>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Prawa: Osoba zlecająca — cała sekcja podświetlona (tło ~80% / delikatne) */}
                <div className={`${sectionCard} bg-primary/5 border-primary/20`}>
                  <p className={`${sectionTitle} flex items-center gap-2`}>
                    <User className="w-3.5 h-3.5 text-primary" /> Osoba zlecająca
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelSm}>Imię</label>
                      <input value={commissioningFirst} onChange={(e) => setCommissioningFirst(e.target.value)} className={inpSm} placeholder="Imię" />
                    </div>
                    <div>
                      <label className={labelSm}>Nazwisko</label>
                      <input value={commissioningLast} onChange={(e) => setCommissioningLast(e.target.value)} className={inpSm} placeholder="Nazwisko" />
                    </div>
                    <div className="col-span-2">
                      <label className={labelSm}>Nr telefonu</label>
                      <input value={commissioningPhone} onChange={(e) => setCommissioningPhone(e.target.value)} className={inpSm} placeholder="+48 000 000 000" type="tel" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Rząd 2: Data i godzina wyjazdu + Pojazdy + Pracownicy w jednej karcie */}
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <Calendar className="w-3.5 h-3.5 text-primary" /> Wyjazd · Pojazdy · Pracownicy
                </p>
                <div className="grid grid-cols-1 md:grid-cols-[minmax(0,200px)_1fr_1fr] gap-4 items-start">
                  <div>
                    <label className={labelSm}>Data i godzina wyjazdu</label>
                    <input type="datetime-local" value={departureAt} onChange={(e) => setDepartureAt(e.target.value)} className={inpSm} />
                  </div>
                  <div>
                    <label className={labelSm}>Pojazdy</label>
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                      {vehicles.map((v) => {
                        const selected = vehicleIds.includes(v.id);
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => toggleVehicle(v.id)}
                            title={[v.registration_number, v.color].filter(Boolean).join(' · ') || v.name}
                            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-lg border-2 transition-all ${
                              selected ? 'opacity-100 border-primary ring-2 ring-primary/30 bg-primary/5' : 'opacity-60 border-border hover:opacity-80 hover:border-primary/40'
                            }`}
                          >
                            {v.photo_url ? (
                              <div className="w-8 h-8 rounded overflow-hidden bg-muted shrink-0">
                                <img src={v.photo_url} alt="" className="w-full h-full object-cover" />
                              </div>
                            ) : (
                              <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0">
                                <Car className="w-4 h-4 text-muted-foreground" />
                              </div>
                            )}
                            <span className="text-[9px] font-medium text-foreground truncate w-full text-center">{v.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    {vehicles.length === 0 && <p className="text-[10px] text-muted-foreground mt-1">Brak pojazdów</p>}
                  </div>
                  <div>
                    <label className={labelSm}>Pracownicy</label>
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                      {employees.map((e) => {
                        const selected = employeeIds.includes(e.user_id);
                        const initials = [e.first_name, e.last_name].map((n) => n?.[0] ?? '').join('').toUpperCase() || '?';
                        return (
                          <button
                            key={e.user_id}
                            type="button"
                            onClick={() => toggleEmployee(e.user_id)}
                            title={e.phone ? `Tel: ${e.phone}` : `${e.first_name} ${e.last_name}`}
                            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-lg border-2 transition-all ${
                              selected ? 'opacity-100 border-primary ring-2 ring-primary/30 bg-primary/5' : 'opacity-60 border-border hover:opacity-80 hover:border-primary/40'
                            }`}
                          >
                            {e.photo_url ? (
                              <div className="w-8 h-8 rounded-full overflow-hidden bg-muted shrink-0">
                                <img src={e.photo_url} alt="" className="w-full h-full object-cover" />
                              </div>
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 text-primary font-semibold text-[10px]">
                                {initials}
                              </div>
                            )}
                            <span className="text-[9px] font-medium text-foreground truncate w-full text-center">{e.first_name} {e.last_name}</span>
                          </button>
                        );
                      })}
                    </div>
                    {employees.length === 0 && <p className="text-[10px] text-muted-foreground mt-1">Brak pracowników</p>}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'data' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Karta: Osoba zmarła */}
              <div className={sectionCard}>
                <p className={sectionTitle}>Osoba zmarła</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Imię</label>
                    <input value={deceasedFirst} onChange={(e) => setDeceasedFirst(e.target.value)} className={inp} placeholder="Imię" />
                  </div>
                  <div>
                    <label className={labelClass}>Nazwisko</label>
                    <input value={deceasedLast} onChange={(e) => setDeceasedLast(e.target.value)} className={inp} placeholder="Nazwisko" />
                  </div>
                  <div className="sm:col-span-2"><label className={labelClass}>Ulica</label><input value={deceasedStreet} onChange={(e) => setDeceasedStreet(e.target.value)} className={inp} placeholder="ul. Przykładowa 1" /></div>
                  <div><label className={labelClass}>Kod pocztowy</label><input value={deceasedPostal} onChange={(e) => setDeceasedPostal(e.target.value)} className={inp} placeholder="00-000" /></div>
                  <div><label className={labelClass}>Miasto</label><input value={deceasedCity} onChange={(e) => setDeceasedCity(e.target.value)} className={inp} placeholder="Warszawa" /></div>
                  <div><label className={labelClass}>Data zgonu</label><input type="date" value={deceasedDateOfDeath} onChange={(e) => setDeceasedDateOfDeath(e.target.value)} className={inp} /></div>
                  <div><label className={labelClass}>Adres odbioru ciała</label><input value={bodyPickupAddress} onChange={(e) => setBodyPickupAddress(e.target.value)} className={inp} /></div>
                  <div><label className={labelClass}>Data urodzenia</label><input type="date" value={deceasedDateOfBirth} onChange={(e) => setDeceasedDateOfBirth(e.target.value)} className={inp} /></div>
                  <div><label className={labelClass}>Miejsce urodzenia</label><input value={deceasedPlaceOfBirth} onChange={(e) => setDeceasedPlaceOfBirth(e.target.value)} className={inp} /></div>
                  <div><label className={labelClass}>Nr aktu zgonu</label><input value={deathCertNumber} onChange={(e) => setDeathCertNumber(e.target.value)} className={inp} /></div>
                  <div><label className={labelClass}>Urząd stanu cywilnego</label><input value={registryOffice} onChange={(e) => setRegistryOffice(e.target.value)} className={inp} /></div>
                </div>
                {/* Sekcja: Zdjęcia / dokumenty — osoba zmarła */}
                <div className="mt-4 pt-4 border-t border-border">
                  <p className={`${sectionTitle} flex items-center gap-2 mb-3`}>
                    <ImagePlus className="w-3.5 h-3.5 text-primary" /> Zdjęcia dokumentów
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Dowód osobisty (2 pliki)</label>
                      <div className="flex flex-wrap items-center gap-2">
                        {([0, 1] as const).map((i) => (
                          <div key={i} className="flex items-center gap-1">
                            {deceasedIdCardPreviews[i] ? (
                              <button
                                type="button"
                                onClick={() => setFullscreenPreview({ url: deceasedIdCardPreviews[i]!.url, isPdf: !deceasedIdCardPreviews[i]!.isImage })}
                                className="w-14 h-14 rounded-lg border-2 border-border overflow-hidden bg-muted shrink-0 hover:ring-2 hover:ring-primary/50 focus:outline-none"
                              >
                                {deceasedIdCardPreviews[i]!.isImage ? <img src={deceasedIdCardPreviews[i]!.url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><FileText className="w-6 h-6 text-muted-foreground" /></div>}
                              </button>
                            ) : (
                              <label className="w-14 h-14 rounded-lg border-2 border-dashed border-border bg-muted/50 flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-muted transition-colors shrink-0">
                                <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setDeceasedIdCardFileAt(i, e.target.files?.[0] ?? null)} />
                                <ImagePlus className="w-6 h-6 text-muted-foreground" />
                              </label>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Akt zgonu</label>
                      <div className="flex flex-wrap items-center gap-2">
                        {deceasedDeathCertPreview ? (
                          <button type="button" onClick={() => setFullscreenPreview({ url: deceasedDeathCertPreview.url, isPdf: !deceasedDeathCertPreview.isImage })} className="w-14 h-14 rounded-lg border-2 border-border overflow-hidden bg-muted shrink-0 hover:ring-2 hover:ring-primary/50 focus:outline-none">
                            {deceasedDeathCertPreview.isImage ? <img src={deceasedDeathCertPreview.url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><FileText className="w-6 h-6 text-muted-foreground" /></div>}
                          </button>
                        ) : null}
                        <label className="w-14 h-14 rounded-lg border-2 border-dashed border-border bg-muted/50 flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-muted transition-colors shrink-0">
                          <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setDeceasedDeathCertFile(e.target.files?.[0] ?? null)} />
                          <ImagePlus className="w-6 h-6 text-muted-foreground" />
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Legitymacja zusowska</label>
                      <div className="flex flex-wrap items-center gap-2">
                        {deceasedZusPreview ? (
                          <button type="button" onClick={() => setFullscreenPreview({ url: deceasedZusPreview.url, isPdf: !deceasedZusPreview.isImage })} className="w-14 h-14 rounded-lg border-2 border-border overflow-hidden bg-muted shrink-0 hover:ring-2 hover:ring-primary/50 focus:outline-none">
                            {deceasedZusPreview.isImage ? <img src={deceasedZusPreview.url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><FileText className="w-6 h-6 text-muted-foreground" /></div>}
                          </button>
                        ) : null}
                        <label className="w-14 h-14 rounded-lg border-2 border-dashed border-border bg-muted/50 flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-muted transition-colors shrink-0">
                          <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setDeceasedZusCardFile(e.target.files?.[0] ?? null)} />
                          <ImagePlus className="w-6 h-6 text-muted-foreground" />
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Karta zgonu</label>
                      <div className="flex flex-wrap items-center gap-2">
                        {deceasedDeathCardPreview ? (
                          <button type="button" onClick={() => setFullscreenPreview({ url: deceasedDeathCardPreview.url, isPdf: !deceasedDeathCardPreview.isImage })} className="w-14 h-14 rounded-lg border-2 border-border overflow-hidden bg-muted shrink-0 hover:ring-2 hover:ring-primary/50 focus:outline-none">
                            {deceasedDeathCardPreview.isImage ? <img src={deceasedDeathCardPreview.url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><FileText className="w-6 h-6 text-muted-foreground" /></div>}
                          </button>
                        ) : null}
                        <label className="w-14 h-14 rounded-lg border-2 border-dashed border-border bg-muted/50 flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-muted transition-colors shrink-0">
                          <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setDeceasedDeathCardFile(e.target.files?.[0] ?? null)} />
                          <ImagePlus className="w-6 h-6 text-muted-foreground" />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {/* Karta: Osoba zlecająca */}
              <div className={sectionCard}>
                <p className={sectionTitle}>Osoba zlecająca</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div><label className={labelClass}>Imię</label><input value={commissioningFirst} onChange={(e) => setCommissioningFirst(e.target.value)} className={inp} placeholder="Imię" /></div>
                  <div><label className={labelClass}>Nazwisko</label><input value={commissioningLast} onChange={(e) => setCommissioningLast(e.target.value)} className={inp} placeholder="Nazwisko" /></div>
                  <div className="sm:col-span-2"><label className={labelClass}>Ulica</label><input value={commissioningStreet} onChange={(e) => setCommissioningStreet(e.target.value)} className={inp} placeholder="ul. Przykładowa 1" /></div>
                  <div><label className={labelClass}>Kod pocztowy</label><input value={commissioningPostal} onChange={(e) => setCommissioningPostal(e.target.value)} className={inp} placeholder="00-000" /></div>
                  <div><label className={labelClass}>Miasto</label><input value={commissioningCity} onChange={(e) => setCommissioningCity(e.target.value)} className={inp} placeholder="Warszawa" /></div>
                  <div><label className={labelClass}>Nr dowodu</label><input value={commissioningIdNumber} onChange={(e) => setCommissioningIdNumber(e.target.value)} className={inp} /></div>
                  <div><label className={labelClass}>Seria dowodu</label><input value={commissioningIdSeries} onChange={(e) => setCommissioningIdSeries(e.target.value)} className={inp} /></div>
                  <div><label className={labelClass}>Nr tel</label><input value={commissioningPhone} onChange={(e) => setCommissioningPhone(e.target.value)} className={inp} type="tel" placeholder="+48 000 000 000" /></div>
                  <div className="sm:col-span-2"><label className={labelClass}>E-mail</label><input value={commissioningEmail} onChange={(e) => setCommissioningEmail(e.target.value)} className={inp} type="email" placeholder="biuro@example.pl" /></div>
                </div>
                {/* Sekcja: Zdjęcia dokumentów — osoba zlecająca */}
                <div className="mt-4 pt-4 border-t border-border">
                  <p className={`${sectionTitle} flex items-center gap-2 mb-3`}>
                    <ImagePlus className="w-3.5 h-3.5 text-primary" /> Zdjęcia dokumentów
                  </p>
                  <div>
                    <label className={labelClass}>Dowód osobisty (2 pliki)</label>
                    <div className="flex flex-wrap items-center gap-2">
                      {([0, 1] as const).map((i) => (
                        <div key={i} className="flex items-center gap-1">
                          {commissioningIdCardPreviews[i] ? (
                            <button
                              type="button"
                              onClick={() => setFullscreenPreview({ url: commissioningIdCardPreviews[i]!.url, isPdf: !commissioningIdCardPreviews[i]!.isImage })}
                              className="w-14 h-14 rounded-lg border-2 border-border overflow-hidden bg-muted shrink-0 hover:ring-2 hover:ring-primary/50 focus:outline-none"
                            >
                              {commissioningIdCardPreviews[i]!.isImage ? <img src={commissioningIdCardPreviews[i]!.url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><FileText className="w-6 h-6 text-muted-foreground" /></div>}
                            </button>
                          ) : (
                            <label className="w-14 h-14 rounded-lg border-2 border-dashed border-border bg-muted/50 flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-muted transition-colors shrink-0">
                              <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setCommissioningIdCardFileAt(i, e.target.files?.[0] ?? null)} />
                              <ImagePlus className="w-6 h-6 text-muted-foreground" />
                            </label>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'planning' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Lewa kolumna: Rodzaj, Kremacja, Cmentarz */}
              <div className="flex flex-col gap-5">
                {/* Rodzaj pogrzebu — segmentowany wybór w jednym pasku */}
                <div className={sectionCard}>
                  <p className={`${sectionTitle} mb-2`}>Rodzaj pogrzebu</p>
                  <div className="inline-flex rounded-xl border border-border bg-muted/30 p-0.5">
                    <button
                      type="button"
                      onClick={() => setFuneralType('NORMAL')}
                      className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${funeralType === 'NORMAL' ? 'bg-card text-primary shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      <Flower2 className="w-4 h-4 shrink-0" />
                      Normalny
                    </button>
                    <button
                      type="button"
                      onClick={() => setFuneralType('CREMATION')}
                      className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${funeralType === 'CREMATION' ? 'bg-card text-primary shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      <Flame className="w-4 h-4 shrink-0" />
                      Kremacja
                    </button>
                  </div>
                </div>

                {/* Sekcja: Kremacja */}
                {funeralType === 'CREMATION' && (
                  <div className={`rounded-2xl border p-4 flex flex-col gap-4 ${!cremationConfirmed ? 'bg-red-50/20 dark:bg-red-950/10 border-red-200/60 dark:border-red-900/40' : 'bg-card border-border'}`}>
                    <p className={`${sectionTitle} flex items-center gap-2`}>
                      <Flame className="w-3.5 h-3.5 text-primary" /> Kremacja
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Firma (NIP lub nazwa)</label>
                        <div className="relative">
                          <input
                            value={cremationPartnerId ? partners.find((p) => p.id === cremationPartnerId)?.name ?? cremationPartnerSearch : cremationPartnerSearch}
                            onChange={(e) => {
                              const v = e.target.value;
                              setCremationPartnerSearch(v);
                              if (!v) setCremationPartnerId(null);
                              setShowCremationPartnerList(v.length >= 2);
                            }}
                            onFocus={() => cremationPartnerSearch.length >= 2 && setShowCremationPartnerList(true)}
                            className={inpSm + ' pr-8'}
                            placeholder="Min. 2 znaki"
                          />
                          <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                        </div>
                        {showCremationPartnerList && (
                          <div className="mt-1 rounded-lg border border-border bg-input/50 max-h-32 overflow-auto">
                            {filteredPartnersByNipOrName(cremationPartnerSearch).length ? (
                              filteredPartnersByNipOrName(cremationPartnerSearch).map((pc) => (
                                <button key={pc.id} type="button" onClick={() => { setCremationPartnerId(pc.id); setCremationPartnerSearch(''); setShowCremationPartnerList(false); }} className="w-full text-left px-2 py-1.5 hover:bg-muted text-xs text-foreground">
                                  {pc.name} {pc.nip ? ` · NIP ${pc.nip}` : ''}
                                </button>
                              ))
                            ) : (
                              <p className="px-2 py-1.5 text-xs text-muted-foreground">Brak wyników</p>
                            )}
                          </div>
                        )}
                      </div>
                      <div>
                        <label className={labelClass}>Data i godzina kremacji</label>
                        <input type="datetime-local" value={cremationAt} onChange={(e) => setCremationAt(e.target.value)} className={inpSm} />
                      </div>
                      <div className="flex flex-wrap items-end gap-6 sm:col-span-2">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] text-foreground/60 uppercase tracking-wide font-semibold">Rodzina podczas kremacji</span>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setCremationFamilyPresent(null)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${cremationFamilyPresent === null ? 'border-border bg-muted text-foreground' : 'border-transparent bg-muted/20 text-muted-foreground hover:bg-muted/50'}`}
                            >
                              Brak danych
                            </button>
                            <button
                              type="button"
                              onClick={() => setCremationFamilyPresent(true)}
                              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${cremationFamilyPresent === true ? 'border-red-500/20 bg-red-500/10 text-red-500' : 'border-transparent bg-muted/20 text-muted-foreground hover:bg-muted/50'}`}
                            >
                              <UserCircle className="w-3.5 h-3.5 opacity-70" />
                              Tak
                            </button>
                            <button
                              type="button"
                              onClick={() => setCremationFamilyPresent(false)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${cremationFamilyPresent === false ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-500' : 'border-transparent bg-muted/20 text-muted-foreground hover:bg-muted/50'}`}
                            >
                              Nie
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={cremationConfirmed}
                          onClick={() => setCremationConfirmed((v) => !v)}
                          className={`flex items-center gap-2 rounded-xl border px-4 py-2 transition-all h-[34px] ${cremationConfirmed ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'border-border bg-muted/20 text-muted-foreground hover:border-emerald-500/30'}`}
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span className="text-xs font-bold uppercase tracking-wider">Kremacja potwierdzona</span>
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div>
                        <label className={labelSm}>Pracownicy (kremacja)</label>
                        <div className="flex flex-wrap gap-2">
                          {employees.map((e) => {
                            const selected = cremationEmployeeIds.includes(e.user_id);
                            return (
                              <button
                                key={e.user_id}
                                type="button"
                                onClick={() => setCremationEmployeeIds((prev) => (prev.includes(e.user_id) ? prev.filter((id) => id !== e.user_id) : [...prev, e.user_id]))}
                                className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-colors min-w-0 ${selected ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/40'}`}
                              >
                                {e.photo_url ? (
                                  <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-muted">
                                    <img src={e.photo_url} alt="" className="h-full w-full object-cover" />
                                  </span>
                                ) : (
                                  <span className="h-8 w-8 shrink-0 rounded-full bg-muted flex items-center justify-center">
                                    <User className="h-4 w-4 text-muted-foreground" />
                                  </span>
                                )}
                                <span className="text-xs font-medium truncate">{e.first_name} {e.last_name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label className={labelSm}>Pojazdy (kremacja)</label>
                        <div className="flex flex-wrap gap-2">
                          {vehicles.map((v) => {
                            const selected = cremationVehicleIds.includes(v.id);
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => setCremationVehicleIds((prev) => (prev.includes(v.id) ? prev.filter((id) => id !== v.id) : [...prev, v.id]))}
                                className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-colors min-w-0 ${selected ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/40'}`}
                              >
                                {v.photo_url ? (
                                  <span className="h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-muted">
                                    <img src={v.photo_url} alt="" className="h-full w-full object-cover" />
                                  </span>
                                ) : (
                                  <span className="h-8 w-8 shrink-0 rounded-lg bg-muted flex items-center justify-center">
                                    <Car className="h-4 w-4 text-muted-foreground" />
                                  </span>
                                )}
                                <span className="text-xs font-medium truncate">{v.name}</span>
                                {(v.registration_number || v.vehicle_number) && (
                                  <span className="text-[10px] text-muted-foreground truncate hidden sm:inline">{v.registration_number || v.vehicle_number}</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sekcja: Cmentarz — tytuł w jednym wierszu z rodzajem miejsca pochówku po prawej */}
                <div className={sectionCard}>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <p className={`${sectionTitle} flex items-center gap-2`}>
                      <MapPin className="w-3.5 h-3.5 text-primary" /> Cmentarz
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(['ziemny', 'murowany', 'kolumbarium'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setCemeteryGraveType(cemeteryGraveType === opt ? '' : opt)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all capitalize ${cemeteryGraveType === opt ? 'opacity-100 border-primary bg-primary/10 text-primary' : 'opacity-60 border-border hover:opacity-80 hover:border-primary/40'}`}
                        >
                          {opt === 'ziemny' ? 'Ziemny' : opt === 'murowany' ? 'Murowany' : 'Kolumbarium'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Firma / miejsce</label>
                      <div className="relative">
                        <input
                          value={cemeteryPartnerId ? partners.find((p) => p.id === cemeteryPartnerId)?.name ?? cemeteryPartnerSearch : cemeteryPartnerSearch || cemeteryCustomText}
                          onChange={(e) => {
                            const v = e.target.value;
                            setCemeteryPartnerSearch(v);
                            setCemeteryCustomText(v);
                            if (!v) setCemeteryPartnerId(null);
                            setShowCemeteryPartnerList(v.length >= 3);
                          }}
                          onFocus={() => cemeteryPartnerSearch.length >= 3 && setShowCemeteryPartnerList(true)}
                          className={inpSm + ' pr-8'}
                          placeholder="Wyszukaj (min. 3 znaki) lub wpisz"
                        />
                        <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                      </div>
                      {showCemeteryPartnerList && cemeteryPartnerSearch.length >= 3 && (
                        <div className="mt-1 rounded-lg border border-border bg-input/50 max-h-32 overflow-auto">
                          {filteredPartnersMin3(cemeteryPartnerSearch).map((pc) => (
                            <button key={pc.id} type="button" onClick={() => { setCemeteryPartnerId(pc.id); setCemeteryPartnerSearch(pc.name); setCemeteryCustomText(''); setShowCemeteryPartnerList(false); }} className="w-full text-left px-2 py-1.5 hover:bg-muted text-xs text-foreground">
                              {pc.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className={labelClass}>Kwatera</label>
                      <input value={cemeteryAddress} onChange={(e) => setCemeteryAddress(e.target.value)} className={inpSm} placeholder="np. kwatera 12, rząd 3" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Otwarcie grobu</label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setCemeteryGraveOpening(cemeteryGraveOpening === 'cemetery' ? '' : 'cemetery')}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${cemeteryGraveOpening === 'cemetery' ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary/40'}`}
                        >
                          Po stronie cmentarza
                        </button>
                        <button
                          type="button"
                          onClick={() => setCemeteryGraveOpening(cemeteryGraveOpening === 'own' ? '' : 'own')}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${cemeteryGraveOpening === 'own' ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary/40'}`}
                        >
                          We własnym zakresie
                        </button>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Zamknięcie grobu</label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setCemeteryGraveClosing(cemeteryGraveClosing === 'cemetery' ? '' : 'cemetery')}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${cemeteryGraveClosing === 'cemetery' ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary/40'}`}
                        >
                          Po stronie cmentarza
                        </button>
                        <button
                          type="button"
                          onClick={() => setCemeteryGraveClosing(cemeteryGraveClosing === 'own' ? '' : 'own')}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${cemeteryGraveClosing === 'own' ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary/40'}`}
                        >
                          We własnym zakresie
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Prawa kolumna: Karawany i pracownicy, Msza, Pożegnanie */}
              <div className="flex flex-col gap-5">
                {/* Sekcja: Karawany i pracownicy — przypisane karawany osobno, przypisani pracownicy osobno na górze */}
                <div className={sectionCard}>
                  <p className={`${sectionTitle} flex items-center gap-2 mb-3`}>
                    <Car className="w-3.5 h-3.5 text-primary" /> Karawany i pracownicy
                  </p>
                  {/* Przypisane karawany — osobny wiersz */}
                  {vehicleIds.length > 0 && (
                    <div className="rounded-xl border border-primary/40 bg-primary/5 p-3">
                      <p className="text-[10px] font-semibold text-primary uppercase tracking-wide mb-2">Przypisane karawany</p>
                      <div className="flex flex-wrap gap-2">
                        {vehicles.filter((v) => vehicleIds.includes(v.id)).map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => toggleVehicle(v.id)}
                            className="flex items-center gap-2 rounded-xl border-2 border-primary bg-primary/10 px-2 py-1.5 text-left transition-colors"
                          >
                            {v.photo_url ? (
                              <span className="h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-muted">
                                <img src={v.photo_url} alt="" className="h-full w-full object-cover" />
                              </span>
                            ) : (
                              <span className="h-8 w-8 shrink-0 rounded-lg bg-muted flex items-center justify-center">
                                <Car className="h-4 w-4 text-primary" />
                              </span>
                            )}
                            <span className="text-xs font-medium">{v.name}</span>
                            <span className="text-[10px] text-muted-foreground">{v.registration_number || v.vehicle_number || ''}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* Przypisani pracownicy — osobny wiersz */}
                  {employeeIds.length > 0 && (
                    <div className="rounded-xl border border-primary/40 bg-primary/5 p-3">
                      <p className="text-[10px] font-semibold text-primary uppercase tracking-wide mb-2">Przypisani pracownicy</p>
                      <div className="flex flex-wrap gap-2">
                        {employees.filter((e) => employeeIds.includes(e.user_id)).map((e) => (
                          <button
                            key={e.user_id}
                            type="button"
                            onClick={() => toggleEmployee(e.user_id)}
                            className="flex items-center gap-2 rounded-xl border-2 border-primary bg-primary/10 px-2 py-1.5 text-left transition-colors"
                          >
                            {e.photo_url ? (
                              <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-muted">
                                <img src={e.photo_url} alt="" className="h-full w-full object-cover" />
                              </span>
                            ) : (
                              <span className="h-8 w-8 shrink-0 rounded-full bg-muted flex items-center justify-center">
                                <User className="h-4 w-4 text-primary" />
                              </span>
                            )}
                            <span className="text-xs font-medium">{e.first_name} {e.last_name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelSm}>Karawany (pojazdy floty)</label>
                      <div className="flex flex-wrap gap-2">
                        {vehicles.map((v) => {
                          const selected = vehicleIds.includes(v.id);
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => toggleVehicle(v.id)}
                              className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-colors min-w-0 ${selected ? 'border-primary bg-primary/10 ring-1 ring-primary/20' : 'border-border hover:border-primary/40'}`}
                            >
                              <span className="flex h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-muted flex items-center justify-center">
                                {v.photo_url ? (
                                  <img src={v.photo_url} alt="" className="h-full w-full object-cover" />
                                ) : (
                                  <Car className="h-5 w-5 text-muted-foreground" />
                                )}
                              </span>
                              <span className="min-w-0 flex flex-col">
                                <span className="text-xs font-medium truncate">{v.name}</span>
                                <span className="text-[10px] text-muted-foreground">{v.registration_number || v.vehicle_number || '—'}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <label className={labelSm}>Pracownicy</label>
                      <div className="flex flex-wrap gap-2">
                        {employees.map((e) => {
                          const selected = employeeIds.includes(e.user_id);
                          return (
                            <button
                              key={e.user_id}
                              type="button"
                              onClick={() => toggleEmployee(e.user_id)}
                              className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-colors min-w-0 ${selected ? 'border-primary bg-primary/10 ring-1 ring-primary/20' : 'border-border hover:border-primary/40'}`}
                            >
                              {e.photo_url ? (
                                <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-muted">
                                  <img src={e.photo_url} alt="" className="h-full w-full object-cover" />
                                </span>
                              ) : (
                                <span className="h-8 w-8 shrink-0 rounded-full bg-muted flex items-center justify-center">
                                  <User className="h-4 w-4 text-muted-foreground" />
                                </span>
                              )}
                              <span className="text-xs font-medium truncate">{e.first_name} {e.last_name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sekcja: Msza */}
                <div className={sectionCard}>
                  <p className={`${sectionTitle} flex items-center gap-2 mb-3`}>
                    <Church className="w-3.5 h-3.5 text-primary" /> Msza
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Kościół / miejsce</label>
                      <div className="relative">
                        <input
                          value={massPartnerId ? partners.find((p) => p.id === massPartnerId)?.name ?? massPartnerSearch : massPartnerSearch || massCustomText}
                          onChange={(e) => {
                            const v = e.target.value;
                            setMassPartnerSearch(v);
                            setMassCustomText(v);
                            if (!v) setMassPartnerId(null);
                            setShowMassPartnerList(v.length >= 3);
                          }}
                          onFocus={() => massPartnerSearch.length >= 3 && setShowMassPartnerList(true)}
                          className={inpSm + ' pr-8'}
                          placeholder="Wyszukaj (min. 3 znaki) lub wpisz"
                        />
                        <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                      </div>
                      {showMassPartnerList && massPartnerSearch.length >= 3 && (
                        <div className="mt-1 rounded-lg border border-border bg-input/50 max-h-32 overflow-auto">
                          {filteredPartnersMin3(massPartnerSearch).map((pc) => (
                            <button key={pc.id} type="button" onClick={() => { setMassPartnerId(pc.id); setMassPartnerSearch(pc.name); setMassCustomText(''); setShowMassPartnerList(false); }} className="w-full text-left px-2 py-1.5 hover:bg-muted text-xs text-foreground">
                              {pc.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className={labelClass}>Data i godzina</label>
                      <input type="datetime-local" value={massAt} onChange={(e) => setMassAt(e.target.value)} className={inpSm} />
                    </div>
                  </div>
                </div>

                {/* Sekcja: Pożegnanie */}
                <div className={sectionCard}>
                  {!showFarewell ? (
                    <button type="button" onClick={() => setShowFarewell(true)} className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors py-1">
                      <HandHeart className="w-4 h-4" /> Dodaj pożegnanie
                    </button>
                  ) : (
                    <>
                      <p className={`${sectionTitle} flex items-center gap-2 mb-3`}>
                        <HandHeart className="w-3.5 h-3.5 text-primary" /> Pożegnanie
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Miejsce</label>
                          <div className="relative">
                            <input
                              value={farewellPartnerId ? partners.find((p) => p.id === farewellPartnerId)?.name ?? farewellPartnerSearch : farewellPartnerSearch || farewellCustomText}
                              onChange={(e) => {
                                const v = e.target.value;
                                setFarewellPartnerSearch(v);
                                setFarewellCustomText(v);
                                if (!v) setFarewellPartnerId(null);
                                setShowFarewellPartnerList(v.length >= 3);
                              }}
                              onFocus={() => farewellPartnerSearch.length >= 3 && setShowFarewellPartnerList(true)}
                              className={inpSm + ' pr-8'}
                              placeholder="Wyszukaj (min. 3 znaki) lub wpisz"
                            />
                            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                          </div>
                          {showFarewellPartnerList && farewellPartnerSearch.length >= 3 && (
                            <div className="mt-1 rounded-lg border border-border bg-input/50 max-h-32 overflow-auto">
                              {filteredPartnersMin3(farewellPartnerSearch).map((pc) => (
                                <button key={pc.id} type="button" onClick={() => { setFarewellPartnerId(pc.id); setFarewellPartnerSearch(pc.name); setFarewellCustomText(''); setShowFarewellPartnerList(false); }} className="w-full text-left px-2 py-1.5 hover:bg-muted text-xs text-foreground">
                                  {pc.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <div>
                          <label className={labelClass}>Data i godzina</label>
                          <input type="datetime-local" value={farewellAt} onChange={(e) => setFarewellAt(e.target.value)} className={inpSm} />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Uwagi do pogrzebu — pod Pożegnaniem w prawej kolumnie */}
                <div className={sectionCard}>
                  <p className={`${sectionTitle} flex items-center gap-2`}>
                    <FileText className="w-3.5 h-3.5 text-primary" /> Uwagi do pogrzebu
                  </p>
                  <div className={`min-h-[4rem] text-sm text-foreground/90 whitespace-pre-wrap rounded-lg border border-border bg-input/30 px-3 py-2 ${notes.trim() ? '' : 'text-muted-foreground italic'}`}>
                    {notes.trim() || 'Brak uwag. Uwagi wpisane w formularzu poniżej pojawią się tutaj.'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'zus' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2 mb-3`}>
                  <User className="w-3.5 h-3.5 text-primary" /> Dane osoby zmarłej
                </p>
                <div className="mb-4 p-3 rounded-xl bg-muted/30 border border-border/50">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Osoba zmarła</p>
                  <p className="text-sm font-bold text-foreground">
                    {deceasedFirst || deceasedLast ? `${deceasedFirst} ${deceasedLast}` : 'Brak danych'}
                  </p>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className={labelSm}>Nr emerytury lub renty</label>
                    <input value={pensionNumber} onChange={(e) => setPensionNumber(e.target.value)} className={inpSm} placeholder="Wpisz nr emerytury/renty" />
                  </div>
                  <div>
                    <label className={labelSm}>NIP zakładu pracy lub dane pracodawcy</label>
                    <input value={employerNipOrData} onChange={(e) => setEmployerNipOrData(e.target.value)} className={inpSm} placeholder="Jeśli zmarły był czynny zawodowo" />
                  </div>
                </div>
              </div>
              <div className={sectionCard}>
                <p className={`${sectionTitle} flex items-center gap-2 mb-3`}>
                  <User className="w-3.5 h-3.5 text-primary" /> Dane osoby zlecającej
                </p>
                <div className="mb-4 p-3 rounded-xl bg-muted/30 border border-border/50">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Zlecający</p>
                  <p className="text-sm font-bold text-foreground">
                    {commissioningFirst || commissioningLast ? `${commissioningFirst} ${commissioningLast}` : 'Brak danych'}
                  </p>
                  {commissioningPhone && <p className="text-[10px] text-muted-foreground mt-0.5">{commissioningPhone}</p>}
                </div>
                <div className="space-y-3">
                  <div>
                    <label className={labelSm}>Numer konta bankowego osoby zlecającej</label>
                    <input value={bankAccountNumber} onChange={(e) => setBankAccountNumber(e.target.value)} className={inpSm} placeholder="Konto do przelania zasiłku" />
                  </div>
                </div>
              </div>

              <div className={`${sectionCard} lg:col-span-2`}>
                <p className={`${sectionTitle} flex items-center gap-2`}>
                  <FileText className="w-3.5 h-3.5 text-primary" /> Zasiłek pogrzebowy ZUS
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelSm}>Status ZUS</label>
                    <select value={zusStatus} onChange={(e) => setZusStatus(e.target.value)} className={inpSm}>
                      <option value="BRAK">BRAK</option>
                      <option value="W TOKU">W TOKU</option>
                      <option value="PRZYZNANY">PRZYZNANY</option>
                      <option value="ODRZUCONY">ODRZUCONY</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelSm}>Kwota zasiłku (zł)</label>
                    <input type="number" step="0.01" value={zusAllowanceAmount} onChange={(e) => setZusAllowanceAmount(e.target.value === '' ? '' : parseFloat(e.target.value))} className={inpSm} placeholder="Domyślnie 4000.00" />
                  </div>
                </div>
              </div>

              <div className={`${sectionCard} lg:col-span-2`}>
                <p className={`${sectionTitle} flex items-center gap-2 mb-2`}>
                  <ImagePlus className="w-3.5 h-3.5 text-primary" /> Dokumenty
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelSm}>Akt zgonu</label>
                    <div className="flex flex-col gap-2">
                      <label className="flex h-24 cursor-pointer items-center justify-center rounded-xl border border-dashed border-border hover:border-primary/50 bg-input/30 relative overflow-hidden group">
                        <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setZusDeathCertFile(e.target.files?.[0] || null)} />
                        {zusDeathCertPreview ? (
                          zusDeathCertPreview.isImage ? (
                            <img src={zusDeathCertPreview.url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-primary">
                              <FileText className="w-5 h-5" />
                              <span className="text-[10px] font-medium">PDF wgrany</span>
                            </div>
                          )
                        ) : zusDeathCertUrl ? (
                          <div className="flex flex-col items-center gap-1 text-primary">
                            <CheckCircle2 className="w-5 h-5" />
                            <span className="text-[10px] font-medium">Zapisano</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1 text-muted-foreground group-hover:text-primary transition-colors">
                            <ImagePlus className="w-5 h-5 opacity-50" />
                            <span className="text-[10px] font-medium opacity-70">Wgraj</span>
                          </div>
                        )}
                        {zusDeathCertPreview && (
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-[10px] font-medium text-white">Zmień</span>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className={labelSm}>Akt pokrewieństwa</label>
                    <div className="flex flex-col gap-2">
                      <label className="flex h-24 cursor-pointer items-center justify-center rounded-xl border border-dashed border-border hover:border-primary/50 bg-input/30 relative overflow-hidden group">
                        <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setZusKinshipFile(e.target.files?.[0] || null)} />
                        {zusKinshipPreview ? (
                          zusKinshipPreview.isImage ? (
                            <img src={zusKinshipPreview.url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-primary">
                              <FileText className="w-5 h-5" />
                              <span className="text-[10px] font-medium">PDF wgrany</span>
                            </div>
                          )
                        ) : zusKinshipUrl ? (
                          <div className="flex flex-col items-center gap-1 text-primary">
                            <CheckCircle2 className="w-5 h-5" />
                            <span className="text-[10px] font-medium">Zapisano</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1 text-muted-foreground group-hover:text-primary transition-colors">
                            <ImagePlus className="w-5 h-5 opacity-50" />
                            <span className="text-[10px] font-medium opacity-70">Wgraj</span>
                          </div>
                        )}
                        {zusKinshipPreview && (
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-[10px] font-medium text-white">Zmień</span>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className={labelSm}>Zaświadczenie z zakładu prac.</label>
                    <div className="flex flex-col gap-2">
                      <label className="flex h-24 cursor-pointer items-center justify-center rounded-xl border border-dashed border-border hover:border-primary/50 bg-input/30 relative overflow-hidden group">
                        <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setZusEmploymentFile(e.target.files?.[0] || null)} />
                        {zusEmploymentPreview ? (
                          zusEmploymentPreview.isImage ? (
                            <img src={zusEmploymentPreview.url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-primary">
                              <FileText className="w-5 h-5" />
                              <span className="text-[10px] font-medium">PDF wgrany</span>
                            </div>
                          )
                        ) : zusEmploymentUrl ? (
                          <div className="flex flex-col items-center gap-1 text-primary">
                            <CheckCircle2 className="w-5 h-5" />
                            <span className="text-[10px] font-medium">Zapisano</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1 text-muted-foreground group-hover:text-primary transition-colors">
                            <ImagePlus className="w-5 h-5 opacity-50" />
                            <span className="text-[10px] font-medium opacity-70">Wgraj</span>
                          </div>
                        )}
                        {zusEmploymentPreview && (
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-[10px] font-medium text-white">Zmień</span>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className={sectionCard}>
              <p className={`${sectionTitle} flex items-center gap-2 mb-2`}>
                <Package className="w-3.5 h-3.5 text-primary" /> Produkty i usługi
              </p>
              <p className="text-xs text-muted-foreground mb-4">
                Powiązania z ustawień (Ustawienia → Pogrzeb). Kliknij „Przeglądaj magazyn”, aby wybrać produkt lub usługę.
              </p>
              {productsTabLoading ? (
                <p className="text-sm text-muted-foreground">Ładowanie…</p>
              ) : funeralLinks.length === 0 ? (
                <p className="text-sm text-muted-foreground">Brak powiązań. Dodaj je w Ustawienia → Pogrzeb.</p>
              ) : (
                <>
                  {/* Nagłówki kolumn — widoczne na większych ekranach */}
                  <div className="hidden sm:grid sm:grid-cols-12 gap-3 px-3 py-2 rounded-lg bg-muted/30 border border-border text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
                    <div className="sm:col-span-4">Powiązanie</div>
                    <div className="sm:col-span-3">Produkt</div>
                    <div className="sm:col-span-2 text-right">Ilość</div>
                    <div className="sm:col-span-2 text-right">Kwota</div>
                    <div className="sm:col-span-1" />
                  </div>
                  <ul className="space-y-2">
                    {funeralLinks.map((link) => {
                      const sel = selectedProductsByLink[link.id];
                      const unitPrice = typeof sel?.sale_price === 'number' ? sel.sale_price : 0;
                      const totalPrice = sel ? sel.quantity * unitPrice : 0;
                      return (
                        <li
                          key={link.id}
                          className="rounded-xl border border-border bg-card p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 sm:items-center"
                        >
                          <div className="sm:col-span-4 min-w-0">
                            <p className="text-xs text-muted-foreground sm:hidden">Powiązanie</p>
                            <span className="text-sm font-medium text-foreground">{link.name}</span>
                          </div>
                          {sel ? (
                            <>
                              <div className="sm:col-span-3 min-w-0">
                                <p className="text-xs text-muted-foreground sm:hidden">Produkt</p>
                                <span className="text-sm text-foreground truncate block" title={`${sel.product_number} — ${sel.name}`}>
                                  {sel.product_number} — {sel.name}
                                </span>
                              </div>
                              <div className="sm:col-span-2 flex items-baseline gap-2 sm:justify-end">
                                <p className="text-xs text-muted-foreground sm:hidden">Ilość</p>
                                <span className="text-base font-semibold text-foreground tabular-nums">{sel.quantity} szt.</span>
                              </div>
                              <div className="sm:col-span-2 flex items-baseline gap-2 sm:justify-end">
                                <p className="text-xs text-muted-foreground sm:hidden">Kwota</p>
                                <span className="text-lg font-bold text-primary tabular-nums">{totalPrice.toFixed(2)} zł</span>
                              </div>
                              <div className="sm:col-span-1 flex sm:justify-end">
                                <button
                                  type="button"
                                  onClick={() => removeProductFromLink(link.id)}
                                  className="text-xs text-red-600 dark:text-red-400 hover:underline"
                                >
                                  Odłącz
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="sm:col-span-8 sm:col-start-5">
                              <button
                                type="button"
                                onClick={() => setPickerOpenForLinkId(link.id)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-input text-sm font-medium text-foreground hover:bg-muted transition-colors"
                              >
                                <Package className="w-4 h-4" /> Przeglądaj magazyn
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {Object.keys(selectedProductsByLink).length > 0 && (() => {
                    const totalCost = Object.values(selectedProductsByLink).reduce((sum, sel) => sum + sel.quantity * (typeof sel.sale_price === 'number' ? sel.sale_price : 0), 0);
                    const zusAllowance = typeof zusAllowanceAmount === 'number' ? zusAllowanceAmount : 4000;
                    const finalBalance = totalCost - zusAllowance;
                    
                    return (
                      <div className="mt-4 pt-4 border-t border-border flex justify-end">
                        <div className="flex flex-col items-end gap-1.5 min-w-[200px]">
                          <div className="flex justify-between w-full items-baseline gap-6">
                            <span className="text-sm font-medium text-muted-foreground">Razem koszty</span>
                            <span className="text-base font-semibold text-foreground tabular-nums">
                              {totalCost.toFixed(2)} zł
                            </span>
                          </div>
                          {zusStatus !== 'BRAK' && (
                            <div className="flex justify-between w-full items-baseline gap-6">
                              <span className="text-sm font-medium text-muted-foreground">Zasiłek ZUS ({zusStatus})</span>
                              <span className="text-base font-semibold text-green-600 dark:text-green-400 tabular-nums">
                                -{zusAllowance.toFixed(2)} zł
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between w-full items-baseline gap-6 pt-2 mt-1 border-t border-border/50">
                            <span className="text-sm font-medium text-foreground">Do zapłaty</span>
                            <span className={`text-xl font-bold tabular-nums ${finalBalance > 0 ? 'text-primary' : 'text-green-600 dark:text-green-400'}`}>
                              {finalBalance > 0 ? finalBalance.toFixed(2) : `0.00`} zł
                              {finalBalance < 0 && <span className="text-xs font-normal ml-1">(nadpłata {Math.abs(finalBalance).toFixed(2)} zł)</span>}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {/* Modal: Przeglądanie magazynu — 2 kolumny: produkty (lewa) | powiązania i przypisane (prawa) */}
          {pickerOpenForLinkId && (() => {
            const currentLink = funeralLinks.find((l) => l.id === pickerOpenForLinkId);
            const leftItems = currentLink ? inventoryForLink(currentLink) : [];
            return (
              <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-foreground/50 backdrop-blur-sm" onClick={() => setPickerOpenForLinkId(null)}>
                <div
                  className="relative w-full max-w-5xl max-h-[85vh] bg-card rounded-2xl border border-border shadow-xl flex flex-col overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Package className="w-4 h-4 text-primary" />
                      Magazyn — {currentLink?.name ?? 'Produkty i usługi'}
                    </h3>
                    <button type="button" onClick={() => setPickerOpenForLinkId(null)} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                      <X className="w-5 h-5 text-muted-foreground" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 flex-1 min-h-0 overflow-hidden">
                    {/* Lewa kolumna: produkty/usługi w kategorii */}
                    <div className="flex flex-col border-r border-border overflow-hidden">
                      <div className="flex items-center justify-between px-3 py-2 border-b border-border shrink-0">
                        <span className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">Produkty / usługi w kategorii</span>
                        <div className="flex rounded-lg border border-border overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setWarehouseModalView('icons')}
                            className={`p-1.5 ${warehouseModalView === 'icons' ? 'bg-primary text-primary-foreground' : 'bg-muted/30 text-muted-foreground hover:bg-muted'}`}
                            title="Widok ikon"
                          >
                            <LayoutGrid className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setWarehouseModalView('table')}
                            className={`p-1.5 ${warehouseModalView === 'table' ? 'bg-primary text-primary-foreground' : 'bg-muted/30 text-muted-foreground hover:bg-muted'}`}
                            title="Widok tabeli"
                          >
                            <List className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="flex-1 overflow-auto p-3">
                        {!currentLink ? (
                          <p className="text-sm text-muted-foreground">Brak wybranego powiązania.</p>
                        ) : leftItems.length === 0 ? (
                          <p className="text-sm text-muted-foreground">Brak produktów w tej kategorii na magazynie.</p>
                        ) : warehouseModalView === 'icons' ? (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {leftItems.map((row) => {
                              const p = row.product;
                              if (!p || row.quantity <= 0) return null;
                              return (
                                <WarehouseProductCard
                                  key={row.id}
                                  productNumber={p.product_number}
                                  name={p.name}
                                  salePrice={p.sale_price}
                                  availableQty={row.quantity}
                                  photoUrl={(p as { photo_url?: string | null }).photo_url}
                                  onAdd={(qty) => currentLink && assignProductToLink(currentLink.id, p.id, p.product_number, p.name, p.sale_price, qty)}
                                />
                              );
                            })}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-border overflow-hidden">
                            <table className="w-full text-left text-sm">
                              <thead>
                                <tr className="bg-muted/30 border-b border-border">
                                  <th className="px-3 py-2 font-semibold text-foreground/80">Nr</th>
                                  <th className="px-3 py-2 font-semibold text-foreground/80">Nazwa</th>
                                  <th className="px-3 py-2 font-semibold text-foreground/80">Cena</th>
                                  <th className="px-3 py-2 font-semibold text-foreground/80">Dostępne</th>
                                  <th className="px-3 py-2 font-semibold text-foreground/80 w-32">Ilość</th>
                                  <th className="px-3 py-2 font-semibold text-foreground/80"></th>
                                </tr>
                              </thead>
                              <tbody>
                                {leftItems.map((row) => {
                                  const p = row.product;
                                  if (!p || row.quantity <= 0) return null;
                                  return (
                                    <WarehouseProductTableRow
                                      key={row.id}
                                      productNumber={p.product_number}
                                      name={p.name}
                                      salePrice={p.sale_price}
                                      availableQty={row.quantity}
                                      onAdd={(qty) => currentLink && assignProductToLink(currentLink.id, p.id, p.product_number, p.name, p.sale_price, qty)}
                                    />
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Prawa kolumna: powiązania i przypisane produkty (podgląd) */}
                    <div className="flex flex-col overflow-hidden bg-muted/10">
                      <div className="px-3 py-2 border-b border-border shrink-0">
                        <span className="text-xs font-semibold text-foreground/70 uppercase tracking-wide">Powiązania i przypisane produkty</span>
                      </div>
                      <div className="flex-1 overflow-auto p-3 space-y-3">
                        {funeralLinks.map((link) => {
                          const sel = selectedProductsByLink[link.id];
                          return (
                            <div key={link.id} className="rounded-xl border border-border bg-card p-3">
                              <p className="text-xs font-medium text-foreground mb-2">{link.name}</p>
                              {sel ? (
                                <div className="text-sm text-foreground/90">
                                  <p className="font-medium">{sel.product_number} — {sel.name}</p>
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {sel.quantity} szt. × {(typeof sel.sale_price === 'number' ? sel.sale_price : 0).toFixed(2)} zł = {(sel.quantity * (typeof sel.sale_price === 'number' ? sel.sale_price : 0)).toFixed(2)} zł
                                  </p>
                                </div>
                              ) : (
                                <p className="text-xs text-muted-foreground italic">Brak przypisanego produktu</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Uwagi — nad historią edycji, w obu zakładkach. Jedna linia; Enter / Shift+Enter dodaje nowy wiersz. */}
          <div className={`rounded-2xl border overflow-hidden transition-all ${notes.trim() ? 'bg-card border-border opacity-100' : 'bg-red-50/30 dark:bg-red-950/20 border-red-200 dark:border-red-900/50 opacity-70'}`}>
            <label className={`block px-4 pt-2 pb-0.5 text-xs font-semibold uppercase tracking-wide ${notes.trim() ? 'text-foreground/70' : 'text-red-600 dark:text-red-400'}`}>
              Uwagi do pogrzebu
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Wpisz uwagi… (Enter lub Shift+Enter — nowa linia)"
              rows={1}
              className={`w-full px-4 pb-2 pt-0 text-sm resize-y min-h-[2.25rem] focus:outline-none focus:ring-0 border-0 bg-transparent placeholder:text-muted-foreground whitespace-pre-wrap ${notes.trim() ? 'text-foreground' : 'text-foreground/80'}`}
            />
          </div>

          {/* Historia edycji — mniejsza sekcja, mniejsza czcionka */}
          <div className="bg-muted/20 rounded-xl border border-border overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => setHistoryOpen((o) => !o)}
              className="flex items-center justify-between w-full px-3 py-2 text-left hover:bg-muted/30 transition-colors"
            >
              <span className="text-[10px] font-semibold text-foreground/60 uppercase tracking-wide flex items-center gap-1.5">
                <History className="w-3 h-3 text-foreground/50" />
                Historia edycji
              </span>
              {historyOpen ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
            </button>
            {historyOpen && (
              <div className="px-3 pb-2 pt-0">
                <div className="rounded-lg border border-border bg-card p-2 text-[10px]">
                  {!funeralId ? (
                    <p className="text-muted-foreground">Brak historii (dotyczy edycji zapisanego pogrzebu).</p>
                  ) : historyLoading ? (
                    <p className="text-muted-foreground">Ładowanie…</p>
                  ) : history.length === 0 ? (
                    <p className="text-muted-foreground">Brak wpisów.</p>
                  ) : (
                    <ul className="space-y-1">
                      {history.map((h, i) => (
                        <li key={i} className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0 text-[10px]">
                          <span className="text-foreground font-medium tabular-nums">{formatDateTimePL(h.edited_at)}</span>
                          {h.change_summary && <span className="text-foreground/60">{h.change_summary}</span>}
                          {h.user && (
                            <span className="text-foreground/60">
                              — {h.user.first_name} {h.user.last_name}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stopka przyciski — jak w formularzu dodawania firmy */}
        <div className="px-6 py-4 border-t border-border flex flex-wrap gap-3 shrink-0 bg-card">
          {tab === 'pickup' && (
            <>
              <button
                type="button"
                onClick={saveFuneral}
                disabled={submitting}
                className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Zapisywanie…' : 'Zapisz pogrzeb'}
              </button>
              <button
                type="button"
                onClick={goToData}
                className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors"
              >
                Dalej → Dane
              </button>
            </>
          )}
          {(tab === 'data' || tab === 'planning' || tab === 'products') && (
            <button
              type="button"
              onClick={saveFuneral}
              disabled={submitting}
              className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Zapisywanie…' : 'Zapisz'}
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors"
          >
            Anuluj
          </button>
        </div>

      {/* Pełny ekran podglądu zdjęcia/dokumentu */}
      {fullscreenPreview && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setFullscreenPreview(null)}
          onKeyDown={(e) => e.key === 'Escape' && setFullscreenPreview(null)}
          role="button"
          tabIndex={0}
          aria-label="Zamknij podgląd"
        >
          <button type="button" onClick={() => setFullscreenPreview(null)} className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors" aria-label="Zamknij">
            <X className="w-6 h-6" />
          </button>
          <div className="max-w-full max-h-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {fullscreenPreview.isPdf ? (
              <iframe src={fullscreenPreview.url} className="w-full h-[90vh] rounded-lg bg-white" title="Podgląd dokumentu" />
            ) : (
              <img src={fullscreenPreview.url} alt="" className="max-w-full max-h-[90vh] object-contain rounded-lg" />
            )}
          </div>
        </div>
      )}
    </>
  );

  const innerClassName = renderInline
    ? 'relative w-full bg-card text-card-foreground rounded-2xl border border-border flex flex-col overflow-hidden min-h-[400px]'
    : 'relative w-full max-w-[min(65vw,80rem)] h-[88vh] max-h-[88vh] bg-card text-card-foreground rounded-2xl shadow-xl border border-border flex flex-col overflow-hidden z-10';

  if (renderInline) {
    return (
      <div className={innerClassName} onClick={(e) => e.stopPropagation()}>
        {formContent}
      </div>
    );
  }

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm" onClick={handleClose}>
      <div className={innerClassName} onClick={(e) => e.stopPropagation()}>
        {formContent}
      </div>
    </div>,
    document.body
  );
}
