import { NextRequest, NextResponse } from 'next/server';
import { setAuthCookies } from '@/lib/auth/cookies';
import { signUpEmail } from '@/lib/auth/server';
import { withBffAccess } from '@/lib/guard/bff-access';

export const POST = withBffAccess(async (req: NextRequest) => {
  try {
    const body = (await req.json()) as { email?: string; password?: string; full_name?: string };
    if (!body.email || !body.password) {
      return NextResponse.json({ success: false, error: 'Email and password required' }, { status: 400 });
    }
    const result = await signUpEmail(body.email, body.password, body.full_name);
    const res = NextResponse.json({ success: true, data: result });
    if (result.session) setAuthCookies(res, result.session);
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sign up failed';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
});
