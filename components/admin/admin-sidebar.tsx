'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  MessageSquareText,
  Settings,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { useI18n } from '@/hooks/use-i18n';
import type { MessageKey } from '@/lib/i18n';

const NAV: Array<{
  href: string;
  labelKey: MessageKey;
  icon: typeof LayoutDashboard;
  exact: boolean;
}> = [
  { href: '/admin', labelKey: 'admin.nav.overview', icon: LayoutDashboard, exact: true },
  { href: '/admin/prompts', labelKey: 'admin.nav.prompts', icon: MessageSquareText, exact: false },
  { href: '/admin/config', labelKey: 'admin.nav.config', icon: Settings, exact: false },
  { href: '/admin/users', labelKey: 'admin.nav.users', icon: Users, exact: false },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <aside className="bg-sidebar text-sidebar-foreground border-sidebar-border hidden h-full w-64 shrink-0 flex-col border-r md:flex">
      <div className="border-sidebar-border bg-sidebar/70 border-b px-4 py-4 backdrop-blur">
        <p className="text-sm font-semibold tracking-wide uppercase">{t('admin.title')}</p>
        <p className="text-muted-foreground mt-0.5 text-xs">{t('admin.subtitle')}</p>
      </div>
      <ScrollArea className="flex-1 p-3">
        <nav className="space-y-1.5">
          {NAV.map(({ href, labelKey, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors',
                  active
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60',
                )}
              >
                <Icon className="size-4" />
                {t(labelKey)}
              </Link>
            );
          })}
        </nav>
      </ScrollArea>
      <div className="border-sidebar-border space-y-2 border-t p-3">
        <div className="flex justify-center py-0.5">
          <LocaleSwitcher />
        </div>
        <Button variant="outline" size="sm" className="w-full rounded-lg" asChild>
          <Link href="/">{t('admin.backToChat')}</Link>
        </Button>
      </div>
    </aside>
  );
}
