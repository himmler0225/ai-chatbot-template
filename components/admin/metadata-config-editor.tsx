'use client';

import { useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { PromptRichEditor } from '@/components/admin/prompt-rich-editor';
import { SecretInput } from '@/components/admin/secret-input';
import { ConfigFieldRow, ConfigSection } from '@/components/admin/config-section';
import {
  getRichTextFields,
  getScalarFields,
  pickLocalized,
  type ConfigFieldMeta,
} from '@/lib/admin/config-meta';
import { getByPath, setByPath } from '@/lib/admin/config-path';
import { parseJson, stringifyJson } from '@/lib/admin/config-form';
import { useI18n } from '@/hooks/use-i18n';

function coerceValue(type: string, raw: string): unknown {
  if (type === 'number') {
    if (!raw.trim()) return undefined;
    const num = Number(raw);
    return Number.isFinite(num) ? num : undefined;
  }
  return raw;
}

export function MetadataScalarEditor({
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
  const { locale } = useI18n();
  const formFields = useMemo(() => getScalarFields(fields), [fields]);
  const data = useMemo(() => parseJson<Record<string, unknown>>(value, {}), [value]);

  const patch = (path: string, type: string, nextValue: unknown) => {
    const next = structuredClone(data) as Record<string, unknown>;
    setByPath(next, path, nextValue);
    onChange(stringifyJson(next));
  };

  if (!formFields.length) return null;

  return (
    <ConfigSection title={title}>
      {formFields.map((field) => {
        const label = pickLocalized(locale, field.label, field.path);
        const description = pickLocalized(locale, field.description);
        const current = getByPath(data, field.path);

        if (field.type === 'boolean') {
          return (
            <ConfigFieldRow key={field.path} label={label} description={description}>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(current)}
                  onChange={(e) => patch(field.path, field.type, e.target.checked)}
                />
              </label>
            </ConfigFieldRow>
          );
        }

        const inputType = field.type === 'number' ? 'number' : 'text';

        return (
          <ConfigFieldRow key={field.path} label={label} description={description}>
            {field.type === 'secret' ? (
              <SecretInput
                value={current == null ? '' : String(current)}
                onChange={(e) =>
                  patch(
                    field.path,
                    field.type,
                    coerceValue(field.type, e.target.value),
                  )
                }
              />
            ) : (
              <Input
                type={inputType}
                min={field.type === 'number' ? 0 : undefined}
                value={
                  current == null
                    ? ''
                    : field.type === 'number'
                      ? String(current)
                      : String(current)
                }
                onChange={(e) =>
                  patch(
                    field.path,
                    field.type,
                    coerceValue(field.type, e.target.value),
                  )
                }
              />
            )}
          </ConfigFieldRow>
        );
      })}
    </ConfigSection>
  );
}

export function MetadataRichTextEditor({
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
  const { locale } = useI18n();
  const formFields = useMemo(() => getRichTextFields(fields), [fields]);
  const data = useMemo(() => parseJson<Record<string, unknown>>(value, {}), [value]);

  const patch = (path: string, html: string) => {
    const next = structuredClone(data) as Record<string, unknown>;
    setByPath(next, path, html);
    onChange(stringifyJson(next));
  };

  if (!formFields.length) return null;

  return (
    <ConfigSection title={title}>
      {formFields.map((field) => {
        const label = pickLocalized(locale, field.label, field.path);
        const description = pickLocalized(locale, field.description);
        const current = getByPath(data, field.path);

        return (
          <ConfigFieldRow key={field.path} label={label} description={description}>
            <PromptRichEditor
              value={typeof current === 'string' ? current : ''}
              onChange={(html) => patch(field.path, html)}
            />
          </ConfigFieldRow>
        );
      })}
    </ConfigSection>
  );
}
