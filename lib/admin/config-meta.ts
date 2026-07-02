import type { Locale } from '@/lib/i18n';

export type LocalizedString = {
  en?: string;
  vi?: string;
};

export type ConfigFieldMeta = {
  path: string;
  type: string;
  label?: LocalizedString;
  description?: LocalizedString;
};

export type ConfigItemMeta = {
  label?: LocalizedString | null;
  fields?: ConfigFieldMeta[] | null;
};

export type ConfigBundleMeta = {
  jsonKeys?: string[];
  longTextKeys?: string[];
  secretKeys?: string[];
  updatedAt?: Record<string, string>;
  items?: Record<string, ConfigItemMeta>;
};

const FORM_FIELD_TYPES = new Set(['number', 'string', 'secret', 'boolean', 'richtext']);

export function pickLocalized(
  locale: Locale,
  value: LocalizedString | string | null | undefined,
  fallback = '',
): string {
  if (!value) return fallback;
  if (typeof value === 'string') return value;
  return value[locale] ?? value.en ?? value.vi ?? fallback;
}

export function isRenderableFormField(field: ConfigFieldMeta): boolean {
  if (!FORM_FIELD_TYPES.has(field.type)) return false;
  const path = field.path;
  if (path.includes('<') || path.includes('[') || path.includes('*')) return false;
  return true;
}

export function getFormFields(fields: ConfigFieldMeta[] | null | undefined): ConfigFieldMeta[] {
  return (fields ?? []).filter(isRenderableFormField);
}

export function getRichTextFields(fields: ConfigFieldMeta[] | null | undefined): ConfigFieldMeta[] {
  return getFormFields(fields).filter((field) => field.type === 'richtext');
}

export function getScalarFields(fields: ConfigFieldMeta[] | null | undefined): ConfigFieldMeta[] {
  return getFormFields(fields).filter((field) => field.type !== 'richtext');
}
