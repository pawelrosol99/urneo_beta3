import bcrypt from 'bcryptjs';
import { getServerSession } from 'next-auth';
import { supabaseAdmin } from '@/lib/supabase';
import { authOptions } from '@/lib/auth';
import { generateUserNumber } from '@/lib/numbers';
import { cache } from 'react';
import type { AuthUser } from '@/types';

export async function registerUser(data: {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
}) {
  const existing = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('email', data.email)
    .maybeSingle();

  if (existing.data) {
    throw new Error('Email already in use');
  }

  const password_hash = await bcrypt.hash(data.password, 12);
  const user_number = await generateUserNumber();

  const { data: user, error } = await supabaseAdmin
    .from('users')
    .insert({
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      password_hash,
      user_number,
      global_role: 'USER',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  return { user };
}

/**
 * PERF: Reads the fully hydrated AuthUser directly from the JWT session.
 * During login, auth.ts embeds companyRoles and shopRoles into the token,
 * so we no longer need 3 separate DB round-trips on every requireAuth() call.
 *
 * Falls back to fetching from DB if roles are absent from token (e.g., old sessions).
 */
export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const session = await getServerSession(authOptions);
  const sessionUser = session?.user as Record<string, unknown> | undefined;
  const userId = sessionUser?.id as string | undefined;
  if (!userId) return null;

  // Fast path: roles already embedded in JWT
  const companyRolesFromToken = sessionUser?.companyRoles as unknown[] | undefined;
  const shopRolesFromToken = sessionUser?.shopRoles as unknown[] | undefined;

  if (Array.isArray(companyRolesFromToken) && Array.isArray(shopRolesFromToken)) {
    // Reconstruct AuthUser from token data — zero DB queries!
    return {
      id: userId,
      email: sessionUser?.email as string,
      global_role: sessionUser?.globalRole as string,
      company_id: (sessionUser?.companyId as string | null) ?? null,
      branch_id: (sessionUser?.branchId as string | null) ?? null,
      first_name: sessionUser?.firstName as string ?? '',
      last_name: sessionUser?.lastName as string ?? '',
      // Fields not stored in JWT — loaded lazily only if needed
      user_number: (sessionUser?.userNumber as string) || '',
      phone: null,
      photo_url: null,
      has_driving_license: false,
      birth_date: null,
      city: null,
      password_hash: '',
      created_at: '',
      updated_at: '',
      companyRoles: companyRolesFromToken as AuthUser['companyRoles'],
      shopRoles: shopRolesFromToken as AuthUser['shopRoles'],
    } as AuthUser;
  }

  // Slow fallback: old token format — fetch from DB (3 queries)
  // This runs once after deploy until users re-login with the new JWT format.
  console.warn('[auth.service] JWT missing roles — falling back to DB fetch. User should re-login.');
  return loadFullUserById(userId);
});

/** Private: only used as fallback for old JWT tokens */
const loadFullUserById = cache(async (userId: string): Promise<AuthUser | null> => {
  const { data: user } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (!user) return null;

  const [{ data: companyRoles }, { data: shopRoles }] = await Promise.all([
    supabaseAdmin
      .from('user_company_roles')
      .select('*, company:companies(*), branch:branches(*)')
      .eq('user_id', user.id),
    supabaseAdmin
      .from('user_shop_roles')
      .select('*, shop:shops(*)')
      .eq('user_id', user.id),
  ]);

  return {
    ...user,
    companyRoles: companyRoles || [],
    shopRoles: shopRoles || [],
  };
});

/** Wymusza zalogowanie; rzuca błąd, jeśli brak sesji. */
export async function requireAuth(): Promise<AuthUser> {
  const authUser = await getAuthUser();
  if (!authUser) throw new Error('Nie zalogowano');
  return authUser;
}

/**
 * Lżejsza walidacja sesji do read-only akcji, gdzie nie potrzebujemy pełnych ról.
 * Korzysta bezpośrednio z sessji NextAuth — zero zapytań do DB.
 */
export async function requireAuthSession(): Promise<{ id: string; globalRole?: string }> {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) throw new Error('Nie zalogowano');
  return {
    id,
    globalRole: (session?.user as { globalRole?: string } | undefined)?.globalRole,
  };
}

/** Wymusza rolę SUPERADMIN; rzuca błąd, jeśli brak sesji lub brak uprawnień. */
export async function requireSuperAdmin(): Promise<AuthUser> {
  const authUser = await requireAuth();
  if (authUser.global_role !== 'SUPERADMIN') throw new Error('Brak uprawnień');
  return authUser;
}
