'use client';

import { useI18n } from '@/hooks/use-i18n';
import type { Locale } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const OPTIONS: Locale[] = ['en', 'vi'];

export function LocaleSwitcher() {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      className="flex items-center rounded-md border p-0.5"
      role="group"
      aria-label={t('locale.label')}
    >
      {OPTIONS.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLocale(code)}
          className={cn(
            'rounded px-2 py-1 text-xs font-medium transition-colors',
            locale === code
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
