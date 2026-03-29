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

const supabaseUrl = requiredSupabaseUrl();
const supabaseAnonKey = requiredSupabasePublicKey();
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey || supabaseAnonKey);
