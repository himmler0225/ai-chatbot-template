'use client';

import { useAdmin } from '@/hooks/use-admin';
import { AdminSidebar } from '@/components/admin/admin-sidebar';
import { AdminShellSkeleton } from '@/components/skeletons/admin-shell-skeleton';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { loading, denied } = useAdmin();

  if (loading || denied) {
    return <AdminShellSkeleton />;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar />
      <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
