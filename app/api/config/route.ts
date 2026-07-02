import { NextResponse } from 'next/server';
import { loadChatRuntimeConfig, toPublicChatConfig } from '@/lib/config/server';
import { withBffAccess } from '@/lib/guard/bff-access';

export const GET = withBffAccess(async () => {
  try {
    const config = await loadChatRuntimeConfig();
    return NextResponse.json({
      success: true,
      data: toPublicChatConfig(config),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load config';
    return NextResponse.json({ success: false, error: message }, { status: 502 });
  }
});
