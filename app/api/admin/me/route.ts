import { NextRequest, NextResponse } from 'next/server';
import { adminErrorResponse } from '@/lib/admin/auth';
import { requireAdminFromRequest } from '@/lib/admin/require-admin';
import { withBffAccess } from '@/lib/guard/bff-access';

export const GET = withBffAccess(async (req: NextRequest) => {
  try {
    const { profile } = await requireAdminFromRequest(req);
    return NextResponse.json({ success: true, data: profile });
  } catch (err) {
    return adminErrorResponse(err);
  }
});
