'use server';

import { requireSuperAdmin } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

export async function getThemesAction() {
  try {
    const { data, error } = await supabase
      .from('themes')
      .select('id, name, css_code, is_default, created_at')
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('[getThemesAction]', error.message);
      return [];
    }
    return data ?? [];
  } catch (e) {
    console.warn('[getThemesAction]', e);
    return [];
  }
}

export async function createThemeAction(name: string, css_code: string) {
  await requireSuperAdmin();

  if (!name?.trim() || !css_code?.trim()) {
    throw new Error('Nazwa i kod CSS sÄ… wymagane');
  }

  const { data, error } = await supabase
    .from('themes')
    .insert({ name: name.trim(), css_code: css_code.trim(), is_default: false })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteThemeAction(id: string) {
  await requireSuperAdmin();

  const { error } = await supabase.from('themes').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function updateThemeAction(id: string, is_default: boolean) {
  await requireSuperAdmin();

  if (is_default === true) {
    // Unset all defaults first
    await supabase.from('themes').update({ is_default: false }).neq('id', '');
    await supabase.from('themes').update({ is_default: true }).eq('id', id);
    // Update settings
    await supabase.from('app_settings').upsert({ key: 'default_theme_id', value: id, updated_at: new Date().toISOString() });
  } else if (is_default === false) {
    await supabase.from('themes').update({ is_default: false }).eq('id', id);
    await supabase.from('app_settings').upsert({ key: 'default_theme_id', value: '', updated_at: new Date().toISOString() });
  }

  const { data, error } = await supabase.from('themes').select().eq('id', id).single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateThemeContentAction(id: string, name: string, css_code: string) {
  await requireSuperAdmin();

  if (!name?.trim() || !css_code?.trim()) {
    throw new Error('Nazwa i kod CSS sÄ… wymagane');
  }

  const { data, error } = await supabase
    .from('themes')
    .update({ name: name.trim(), css_code: css_code.trim() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}
