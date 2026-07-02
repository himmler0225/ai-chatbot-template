'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ConfigFieldRow, ConfigSection } from '@/components/admin/config-section';
import { SecretInput } from '@/components/admin/secret-input';
import type { ConfigFieldMeta } from '@/lib/admin/config-meta';
import { pickLocalized } from '@/lib/admin/config-meta';
import { MODEL_PROVIDER_ID_SANITIZE_REGEX } from '@/lib/admin/constants/models';
import { parseJson, stringifyJson } from '@/lib/admin/config-form';
import { useI18n } from '@/hooks/use-i18n';

type ProviderConfig = {
  is_active?: boolean;
  api_key?: string;
  base_url?: string;
  model?: string;
  max_tokens?: number;
  tool_model?: string;
  tool_max_tokens?: number;
};

const PROVIDER_FIELDS: Array<{ key: keyof ProviderConfig; type: 'string' | 'number' | 'secret' }> = [
  { key: 'base_url', type: 'string' },
  { key: 'api_key', type: 'secret' },
  { key: 'model', type: 'string' },
  { key: 'max_tokens', type: 'number' },
  { key: 'tool_model', type: 'string' },
  { key: 'tool_max_tokens', type: 'number' },
];

function makeUniqueId(base: string, existing: Set<string>, previous?: string): string {
  const normalized = base
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(MODEL_PROVIDER_ID_SANITIZE_REGEX, '');
  const safe = normalized || 'provider';
  if ((!previous || safe !== previous) && !existing.has(safe)) return safe;
  let n = 2;
  while (existing.has(`${safe}_${n}`)) n += 1;
  return `${safe}_${n}`;
}

function fieldLabel(field: keyof ProviderConfig, fields: ConfigFieldMeta[], locale: 'en' | 'vi'): string {
  const meta = fields.find((item) => item.path.endsWith(`.${field}`));
  return pickLocalized(locale, meta?.label, String(field));
}

function fieldDescription(
  field: keyof ProviderConfig,
  fields: ConfigFieldMeta[],
  locale: 'en' | 'vi',
): string {
  const meta = fields.find((item) => item.path.endsWith(`.${field}`));
  return pickLocalized(locale, meta?.description);
}

export function ModelsConfigEditor({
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
  const data = parseJson<Record<string, ProviderConfig>>(value, {});
  const providers = Object.entries(data);

  const patch = (next: Record<string, ProviderConfig>) => onChange(stringifyJson(next));

  const addProvider = () => {
    const ids = new Set(Object.keys(data));
    const id = makeUniqueId('provider', ids);
    patch({
      ...data,
      [id]: {
        is_active: providers.length === 0,
        base_url: '',
        api_key: '',
        model: '',
        max_tokens: 4096,
        tool_model: '',
        tool_max_tokens: 2048,
      },
    });
  };

  const removeProvider = (id: string) => {
    const next = { ...data };
    delete next[id];
    patch(next);
  };

  const renameProvider = (from: string, toRaw: string) => {
    const ids = new Set(Object.keys(data));
    ids.delete(from);
    const to = makeUniqueId(toRaw, ids, from);
    if (to === from) return;
    const next = { ...data, [to]: data[from] };
    delete next[from];
    patch(next);
  };

  const setActive = (id: string) => {
    const next: Record<string, ProviderConfig> = {};
    for (const [providerId, cfg] of providers) {
      next[providerId] = { ...cfg, is_active: providerId === id };
    }
    patch(next);
  };

  const setField = (id: string, field: keyof ProviderConfig, raw: string) => {
    const current = data[id] ?? {};
    const valueForField =
      PROVIDER_FIELDS.find((f) => f.key === field)?.type === 'number'
        ? raw.trim()
          ? Number(raw)
          : undefined
        : raw;

    patch({
      ...data,
      [id]: {
        ...current,
        [field]: valueForField,
      },
    });
  };

  return (
    <ConfigSection
      title={title}
      description={pickLocalized(locale, fields.find((f) => f.path === '<provider>')?.description)}
    >
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={addProvider}>
          <Plus className="size-4" />
          {t('admin.models.addProvider')}
        </Button>
      </div>

      {providers.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('admin.models.empty')}</p>
      ) : (
        providers.map(([id, cfg]) => (
          <div key={id} className="space-y-4 rounded-lg border p-4">
            <div className="flex items-center gap-3">
              <Input
                value={id}
                onChange={(e) => renameProvider(id, e.target.value)}
                placeholder={t('admin.models.providerId')}
              />
              <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                <input
                  type="radio"
                  name="active-provider"
                  checked={Boolean(cfg.is_active)}
                  onChange={() => setActive(id)}
                />
                {t('admin.models.active')}
              </label>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => removeProvider(id)}
                aria-label={t('admin.models.removeProvider')}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {PROVIDER_FIELDS.map(({ key, type }) => (
                <ConfigFieldRow
                  key={`${id}-${key}`}
                  label={fieldLabel(key, fields, locale)}
                  description={fieldDescription(key, fields, locale)}
                >
                  {type === 'secret' ? (
                    <SecretInput
                      value={cfg[key] == null ? '' : String(cfg[key])}
                      onChange={(e) => setField(id, key, e.target.value)}
                    />
                  ) : (
                    <Input
                      type={type === 'number' ? 'number' : 'text'}
                      min={type === 'number' ? 1 : undefined}
                      value={cfg[key] == null ? '' : String(cfg[key])}
                      onChange={(e) => setField(id, key, e.target.value)}
                    />
                  )}
                </ConfigFieldRow>
              ))}
            </div>
          </div>
        ))
      )}
    </ConfigSection>
  );
}
