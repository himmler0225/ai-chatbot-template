'use client';

import { cn } from '@/lib/utils';

export type AdminTab = {
  id: string;
  label: string;
};

export function AdminTabList({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: AdminTab[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div className={cn('border-b', className)}>
      <div className="scrollbar-thin -mb-px overflow-x-auto">
        <div className="inline-flex min-w-full flex-nowrap gap-1">
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              aria-selected={isActive}
              className={cn(
                'relative shrink-0 whitespace-nowrap rounded-t-md px-4 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-background text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          );
        })}
        </div>
      </div>
    </div>
  );
}
