import { NextRequest, NextResponse } from 'next/server';
import { getSiteUrl } from '@/lib/env';
import { generatePkce } from '@/lib/auth/pkce';
import { sealOAuthState } from '@/lib/auth/oauth-state';
import { startOAuth } from '@/lib/auth/server';
import { withBffAccess } from '@/lib/guard/bff-access';

export const POST = withBffAccess(async (req: NextRequest) => {
  const body = (await req.json().catch(() => ({}))) as { next?: string };
  const next = body.next ?? '/';

  const proto = req.headers.get('x-forwarded-proto') ?? 'http';
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '';
  const origin = host ? `${proto}://${host}` : getSiteUrl() || 'http://localhost:3000';

  const { verifier, challenge } = generatePkce();
  let oauthState: string;
  try {
    oauthState = sealOAuthState(verifier, next);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'OAuth configuration error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
  const redirectTo = `${origin}/auth/callback?oauth_state=${encodeURIComponent(oauthState)}`;

  try {
    const { url } = await startOAuth('google', redirectTo, challenge);
    return NextResponse.json({ success: true, data: { url } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'OAuth start failed';
    return NextResponse.json({ success: false, error: message }, { status: 502 });
  }
});
