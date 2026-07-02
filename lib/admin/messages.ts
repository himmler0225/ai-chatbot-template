import { translate, type MessageKey } from '@/lib/i18n';
import { useLocaleStore } from '@/stores/localeStore';

export function adminT(key: string, opts?: Record<string, string>): string {
  const locale = useLocaleStore.getState().locale;
  return translate(locale, key as MessageKey, opts);
}
