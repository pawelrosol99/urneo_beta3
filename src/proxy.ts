import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { updateSession } from '@/utils/supabase/middleware';

const PUBLIC_PATHS = ['/login', '/register'];
const SUPERADMIN_PATHS = ['/superadmin'];

/** Preserve Supabase session refresh cookies on redirects. */
function withAppendedSetCookies(from: NextResponse, to: NextResponse): NextResponse {
  const headersWithGetSetCookie = from.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const list = headersWithGetSetCookie.getSetCookie?.() ?? [];
  if (list.length > 0) {
    for (const c of list) {
      to.headers.append('set-cookie', c);
    }
    return to;
  }
  const single = from.headers.get('set-cookie');
  if (single) {
    to.headers.append('set-cookie', single);
  }
  return to;
}

export async function proxy(req: NextRequest) {
  const supabaseResponse = await updateSession(req);
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/favicon') ||
    pathname === '/'
  ) {
    return supabaseResponse;
  }

  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (isPublic) {
    if (token) {
      const redirect = NextResponse.redirect(new URL('/dashboard', req.url));
      return withAppendedSetCookies(supabaseResponse, redirect);
    }
    return supabaseResponse;
  }

  if (!token) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    const redirect = NextResponse.redirect(loginUrl);
    return withAppendedSetCookies(supabaseResponse, redirect);
  }

  const isSuperAdminPath = SUPERADMIN_PATHS.some((p) => pathname.startsWith(p));
  if (isSuperAdminPath && token.globalRole !== 'SUPERADMIN') {
    const redirect = NextResponse.redirect(new URL('/dashboard', req.url));
    return withAppendedSetCookies(supabaseResponse, redirect);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
