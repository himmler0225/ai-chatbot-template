'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { adminFetch } from '@/lib/admin/client';
import { ADMIN_CONFIG_GROUPS } from '@/lib/admin/config-keys';
import { validateAdminConfigDraft } from '@/lib/admin/validate-config';
import { adminT } from '@/lib/admin/messages';
import {
  getScalarFields,
  pickLocalized,
  type ConfigBundleMeta,
} from '@/lib/admin/config-meta';
import { AdminPageLayout } from '@/components/admin/admin-page-layout';
import { AdminTabList } from '@/components/admin/admin-tab-list';
import { MetadataScalarEditor } from '@/components/admin/metadata-config-editor';
import { ModelsConfigEditor } from '@/components/admin/models-config-editor';
import { ProxyPoolsEditor } from '@/components/admin/proxy-pools-editor';
import { JsonConfigEditor } from '@/components/admin/json-config-editor';
import { useAdminConfigStore } from '@/stores/adminConfigStore';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AdminConfigSkeleton } from '@/components/skeletons/admin-page-skeletons';
import { useI18n } from '@/hooks/use-i18n';
import type { MessageKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type ConfigRes = {
  success: boolean;
  data: { config: Record<string, string>; meta?: ConfigBundleMeta };
};

const TAB_FALLBACK_KEYS: Record<string, MessageKey> = {
  models: 'admin.config.tab.models',
  agent: 'admin.config.tab.agent',
  limits: 'admin.config.tab.limits',
  services: 'admin.config.tab.services',
  miner: 'admin.config.tab.miner',
};

function tabLabel(
  groupKey: string,
  meta: ConfigBundleMeta | undefined,
  locale: 'en' | 'vi',
  t: (key: MessageKey) => string,
): string {
  const configKey = ADMIN_CONFIG_GROUPS[groupKey]?.[0];
  const label = configKey ? meta?.items?.[configKey]?.label : null;
  if (label) return pickLocalized(locale, label);
  const fallbackKey = TAB_FALLBACK_KEYS[groupKey];
  return fallbackKey ? t(fallbackKey) : groupKey;
}

export function AdminConfigPage() {
  const { t, locale } = useI18n();
  const qc = useQueryClient();
  const { draft, dirty, setKey, resetDraft } = useAdminConfigStore();
  const [tab, setTab] = useState('models');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'config'],
    queryFn: () => adminFetch<ConfigRes>('/api/admin/config'),
  });

  const meta = data?.data?.meta;

  const config = useMemo(() => {
    const base = data?.data?.config ?? {};
    return dirty ? { ...base, ...draft } : base;
  }, [data, draft, dirty]);

  const liveValidationError = useMemo(() => {
    if (!dirty) return null;
    return validateAdminConfigDraft(draft, adminT);
  }, [dirty, draft]);

  const saveMut = useMutation({
    mutationFn: () =>
      adminFetch<{ message?: string }>('/api/admin/config', {
        method: 'PATCH',
        json: { updates: draft },
      }),
    onSuccess: () => {
      setSuccess(t('admin.config.saved'));
      setError(null);
      resetDraft();
      qc.invalidateQueries({ queryKey: ['admin', 'config'] });
    },
    onError: (e: Error) => {
      setError(e.message);
      setSuccess(null);
    },
  });

  const handleSave = () => {
    const configError = liveValidationError ?? validateAdminConfigDraft(draft, adminT);
    if (configError) {
      setError(configError);
      setSuccess(null);
      return;
    }
    saveMut.mutate();
  };

  const keys = ADMIN_CONFIG_GROUPS[tab] ?? [];

  return (
    <AdminPageLayout
      title={t('admin.config.title')}
      description={t('admin.config.description')}
      actions={
        dirty ? (
          <Button onClick={handleSave} disabled={saveMut.isPending || Boolean(liveValidationError)}>
            <Save className="size-4" />
            {t('admin.config.save')}
          </Button>
        ) : null
      }
    >
      {liveValidationError || error ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{liveValidationError ?? error}</AlertDescription>
        </Alert>
      ) : null}
      {success ? (
        <Alert className="mb-4">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      ) : null}

      <AdminTabList
        className="mb-6"
        tabs={Object.keys(ADMIN_CONFIG_GROUPS).map((key) => ({
          id: key,
          label: tabLabel(key, meta, locale, t),
        }))}
        active={tab}
        onChange={setTab}
      />

      {isLoading ? (
        <AdminConfigSkeleton />
      ) : (
        <div className={cn('space-y-6')}>
          {keys.map((key) => {
            const item = meta?.items?.[key];
            const sectionTitle = pickLocalized(locale, item?.label, key);
            const fields = item?.fields ?? [];
            const scalarFields = getScalarFields(fields);

            if (key === 'AI_MODELS') {
              return (
                <ModelsConfigEditor
                  key={key}
                  title={sectionTitle}
                  fields={fields}
                  value={config[key] ?? ''}
                  onChange={(v) => setKey(key, v)}
                />
              );
            }

            if (key === 'PROXY_POOLS') {
              return (
                <ProxyPoolsEditor
                  key={key}
                  title={sectionTitle}
                  fields={fields}
                  value={config[key] ?? ''}
                  onChange={(v) => setKey(key, v)}
                />
              );
            }

            if (scalarFields.length > 0) {
              return (
                <MetadataScalarEditor
                  key={key}
                  title={sectionTitle}
                  fields={fields}
                  value={config[key] ?? ''}
                  onChange={(v) => setKey(key, v)}
                />
              );
            }

            return (
              <JsonConfigEditor
                key={key}
                title={sectionTitle}
                value={config[key] ?? ''}
                onChange={(v) => setKey(key, v)}
              />
            );
          })}
        </div>
      )}
    </AdminPageLayout>
  );
}
