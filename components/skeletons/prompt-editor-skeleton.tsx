import { Skeleton } from '@/components/ui/skeleton';

export function PromptEditorSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border shadow-sm">
      <Skeleton className="h-11 w-full rounded-none" />
      <div className="bg-muted/25 px-4 py-5 sm:px-6 sm:py-6">
        <div className="mx-auto max-w-3xl space-y-3 bg-background px-6 py-7 shadow-sm sm:px-9 sm:py-9">
          <Skeleton className="h-7 w-2/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </div>
    </div>
  );
}

export function AdminPromptsPageSkeleton() {
  return (
    <div className="space-y-8">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="space-y-4">
          <Skeleton className="h-5 w-32" />
          <PromptEditorSkeleton />
        </div>
      ))}
    </div>
  );
}
