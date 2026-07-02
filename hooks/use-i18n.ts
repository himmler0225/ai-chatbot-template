'use client';

import { useCallback } from 'react';
import { translate, type Locale, type MessageKey } from '@/lib/i18n';
import { useLocaleStore } from '@/stores/localeStore';

export function useI18n() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) =>
      translate(locale, key, vars),
    [locale],
  );

  return { t, locale, setLocale };
}

export function getT(locale: Locale) {
  return (key: MessageKey, vars?: Record<string, string | number>) =>
    translate(locale, key, vars);
}
