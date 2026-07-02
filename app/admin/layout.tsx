import { redirect } from 'next/navigation';
import { verifyAdminSession } from '@/lib/admin/require-admin';
import { AdminQueryProvider } from '@/components/admin/query-provider';
import { AdminShell } from '@/components/admin/admin-shell';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await verifyAdminSession();
  if (!profile) {
    redirect('/');
  }

  return (
    <AdminQueryProvider>
      <AdminShell>{children}</AdminShell>
    </AdminQueryProvider>
  );
}
