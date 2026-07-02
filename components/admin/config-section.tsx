import { cn } from '@/lib/utils';

export function ConfigSection({
  title,
  description,
  children,
  className,
}: {
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'bg-card/40 space-y-5 rounded-xl border p-5 shadow-sm sm:p-6',
        className,
      )}
    >
      <div className={cn('space-y-4', title && 'space-y-5')}>
        {title ? (
          <div className="space-y-1 border-b pb-4">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {description ? (
              <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
            ) : null}
          </div>
        ) : null}
        <div className="space-y-4">{children}</div>
      </div>
    </section>
  );
}

export function ConfigFieldRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background space-y-2.5 rounded-lg border px-4 py-3.5">
      <div className="space-y-1">
        <p className="text-sm font-medium">{label}</p>
        {description ? (
          <p className="text-muted-foreground text-xs leading-relaxed">{description}</p>
        ) : null}
      </div>
      {children}
    </div>
  );
}
