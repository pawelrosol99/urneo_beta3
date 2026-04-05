'use server';

import { requireSuperAdmin } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { getThemesAction } from '@/modules/themes/themes.actions';

export async function getSettingsAction(): Promise<Record<string, string>> {
  try {
    const { data, error } = await supabase.from('app_settings').select('key, value');
    if (error) {
      console.warn('[getSettingsAction]', error.message);
      return {};
    }
    const settings: Record<string, string> = {};
    for (const row of data || []) settings[row.key] = row.value;
    return settings;
  } catch (e) {
    console.warn('[getSettingsAction]', e);
    return {};
  }
}

/** One client POST instead of parallel getSettingsAction + getThemesAction. */
export async function getSettingsAndThemesAction() {
  const [settings, themes] = await Promise.all([getSettingsAction(), getThemesAction()]);
  return { settings, themes };
}

export async function updateSettingsAction(updates: Record<string, string>) {
  await requireSuperAdmin();

  const entries = Object.entries(updates);
  for (const [key, value] of entries) {
    await supabase.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() });
  }

  return { success: true };
}
