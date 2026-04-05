'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { TabPanelLoading } from '@/components/layout/TabPanelLoading';
import {
  Settings,
  Tag,
  Banknote,
  Building2,
  Car,
  ClipboardList,
  FileText,
  Palette,
  CalendarClock,
  MoreHorizontal,
  Contact,
  Flame,
} from 'lucide-react';
import type { Branch } from '@/types';

const CompanyCategoriesSettings = dynamic(
  () => import('@/components/settings/CompanyCategoriesSettings').then((m) => ({ default: m.CompanyCategoriesSettings })),
  { loading: TabPanelLoading }
);
const PaySupplementsSettings = dynamic(
  () => import('@/components/settings/PaySupplementsSettings').then((m) => ({ default: m.PaySupplementsSettings })),
  { loading: TabPanelLoading }
);
const PartnerCompaniesSettings = dynamic(
  () => import('@/components/settings/PartnerCompaniesSettings').then((m) => ({ default: m.PartnerCompaniesSettings })),
  { loading: TabPanelLoading }
);
const FleetSettings = dynamic(
  () => import('@/components/settings/FleetSettings').then((m) => ({ default: m.FleetSettings })),
  { loading: TabPanelLoading }
);
const ChecklistSettings = dynamic(
  () => import('@/components/settings/ChecklistSettings').then((m) => ({ default: m.ChecklistSettings })),
  { loading: TabPanelLoading }
);
const BranchGeneralSettings = dynamic(
  () => import('@/components/settings/BranchGeneralSettings').then((m) => ({ default: m.BranchGeneralSettings })),
  { loading: TabPanelLoading }
);
const BranchOverviewSettings = dynamic(
  () => import('@/components/settings/BranchOverviewSettings').then((m) => ({ default: m.BranchOverviewSettings })),
  { loading: TabPanelLoading }
);
const DocumentsSettings = dynamic(
  () => import('@/components/settings/DocumentsSettings').then((m) => ({ default: m.DocumentsSettings })),
  { loading: TabPanelLoading }
);
const ThemeSettingsTab = dynamic(
  () => import('@/components/settings/ThemeSettingsTab').then((m) => ({ default: m.ThemeSettingsTab })),
  { loading: TabPanelLoading }
);
const ShiftSchemesSettings = dynamic(
  () => import('@/components/settings/ShiftSchemesSettings').then((m) => ({ default: m.ShiftSchemesSettings })),
  { loading: TabPanelLoading }
);
const CrematoriumSettingsSubView = dynamic<any>(
  () => import('@/components/cremations/CrematoriumSettingsSubView').then(m => m.CrematoriumSettingsSubView),
  { loading: () => <div className="h-40 w-full animate-pulse bg-muted rounded-3xl" /> }
);

import { useAuth } from '@/contexts/AuthContext';

/** Poziom 1: Ustawienia oddziału | Dokumenty | Motywy */
type PrimarySettingsTab = 'unit' | 'partners' | 'documents' | 'themes';

/** Poziom 2 (tylko pod „Ustawienia oddziału”) */
type UnitSubTab =
  | 'branch_data'
  | 'categories'
  | 'supplements'
  | 'fleet'
  | 'checklists'
  | 'other'
  | 'shift_schemes'
  | 'crematorium';

function tabBtn(active: boolean, compact?: boolean) {
  return [
    'flex shrink-0 items-center justify-center gap-2 rounded-xl font-medium transition-all',
    compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm',
    active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted',
  ].join(' ');
}

export function BranchSettingsTab({
  branch,
  branchId,
  isAdmin,
  themeControl,
  onBranchUpdated,
}: {
  branch: Branch;
  branchId: string;
  isAdmin: boolean;
  themeControl: string | null | undefined;
  onBranchUpdated?: () => void;
}) {
  const [primaryTab, setPrimaryTab] = useState<PrimarySettingsTab>('unit');
  const [unitSubTab, setUnitSubTab] = useState<UnitSubTab>('branch_data');

  const { user } = useAuth();
  const showThemes = themeControl === 'per_user';
  
  const myRole = user?.companyRoles?.find(r => r.branch_id === branchId) || user?.companyRoles?.find(r => !r.branch_id && r.company_id === branch.company_id);
  const isSuperAdmin = user?.global_role === 'SUPERADMIN';
  const rolePermissions = (myRole as any)?.permissions || {};

  const canView = (key: string) => {
    if (isSuperAdmin || myRole?.role === 'ADMIN') return true;
    if (!rolePermissions[key]) return true;
    return rolePermissions[key] !== 'NO_ACCESS';
  };

  const primaryTabsConfig = [
    { id: 'unit' as PrimarySettingsTab, label: 'Ustawienia oddziału', icon: <Building2 className="w-3.5 h-3.5" />, rule: true },
    { id: 'partners' as PrimarySettingsTab, label: 'Firmy współpracujące', icon: <Building2 className="w-3.5 h-3.5" />, rule: canView('partners') },
    { id: 'documents' as PrimarySettingsTab, label: 'Dokumenty', icon: <FileText className="w-3.5 h-3.5" />, rule: canView('documents') },
    { id: 'themes' as PrimarySettingsTab, label: 'Motywy', icon: <Palette className="w-3.5 h-3.5" />, rule: showThemes },
  ];
  const primaryTabs = primaryTabsConfig.filter(t => t.rule);

  const branchType = (branch as any).branch_type ?? (branch.is_crematorium ? 'KREMATORIUM' : 'FIRMA');
  const hasCrematoriumSettings = branchType === 'KREMATORIUM' || branchType === 'FIRMA_KREMATORIUM';

  const unitSubTabsConfig = [
    { id: 'branch_data' as UnitSubTab, label: 'Dane oddziału', icon: <Contact className="w-3.5 h-3.5" />, rule: canView('settings_branch') },
    { id: 'categories' as UnitSubTab, label: 'Magazyn i kategorie', icon: <Tag className="w-3.5 h-3.5" />, rule: canView('settings_warehouse') },
    { id: 'supplements' as UnitSubTab, label: 'Dodatki płacowe', icon: <Banknote className="w-3.5 h-3.5" />, rule: canView('settings_supplements') },
    { id: 'fleet' as UnitSubTab, label: 'Flota', icon: <Car className="w-3.5 h-3.5" />, rule: canView('settings_fleet') },
    { id: 'checklists' as UnitSubTab, label: 'Check lista', icon: <ClipboardList className="w-3.5 h-3.5" />, rule: canView('settings_checklist') },
    { id: 'other' as UnitSubTab, label: 'Inne', icon: <MoreHorizontal className="w-3.5 h-3.5" />, rule: canView('settings_other') },
    { id: 'shift_schemes' as UnitSubTab, label: 'Schematy zmian', icon: <CalendarClock className="w-3.5 h-3.5" />, rule: isAdmin && canView('settings_shifts') },
    { id: 'crematorium' as UnitSubTab, label: 'Krematorium', icon: <Flame className="w-3.5 h-3.5" />, rule: hasCrematoriumSettings },
  ];
  const unitSubTabs = unitSubTabsConfig.filter(t => t.rule);


  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
          <Settings className="w-5 h-5 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-base font-bold text-foreground">Ustawienia</h2>
          <p className="text-xs text-muted-foreground">
            Najpierw wybierz sekcję, potem — przy „Ustawienia oddziału” — szczegółową zakładkę
          </p>
        </div>
      </div>

      {/* Poziom 1 */}
      <div className="flex gap-2 bg-card p-1.5 rounded-2xl border border-border overflow-x-auto shadow-sm">
        {primaryTabs.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setPrimaryTab(id)}
            className={tabBtn(primaryTab === id)}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {/* Poziom 2 — tylko dla „Ustawienia oddziału” */}
      {primaryTab === 'unit' && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium px-0.5">Konfiguracja oddziału</p>
          <div className="flex gap-1.5 bg-muted/40 p-1.5 rounded-2xl border border-border/80 overflow-x-auto">
            {unitSubTabs.map(({ id, label, icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setUnitSubTab(id)}
                className={tabBtn(unitSubTab === id, true)}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        key={`${primaryTab}-${unitSubTab}`}
        className="bg-card rounded-2xl border border-border min-h-[480px] overflow-hidden urneo-page-enter p-4 sm:p-5"
      >
        {primaryTab === 'unit' && unitSubTab === 'branch_data' && (
          <BranchOverviewSettings branch={branch} isAdmin={isAdmin} onBranchUpdated={onBranchUpdated} />
        )}
        {primaryTab === 'unit' && unitSubTab === 'categories' && (
          <CompanyCategoriesSettings companyId={branch.company_id} isAdmin={isAdmin} />
        )}
        {primaryTab === 'unit' && unitSubTab === 'supplements' && (
          <PaySupplementsSettings branchId={branchId} companyId={branch.company_id} isAdmin={isAdmin} />
        )}
        {primaryTab === 'partners' && (
          <PartnerCompaniesSettings branchId={branchId} companyId={branch.company_id} isAdmin={isAdmin} />
        )}
        {primaryTab === 'unit' && unitSubTab === 'fleet' && (
          <FleetSettings branchId={branchId} companyId={branch.company_id} isAdmin={isAdmin} />
        )}
        {primaryTab === 'unit' && unitSubTab === 'checklists' && (
          <ChecklistSettings branchId={branchId} companyId={branch.company_id} isAdmin={isAdmin} />
        )}
        {primaryTab === 'unit' && unitSubTab === 'other' && <BranchGeneralSettings branch={branch} isAdmin={isAdmin} />}
        {primaryTab === 'unit' && unitSubTab === 'shift_schemes' && isAdmin && (
          <ShiftSchemesSettings branchId={branchId} isAdmin={isAdmin} />
        )}
        {primaryTab === 'unit' && unitSubTab === 'crematorium' && (
          <CrematoriumSettingsSubView branchId={branchId} />
        )}

        {primaryTab === 'documents' && <DocumentsSettings branchId={branchId} shopId={null} isAdmin={isAdmin} />}
        {primaryTab === 'themes' && showThemes && <ThemeSettingsTab />}
      </div>
    </div>
  );
}
