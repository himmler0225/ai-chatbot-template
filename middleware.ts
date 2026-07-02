import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isAllowedApiPath, isAllowedPagePath } from '@/lib/guard/api-routes';
import {
  hasClientMarker,
  isAllowedFeRequest,
  isDirectApiNavigation,
  isOriginGuardEnabled,
} from '@/lib/guard/origin';
import { apiNotFoundResponse } from '@/lib/guard/not-found-response';
import { AUTH_COOKIE } from '@/lib/auth/session';

const INTERNAL_NOT_FOUND = '/__internal_not_found__';

function isAdminPage(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function isAdminApi(pathname: string): boolean {
  return pathname === '/api/admin' || pathname.startsWith('/api/admin/');
}

function hasSessionCookie(req: NextRequest): boolean {
  return Boolean(req.cookies.get(AUTH_COOKIE.access)?.value);
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/api/')) {
    if (!isAllowedApiPath(pathname)) {
      return apiNotFoundResponse();
    }

    if (isAdminApi(pathname) && !hasSessionCookie(req)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    if (isOriginGuardEnabled()) {
      if (!isAllowedFeRequest(req)) return apiNotFoundResponse();
      if (isDirectApiNavigation(req)) return apiNotFoundResponse();
      if (!hasClientMarker(req)) {
        return apiNotFoundResponse();
      }
    }

    const res = NextResponse.next();
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  if (pathname === INTERNAL_NOT_FOUND) {
    return NextResponse.next();
  }

  if (!isAllowedPagePath(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = INTERNAL_NOT_FOUND;
    return NextResponse.rewrite(url);
  }

  if (isAdminPage(pathname) && !hasSessionCookie(req)) {
    const url = req.nextUrl.clone();
    url.pathname = '/';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
