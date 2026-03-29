import { NextResponse } from 'next/server';
import { getAuthUser } from '@/modules/auth/auth.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ user: null, error: 'Not authenticated' }, { status: 200 });
  }

  const safeUser = { ...(user as unknown as Record<string, unknown>) };
  delete safeUser.password_hash;

  return NextResponse.json({ user: safeUser });
}
