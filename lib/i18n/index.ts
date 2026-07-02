import { en, type MessageKey } from './en';
import { vi } from './vi';

export type Locale = 'en' | 'vi';

export const LOCALES: Locale[] = ['en', 'vi'];
export const DEFAULT_LOCALE: Locale = 'en';

const catalogs: Record<Locale, Record<MessageKey, string>> = { en, vi };

export function translate(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  let text = catalogs[locale][key] ?? catalogs.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{{${name}}}`, String(value));
    }
  }
  return text;
}

export function isLocale(value: string): value is Locale {
  return value === 'en' || value === 'vi';
}

export type { MessageKey };
