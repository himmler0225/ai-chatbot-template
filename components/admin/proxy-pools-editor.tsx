'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ConfigFieldRow, ConfigSection } from '@/components/admin/config-section';
import { SecretInput } from '@/components/admin/secret-input';
import { parseJson, stringifyJson } from '@/lib/admin/config-form';
import type { ConfigFieldMeta } from '@/lib/admin/config-meta';
import { pickLocalized } from '@/lib/admin/config-meta';
import { useI18n } from '@/hooks/use-i18n';

type ProxyProvider = {
  type?: 'direct' | 'api';
  value?: string;
  url?: string;
  method?: string;
  query?: Record<string, string>;
};

type ProxyPool = {
  key?: string;
  countries?: string[];
  provider?: ProxyProvider;
};

const FIELD_PATHS = {
  key: '[].key',
  countries: '[].countries',
  type: '[].provider.type',
  value: '[].provider.value',
  url: '[].provider.url',
  method: '[].provider.method',
  query: '[].provider.query',
} as const;

function labelFromMeta(
  fields: ConfigFieldMeta[],
  path: string,
  locale: 'en' | 'vi',
  fallback: string,
): string {
  return pickLocalized(locale, fields.find((f) => f.path === path)?.label, fallback);
}

function descFromMeta(fields: ConfigFieldMeta[], path: string, locale: 'en' | 'vi'): string {
  return pickLocalized(locale, fields.find((f) => f.path === path)?.description);
}

export function ProxyPoolsEditor({
  title,
  fields,
  value,
  onChange,
}: {
  title: string;
  fields: ConfigFieldMeta[];
  value: string;
  onChange: (value: string) => void;
}) {
  const { t, locale } = useI18n();
  const pools = parseJson<ProxyPool[]>(value, []);
  const [queryDrafts, setQueryDrafts] = useState<Record<number, string>>({});

  useEffect(() => {
    const drafts: Record<number, string> = {};
    pools.forEach((pool, index) => {
      drafts[index] = stringifyJson(pool.provider?.query ?? {});
    });
    setQueryDrafts(drafts);
  }, [value]);

  const patch = (next: ProxyPool[]) => onChange(stringifyJson(next));

  const addPool = () => {
    patch([
      ...pools,
      {
        key: '',
        countries: [],
        provider: { type: 'direct', value: '', method: 'GET', query: {} },
      },
    ]);
  };

  const removePool = (index: number) => {
    patch(pools.filter((_, i) => i !== index));
  };

  const updatePool = (index: number, updater: (current: ProxyPool) => ProxyPool) => {
    patch(pools.map((pool, i) => (i === index ? updater(pool) : pool)));
  };

  return (
    <ConfigSection title={title}>
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={addPool}>
          <Plus className="size-4" />
          {t('admin.proxy.addPool')}
        </Button>
      </div>

      {pools.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('admin.proxy.empty')}</p>
      ) : (
        pools.map((pool, index) => {
          const provider = pool.provider ?? { type: 'direct' as const };
          const countriesValue = (pool.countries ?? []).join(', ');
          const queryValue = queryDrafts[index] ?? stringifyJson(provider.query ?? {});

          return (
            <div key={`${pool.key || 'pool'}-${index}`} className="space-y-4 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  {pool.key?.trim() || `${t('admin.proxy.pool')} #${index + 1}`}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => removePool(index)}
                  aria-label={t('admin.proxy.removePool')}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <ConfigFieldRow
                  label={labelFromMeta(fields, FIELD_PATHS.key, locale, 'Pool ID')}
                  description={descFromMeta(fields, FIELD_PATHS.key, locale)}
                >
                  <Input
                    value={pool.key ?? ''}
                    onChange={(e) =>
                      updatePool(index, (current) => ({ ...current, key: e.target.value }))
                    }
                  />
                </ConfigFieldRow>

                <ConfigFieldRow
                  label={labelFromMeta(fields, FIELD_PATHS.countries, locale, 'Countries')}
                  description={descFromMeta(fields, FIELD_PATHS.countries, locale)}
                >
                  <Input
                    value={countriesValue}
                    placeholder="VN, US"
                    onChange={(e) =>
                      updatePool(index, (current) => ({
                        ...current,
                        countries: e.target.value
                          .split(',')
                          .map((item) => item.trim().toUpperCase())
                          .filter(Boolean),
                      }))
                    }
                  />
                </ConfigFieldRow>

                <ConfigFieldRow
                  label={labelFromMeta(fields, FIELD_PATHS.type, locale, 'Provider type')}
                  description={descFromMeta(fields, FIELD_PATHS.type, locale)}
                >
                  <div className="grid grid-cols-2 gap-2">
                    {(['direct', 'api'] as const).map((type) => (
                      <Button
                        key={type}
                        type="button"
                        variant={provider.type === type ? 'default' : 'outline'}
                        onClick={() =>
                          updatePool(index, (current) => ({
                            ...current,
                            provider: { ...(current.provider ?? {}), type },
                          }))
                        }
                      >
                        {type}
                      </Button>
                    ))}
                  </div>
                </ConfigFieldRow>

                <ConfigFieldRow
                  label={labelFromMeta(fields, FIELD_PATHS.method, locale, 'HTTP method')}
                  description={descFromMeta(fields, FIELD_PATHS.method, locale)}
                >
                  <Input
                    value={provider.method ?? ''}
                    onChange={(e) =>
                      updatePool(index, (current) => ({
                        ...current,
                        provider: {
                          ...(current.provider ?? {}),
                          method: e.target.value.toUpperCase(),
                        },
                      }))
                    }
                  />
                </ConfigFieldRow>
              </div>

              {provider.type === 'direct' ? (
                <ConfigFieldRow
                  label={labelFromMeta(fields, FIELD_PATHS.value, locale, 'Proxy string')}
                  description={descFromMeta(fields, FIELD_PATHS.value, locale)}
                >
                  <SecretInput
                    value={provider.value ?? ''}
                    onChange={(e) =>
                      updatePool(index, (current) => ({
                        ...current,
                        provider: { ...(current.provider ?? {}), value: e.target.value },
                      }))
                    }
                  />
                </ConfigFieldRow>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <ConfigFieldRow
                    label={labelFromMeta(fields, FIELD_PATHS.url, locale, 'Provider API URL')}
                    description={descFromMeta(fields, FIELD_PATHS.url, locale)}
                  >
                    <Input
                      value={provider.url ?? ''}
                      onChange={(e) =>
                        updatePool(index, (current) => ({
                          ...current,
                          provider: { ...(current.provider ?? {}), url: e.target.value },
                        }))
                      }
                    />
                  </ConfigFieldRow>
                  <ConfigFieldRow
                    label={labelFromMeta(fields, FIELD_PATHS.query, locale, 'Query params')}
                    description={descFromMeta(fields, FIELD_PATHS.query, locale)}
                  >
                    <Textarea
                      rows={4}
                      value={queryValue}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setQueryDrafts((prev) => ({ ...prev, [index]: raw }));
                        try {
                          const obj = JSON.parse(raw);
                          if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                            const parsed = Object.fromEntries(
                              Object.entries(obj).map(([k, v]) => [k, String(v)]),
                            );
                            updatePool(index, (current) => ({
                              ...current,
                              provider: { ...(current.provider ?? {}), query: parsed },
                            }));
                          }
                        } catch {}
                      }}
                    />
                  </ConfigFieldRow>
                </div>
              )}
            </div>
          );
        })
      )}
    </ConfigSection>
  );
}
