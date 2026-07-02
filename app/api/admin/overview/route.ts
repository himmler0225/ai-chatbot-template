import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { getAccessToken } from '@/lib/auth/cookies';
import { adminErrorResponse } from '@/lib/admin/auth';
import { requireAdminFromRequest } from '@/lib/admin/require-admin';
import { proxyAdmin } from '@/lib/auth/server';
import { withBffAccess } from '@/lib/guard/bff-access';
import { getAiLayerClient } from '@/lib/api/server';
import { resolveAiLayer, resolveDataMiner } from '@/lib/server-config';

type ChatStats = {
  sessionsToday: number;
  totalSessions: number;
  daily: Array<{ date: string; label: string; count: number }>;
};

type ServiceStatus = 'ok' | 'degraded' | 'down';

const HEALTHY_CHECK_VALUES = new Set(['ok', 'set', 'skipped']);

function failedChecks(checks?: Record<string, string>): string[] {
  if (!checks) return [];
  return Object.entries(checks)
    .filter(([, value]) => !HEALTHY_CHECK_VALUES.has(value))
    .map(([key, value]) => `${key}: ${value}`);
}

async function pingHealth(
  name: string,
  url: string,
): Promise<{ name: string; status: ServiceStatus; detail: string; latencyMs: number }> {
  const start = Date.now();
  try {
    const res = await axios.get(`${url}/health`, { timeout: 5000 });
    const latencyMs = Date.now() - start;
    const payload = res.data?.data ?? res.data;
    const healthy = payload?.healthy ?? res.status === 200;
    if (!healthy) {
      const issues = failedChecks(payload?.checks as Record<string, string> | undefined);
      return {
        name,
        status: 'degraded',
        detail: issues.length ? issues.join(' · ') : 'Unhealthy response',
        latencyMs,
      };
    }
    if (latencyMs > 1000) {
      return { name, status: 'degraded', detail: `High latency (${latencyMs}ms)`, latencyMs };
    }
    return { name, status: 'ok', detail: 'Operational', latencyMs };
  } catch {
    return { name, status: 'down', detail: 'Unreachable', latencyMs: Date.now() - start };
  }
}

export const GET = withBffAccess(async (req: NextRequest) => {
  try {
    await requireAdminFromRequest(req);

    const stats = await proxyAdmin<{ totalUsers: number; adminUsers: number }>(
      '/stats',
      getAccessToken(req)!,
    );

    const [{ url: aiLayerUrl }, { url: dataMinerUrl }] = await Promise.all([
      resolveAiLayer(),
      resolveDataMiner(),
    ]);

    const [aiLayer, dataMiner, chatStats] = await Promise.all([
      pingHealth('ai-layer', aiLayerUrl),
      pingHealth('data-miner', dataMinerUrl),
      getAiLayerClient()
        .then((client) =>
          client.get<{ data?: ChatStats }>('/ai/history/admin/stats', { params: { days: 7 } }),
        )
        .then((res) => res.data?.data ?? null)
        .catch(() => null),
    ]);

    const services = [
      { name: 'chatbot', status: 'ok' as ServiceStatus, detail: 'This instance', latencyMs: 0 },
      aiLayer,
      dataMiner,
    ];
    const errors24h = services.filter((s) => s.status !== 'ok').length;

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          totalUsers: stats.totalUsers,
          adminUsers: stats.adminUsers,
          chatSessionsToday: chatStats?.sessionsToday ?? null,
          totalChatSessions: chatStats?.totalSessions ?? null,
          errors24h,
        },
        chatDaily: chatStats?.daily ?? [],
        services,
      },
    });
  } catch (err) {
    return adminErrorResponse(err);
  }
});
