import { NextRequest, NextResponse } from 'next/server';
import { getSiteUrl } from '@/lib/env';
import { clearAuthCookies, getOAuthVerifier, setAuthCookies } from '@/lib/auth/cookies';
import { openOAuthState } from '@/lib/auth/oauth-state';
import { exchangeOAuthCode } from '@/lib/auth/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const oauthState = searchParams.get('oauth_state');
  const nextParam = searchParams.get('next') ?? '/';

  const proto = request.headers.get('x-forwarded-proto') ?? 'http';
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
  const origin = host ? `${proto}://${host}` : getSiteUrl() || 'http://localhost:3000';

  if (!code) {
    return NextResponse.redirect(`${origin}${nextParam}`);
  }

  const sealed = oauthState ? openOAuthState(oauthState) : null;
  const verifier = sealed?.verifier ?? getOAuthVerifier(request);
  const next = sealed?.next ?? nextParam;

  if (!verifier) {
    const res = NextResponse.redirect(`${origin}/?auth_error=oauth_missing_verifier`);
    clearAuthCookies(res);
    return res;
  }

  try {
    const session = await exchangeOAuthCode(code, verifier);
    const res = NextResponse.redirect(`${origin}${next}`);
    setAuthCookies(res, session);
    return res;
  } catch (err) {
    const reason = err instanceof Error ? encodeURIComponent(err.message.slice(0, 120)) : 'exchange';
    const res = NextResponse.redirect(`${origin}/?auth_error=oauth&reason=${reason}`);
    clearAuthCookies(res);
    return res;
  }
}
