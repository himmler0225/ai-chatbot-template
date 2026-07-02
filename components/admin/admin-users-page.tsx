'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch } from '@/lib/admin/client';
import { USER_ROLES, type UserRole } from '@/lib/admin/config-keys';
import { AdminPageLayout } from '@/components/admin/admin-page-layout';
import { useAdmin } from '@/hooks/use-admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AdminUsersSkeleton } from '@/components/skeletons/admin-page-skeletons';
import { useI18n } from '@/hooks/use-i18n';
import type { MessageKey } from '@/lib/i18n';
import { useState } from 'react';

type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  created_at: string;
};

type UsersRes = { success: boolean; data: Profile[] };

const ROLE_KEYS: Record<UserRole, MessageKey> = {
  user: 'admin.role.user',
  admin: 'admin.role.admin',
};

export function AdminUsersPage() {
  const { t } = useI18n();
  const { profile: me } = useAdmin();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => adminFetch<UsersRes>('/api/admin/users'),
  });

  const updateRole = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) =>
      adminFetch('/api/admin/users', { method: 'PATCH', json: { userId, role } }),
    onSuccess: () => {
      setError(null);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const users = data?.data ?? [];

  return (
    <AdminPageLayout
      title={t('admin.users.title')}
      description={t('admin.users.description')}
    >
      {error ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card className="overflow-hidden">
        <CardHeader className="border-b">
          <CardTitle className="text-base">{t('admin.users.count', { count: users.length })}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4">
              <AdminUsersSkeleton />
            </div>
          ) : users.length === 0 ? (
            <p className="text-muted-foreground p-4 text-sm">{t('admin.users.empty')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr className="border-b">
                    <th className="px-4 py-2.5 text-left font-medium">{t('admin.users.table.user')}</th>
                    <th className="px-4 py-2.5 text-left font-medium">{t('admin.users.table.email')}</th>
                    <th className="px-4 py-2.5 text-right font-medium">{t('admin.users.table.role')}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b last:border-0">
                      <td className="px-4 py-2.5 font-medium">{user.full_name ?? user.id}</td>
                      <td className="text-muted-foreground max-w-[320px] truncate px-4 py-2.5">
                        {user.email ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex">
                          <Select
                            value={user.role}
                            disabled={updateRole.isPending}
                            onValueChange={(role) =>
                              updateRole.mutate({ userId: user.id, role: role as UserRole })
                            }
                          >
                            <SelectTrigger className="w-36">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {USER_ROLES.map((role) => (
                                <SelectItem
                                  key={role}
                                  value={role}
                                  disabled={user.id === me?.id && role !== 'admin'}
                                >
                                  {t(ROLE_KEYS[role])}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </AdminPageLayout>
  );
}
