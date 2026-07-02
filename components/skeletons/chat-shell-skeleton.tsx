import { Skeleton } from '@/components/ui/skeleton';

export function ChatShellSkeleton() {
  return (
    <div className="bg-background flex h-screen w-full overflow-hidden">
      <aside className="bg-sidebar border-sidebar-border hidden w-[260px] shrink-0 flex-col border-r p-2 md:flex">
        <Skeleton className="mb-3 h-10 w-full rounded-lg" />
        <div className="space-y-2 px-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-lg" />
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 items-center justify-between border-b px-4 md:h-14">
          <Skeleton className="h-8 w-8 rounded-md md:hidden" />
          <div className="hidden flex-1 md:block" />
          <div className="flex items-center gap-2">
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="size-9 rounded-md" />
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8">
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <Skeleton className="size-14 rounded-full" />
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="mb-4 h-28 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
