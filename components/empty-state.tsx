'use client';

import { MessageSquare } from 'lucide-react';
import { useI18n } from '@/hooks/use-i18n';

export function EmptyState() {
  const { t } = useI18n();

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="bg-muted mb-6 flex size-14 items-center justify-center rounded-full">
        <MessageSquare className="text-muted-foreground size-7" />
      </div>
      <h2 className="text-2xl font-medium tracking-tight">{t('chat.empty.title')}</h2>
      <p className="text-muted-foreground mt-2 max-w-sm text-sm">
        {t('chat.empty.description')}
      </p>
    </div>
  );
}
