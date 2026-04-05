import { createClient } from '@supabase/supabase-js';
import { getSupabasePublicKey, getSupabaseUrl } from '@/utils/supabase/env';

function requiredSupabaseUrl(): string {
  const url = getSupabaseUrl();
  if (!url) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL. Add it to .env.local and restart the dev server.'
    );
  }
  return url;
}

function requiredSupabasePublicKey(): string {
  const key = getSupabasePublicKey();
  if (!key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY. Add one to .env.local and restart the dev server.'
    );
  }
  return key;
}

function requiredSupabaseServiceKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) {
    throw new Error(
      'Missing SUPABASE_SERVICE_ROLE_KEY. Add it to .env.local and restart the dev server. ' +
      'This key is required for server-side admin operations (supabaseAdmin).'
    );
  }
  return key;
}

const supabaseUrl = requiredSupabaseUrl();
const supabaseAnonKey = requiredSupabasePublicKey();

/** Klient publiczny (anon key) – tylko do operacji, gdzie RLS nie jest wymagany */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/** Klient administracyjny (service_role) – omija RLS, używać TYLKO w server actions po weryfikacji uprawnień */
export const supabaseAdmin = typeof window === 'undefined' 
  ? createClient(supabaseUrl, requiredSupabaseServiceKey()) 
  : (null as any);
