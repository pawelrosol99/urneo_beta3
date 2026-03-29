'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { TabPanelLoading } from '@/components/layout/TabPanelLoading';
import { Settings, FileText, Palette } from 'lucide-react';
import type { Shop } from '@/types';

const ShopGeneralSettings = dynamic(
  () => import('@/components/settings/ShopGeneralSettings').then((m) => ({ default: m.ShopGeneralSettings })),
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

export function ShopSettingsTab({
  shop,
  shopId,
  isAdmin,
  themeControl,
}: {
  shop: Shop;
  shopId: string;
  isAdmin: boolean;
  themeControl: string | null | undefined;
}) {
  const [settingsTab, setSettingsTab] = useState<'shop_settings' | 'documents' | 'themes'>('shop_settings');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Settings className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground">Ustawienia Sklepu</h2>
          <p className="text-sm text-muted-foreground">Zarządzaj ustwieniami i wyglądem sklepu</p>
        </div>
      </div>

      <div className="flex gap-2 bg-card p-1.5 rounded-2xl border border-border shadow-sm overflow-x-auto">
        {[
          { id: 'shop_settings', label: 'Ustawienia sklepu', icon: <Settings className="w-3.5 h-3.5" /> },
          { id: 'documents', label: 'Dokumenty', icon: <FileText className="w-3.5 h-3.5" /> },
          ...(themeControl === 'per_user' ? [{ id: 'themes', label: 'Motywy', icon: <Palette className="w-3.5 h-3.5" /> }] : []),
        ].map((st) => (
          <button
            key={st.id}
            onClick={() => setSettingsTab(st.id as 'shop_settings' | 'documents' | 'themes')}
            className={[
              'flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap',
              settingsTab === st.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            ].join(' ')}
          >
            {st.icon}
            {st.label}
          </button>
        ))}
      </div>

      <div key={settingsTab} className="bg-card rounded-2xl border border-border overflow-hidden min-h-[500px] urneo-page-enter">
        {settingsTab === 'shop_settings' && <ShopGeneralSettings shop={shop} isAdmin={isAdmin} />}
        {settingsTab === 'documents' && <DocumentsSettings branchId={null} shopId={shopId} isAdmin={isAdmin} />}
        {settingsTab === 'themes' && themeControl === 'per_user' && <ThemeSettingsTab />}
      </div>
    </div>
  );
}
