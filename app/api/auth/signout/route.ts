import { NextResponse } from 'next/server';
import { clearAuthCookies } from '@/lib/auth/cookies';
import { withBffAccess } from '@/lib/guard/bff-access';

export const POST = withBffAccess(async () => {
  const res = NextResponse.json({ success: true });
  clearAuthCookies(res);
  return res;
});
