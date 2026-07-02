import { NextRequest, NextResponse } from 'next/server';
import { adminErrorResponse } from '@/lib/admin/auth';
import { requireAdminFromRequest } from '@/lib/admin/require-admin';
import { proxyAdmin } from '@/lib/auth/server';
import { withBffAccess } from '@/lib/guard/bff-access';

export const GET = withBffAccess(async (req: NextRequest) => {
  try {
    const { token } = await requireAdminFromRequest(req);
    const data = await proxyAdmin<{ config: Record<string, string>; meta: unknown }>(
      '/config',
      token,
    );
    return NextResponse.json({
      success: true,
      data: { config: data.config, meta: data.meta },
    });
  } catch (err) {
    return adminErrorResponse(err);
  }
});

export const PATCH = withBffAccess(async (req: NextRequest) => {
  try {
    const { token } = await requireAdminFromRequest(req);
    const body = (await req.json()) as { updates?: Record<string, string> };
    const updates = body.updates ?? {};
    if (!Object.keys(updates).length) {
      return NextResponse.json({ success: false, error: 'No updates' }, { status: 400 });
    }
    const data = await proxyAdmin<{ saved: string[] }>('/config', token, {
      method: 'PATCH',
      json: { updates },
    });
    return NextResponse.json({
      success: true,
      data: { saved: data.saved },
      message: 'Configuration saved.',
    });
  } catch (err) {
    return adminErrorResponse(err);
  }
});
