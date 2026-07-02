import { Skeleton } from '@/components/ui/skeleton';

export function AdminShellSkeleton() {
  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="bg-sidebar border-sidebar-border hidden w-60 shrink-0 flex-col border-r p-3 md:flex">
        <div className="mb-4 space-y-2 border-b pb-4">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-lg" />
          ))}
        </div>
        <div className="mt-auto pt-3">
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6 md:p-8">
        <Skeleton className="mb-2 h-8 w-48" />
        <Skeleton className="mb-6 h-4 w-72" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </main>
    </div>
  );
}
