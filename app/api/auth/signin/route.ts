import { NextRequest, NextResponse } from 'next/server';
import { setAuthCookies } from '@/lib/auth/cookies';
import { signInEmail } from '@/lib/auth/server';
import { withBffAccess } from '@/lib/guard/bff-access';

export const POST = withBffAccess(async (req: NextRequest) => {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    if (!body.email || !body.password) {
      return NextResponse.json({ success: false, error: 'Email and password required' }, { status: 400 });
    }
    const session = await signInEmail(body.email, body.password);
    const res = NextResponse.json({ success: true, data: session.user });
    setAuthCookies(res, session);
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sign in failed';
    return NextResponse.json({ success: false, error: message }, { status: 401 });
  }
});
