import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE, type AuthSession, type AuthUser } from '@/lib/auth/session';

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

const USER_HINT_MAX_AGE = 60 * 60 * 24 * 7;

function buildUserHint(user: AuthUser): string {
  return JSON.stringify({
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    avatar_url: user.avatar_url ?? null,
    role: user.role ?? null,
  });
}

export function setUserHintCookie(res: NextResponse, user: AuthUser, maxAge = USER_HINT_MAX_AGE): void {
  res.cookies.set(AUTH_COOKIE.userHint, buildUserHint(user), {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  });
}

export function getAccessToken(req?: NextRequest): string | null {
  if (req) {
    const header = req.headers.get('authorization');
    if (header?.startsWith('Bearer ')) {
      const token = header.slice(7).trim();
      if (token) return token;
    }
    return req.cookies.get(AUTH_COOKIE.access)?.value ?? null;
  }
  return null;
}

export async function getAccessTokenFromCookies(): Promise<string | null> {
  const store = await cookies();
  return store.get(AUTH_COOKIE.access)?.value ?? null;
}

export function setAuthCookies(res: NextResponse, session: AuthSession): void {
  const maxAge = session.expires_in ?? 60 * 60 * 24 * 7;
  res.cookies.set(AUTH_COOKIE.access, session.access_token, { ...COOKIE_OPTS, maxAge });
  if (session.refresh_token) {
    res.cookies.set(AUTH_COOKIE.refresh, session.refresh_token, {
      ...COOKIE_OPTS,
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  setUserHintCookie(res, session.user, maxAge);
}

export function clearAuthCookies(res: NextResponse): void {
  res.cookies.set(AUTH_COOKIE.access, '', { ...COOKIE_OPTS, maxAge: 0 });
  res.cookies.set(AUTH_COOKIE.refresh, '', { ...COOKIE_OPTS, maxAge: 0 });
  res.cookies.set(AUTH_COOKIE.oauthVerifier, '', { ...COOKIE_OPTS, maxAge: 0 });
  res.cookies.set(AUTH_COOKIE.userHint, '', {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export function getOAuthVerifier(req: NextRequest): string | null {
  return req.cookies.get(AUTH_COOKIE.oauthVerifier)?.value ?? null;
}
