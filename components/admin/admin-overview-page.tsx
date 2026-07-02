'use client';

import { useQuery } from '@tanstack/react-query';
import { adminFetch } from '@/lib/admin/client';
import { AdminPageLayout } from '@/components/admin/admin-page-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AdminOverviewSkeleton } from '@/components/skeletons/admin-page-skeletons';
import { useI18n } from '@/hooks/use-i18n';
import type { MessageKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type OverviewRes = {
  success: boolean;
  data: {
    stats: {
      totalUsers: number;
      adminUsers: number;
      chatSessionsToday: number | null;
      totalChatSessions: number | null;
      errors24h: number;
    };
    chatDaily: Array<{ date: string; label: string; count: number }>;
    services: Array<{
      name: string;
      status: 'ok' | 'degraded' | 'down';
      detail: string;
      latencyMs: number;
    }>;
  };
};

const STATUS_KEYS: Record<string, MessageKey> = {
  ok: 'admin.status.ok',
  degraded: 'admin.status.degraded',
  down: 'admin.status.down',
};

function statusVariant(status: string) {
  if (status === 'ok') return 'default';
  if (status === 'degraded') return 'secondary';
  return 'destructive';
}

function mapServiceName(name: string): string {
  switch (name.trim().toLowerCase()) {
    case 'data-miner':
    case 'data_miner':
      return 'Insight Miner';
    case 'ai-layer':
    case 'ai_layer':
      return 'AI Gateway';
    case 'ai-chatbot':
    case 'ai_chatbot':
    case 'chatbot':
      return 'Kira Assistant';
    case 'kira-core':
    case 'kira_core':
      return 'Kira Core';
    default:
      return name;
  }
}

export function AdminOverviewPage() {
  const { t } = useI18n();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => adminFetch<OverviewRes>('/api/admin/overview'),
    refetchInterval: 60_000,
  });

  const stats = data?.data?.stats;
  const services = data?.data?.services ?? [];
  const chatDaily = data?.data?.chatDaily ?? [];

  const statItems = [
    { labelKey: 'admin.overview.totalUsers' as const, value: stats?.totalUsers },
    { labelKey: 'admin.overview.admins' as const, value: stats?.adminUsers },
    { labelKey: 'admin.overview.sessionsToday' as const, value: stats?.chatSessionsToday },
    { labelKey: 'admin.overview.totalSessions' as const, value: stats?.totalChatSessions },
  ];

  return (
    <AdminPageLayout
      title={t('admin.overview.title')}
      description={t('admin.overview.description')}
    >
      {isLoading ? (
        <AdminOverviewSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statItems.map((item) => (
              <Card key={item.labelKey}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-muted-foreground text-sm font-medium">
                    {t(item.labelKey)}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold">
                    {item.value == null ? '—' : item.value.toLocaleString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="overflow-hidden">
            <CardHeader className="border-b">
              <CardTitle className="text-base">{t('admin.overview.services')}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-muted-foreground">
                    <tr className="border-b">
                      <th className="px-4 py-2.5 text-left font-medium">
                        {t('admin.overview.table.service')}
                      </th>
                      <th className="px-4 py-2.5 text-left font-medium">
                        {t('admin.overview.table.detail')}
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        {t('admin.overview.table.latency')}
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        {t('admin.overview.table.status')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.map((service) => (
                      <tr key={service.name} className="border-b last:border-0">
                        <td className="px-4 py-2.5 font-medium">{mapServiceName(service.name)}</td>
                        <td className="text-muted-foreground px-4 py-2.5">{service.detail}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {Number.isFinite(service.latencyMs) ? `${service.latencyMs} ms` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Badge variant={statusVariant(service.status)}>
                            {STATUS_KEYS[service.status]
                              ? t(STATUS_KEYS[service.status])
                              : service.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {chatDaily.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('admin.overview.chatSessions7d')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-2">
                  {chatDaily.map((day) => (
                    <div key={day.date} className="text-center">
                      <div
                        className={cn(
                          'bg-primary/15 mx-auto mb-1 flex h-16 w-full max-w-10 items-end justify-center rounded-md',
                        )}
                      >
                        <div
                          className="bg-primary w-full rounded-md"
                          style={{
                            height: `${Math.max(8, Math.min(100, day.count * 12))}%`,
                          }}
                        />
                      </div>
                      <p className="text-muted-foreground text-[10px]">{day.label}</p>
                      <p className="text-xs font-medium">{day.count}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </AdminPageLayout>
  );
}
