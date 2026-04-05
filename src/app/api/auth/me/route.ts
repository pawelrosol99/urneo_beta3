import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * Zawsze pobieramy role z DB — NIGDY z JWT.
 * JWT może być stale (np. po rejestracji firmy JWT nie ma jeszcze companyRoles).
 * User ID jest jedyną rzeczą pobieraną z JWT.
 */
export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;

  if (!userId) {
    return NextResponse.json({ user: null, error: 'Not authenticated' }, { status: 200 });
  }

  // Pobieramy pełne dane użytkownika z DB (zawsze świeże)
  const { data: user } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (!user) {
    return NextResponse.json({ user: null, error: 'User not found' }, { status: 200 });
  }

  // Pobieramy role z DB — zawsze aktualne, niezależnie od JWT
  const [{ data: companyRoles }, { data: shopRoles }] = await Promise.all([
    supabaseAdmin
      .from('user_company_roles')
      .select('id, user_id, company_id, branch_id, role, vacation_days_total, vacation_days_used, hourly_rate, contract_start, contract_end, permissions, company:companies(id, name), branch:branches(id, name, branch_type, is_crematorium)')
      .eq('user_id', userId),
    supabaseAdmin
      .from('user_shop_roles')
      .select('id, user_id, shop_id, role, shop:shops(id, name)')
      .eq('user_id', userId),
  ]);

  // Bezpieczny obiekt — bez hasła
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password_hash: _, ...safeUser } = user as Record<string, unknown> & { password_hash?: unknown };

  return NextResponse.json({
    user: {
      ...safeUser,
      companyRoles: companyRoles ?? [],
      shopRoles: shopRoles ?? [],
    },
  });
}
