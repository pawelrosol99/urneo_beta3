import bcrypt from 'bcryptjs';
import { getServerSession } from 'next-auth';
import { supabase } from '@/lib/supabase';
import { authOptions } from '@/lib/auth';
import { generateUserNumber } from '@/lib/numbers';
import type { AuthUser } from '@/types';

export async function registerUser(data: {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
}) {
  const existing = await supabase
    .from('users')
    .select('id')
    .eq('email', data.email)
    .maybeSingle();

  if (existing.data) {
    throw new Error('Email already in use');
  }

  const password_hash = await bcrypt.hash(data.password, 12);
  const user_number = await generateUserNumber();

  const { data: user, error } = await supabase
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

async function loadFullUserById(userId: string): Promise<AuthUser | null> {
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (!user) return null;

  const { data: companyRoles } = await supabase
    .from('user_company_roles')
    .select('*, company:companies(*), branch:branches(*)')
    .eq('user_id', user.id);

  const { data: shopRoles } = await supabase
    .from('user_shop_roles')
    .select('*, shop:shops(*)')
    .eq('user_id', user.id);

  return {
    ...user,
    companyRoles: companyRoles || [],
    shopRoles: shopRoles || [],
  };
}

/**
 * Pobiera zalogowanego użytkownika z sesji NextAuth i ładuje pełne dane (role, firmy, sklepy) z Supabase.
 * Jawnie przekazujemy req z next/headers, żeby sesja była dostępna w Server Actions.
 */
export async function getAuthUser(): Promise<AuthUser | null> {
  const { cookies, headers } = await import('next/headers');
  const [headersList, cookieStore] = await Promise.all([headers(), cookies()]);
  const req = {
    headers: Object.fromEntries(headersList.entries()),
    cookies: Object.fromEntries(cookieStore.getAll().map((c: any) => [c.name, c.value])),
  };
  const res = { getHeader: () => {}, setCookie: () => {}, setHeader: () => {} };
  const session = await getServerSession(req as never, res as never, authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) return null;
  return loadFullUserById(userId);
}

/** Wymusza zalogowanie; rzuca błąd, jeśli brak sesji. */
export async function requireAuth(): Promise<AuthUser> {
  const authUser = await getAuthUser();
  if (!authUser) throw new Error('Nie zalogowano');
  return authUser;
}

/**
 * Lżejsza walidacja sesji do read-only akcji, gdzie nie potrzebujemy pełnych ról.
 * Unika dodatkowych zapytań do users/user_company_roles/user_shop_roles.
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
