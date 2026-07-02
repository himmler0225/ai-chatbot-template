import { NextRequest, NextResponse } from 'next/server';
import { adminErrorResponse } from '@/lib/admin/auth';
import { requireAdminFromRequest } from '@/lib/admin/require-admin';
import { proxyAdmin } from '@/lib/auth/server';
import { withBffAccess } from '@/lib/guard/bff-access';
import type { UserRole } from '@/lib/admin/config-keys';

export const GET = withBffAccess(async (req: NextRequest) => {
  try {
    const { token } = await requireAdminFromRequest(req);
    const data = await proxyAdmin<unknown[]>('/users', token);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return adminErrorResponse(err);
  }
});

export const PATCH = withBffAccess(async (req: NextRequest) => {
  try {
    const { token, profile } = await requireAdminFromRequest(req);
    const body = (await req.json()) as { userId?: string; role?: UserRole };
    const { userId, role } = body;
    if (!userId || !role) {
      return NextResponse.json({ success: false, error: 'userId and role required' }, { status: 400 });
    }
    if (userId === profile.id && role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Cannot demote your own admin account' },
        { status: 400 },
      );
    }
    const data = await proxyAdmin(`/users/${userId}`, token, {
      method: 'PATCH',
      json: { role },
    });
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return adminErrorResponse(err);
  }
});
