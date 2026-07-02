import { NextRequest, NextResponse } from 'next/server';
import { clearAuthCookies, getAccessToken, setUserHintCookie } from '@/lib/auth/cookies';
import { fetchMe } from '@/lib/auth/server';
import { withBffAccess } from '@/lib/guard/bff-access';

export const GET = withBffAccess(async (req: NextRequest) => {
  try {
    const token = getAccessToken(req);
    if (!token) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }
    const user = await fetchMe(token);
    const res = NextResponse.json({ success: true, data: user });
    setUserHintCookie(res, user);
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Not authenticated';
    const res = NextResponse.json({ success: false, error: message }, { status: 401 });
    clearAuthCookies(res);
    return res;
  }
});
