'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogIn, LogOut, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { AuthDialog } from '@/components/auth-dialog';
import { signOut } from '@/lib/auth/client';
import { useAuthStore } from '@/stores/authStore';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/hooks/use-i18n';

function displayName(email: string | null, fullName: string | null, fallback: string): string {
  if (fullName?.trim()) return fullName.trim();
  if (email) return email.split('@')[0] ?? fallback;
  return fallback;
}

function initials(email: string | null, fullName: string | null, fallback: string): string {
  const name = displayName(email, fullName, fallback);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function UserMenu() {
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const [authOpen, setAuthOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.id, user?.avatar_url]);
  const optimisticLogout = async () => {
    useAuthStore.setState({ user: null, loading: false, initialized: true });
    await signOut();
  };

  if (loading) {
    return <Skeleton className="size-9 rounded-full" />;
  }

  if (!user) {
    return (
      <>
        <Button variant="outline" size="sm" onClick={() => setAuthOpen(true)}>
          <LogIn />
          {t('auth.signIn')}
        </Button>
        <AuthDialog open={authOpen} onOpenChange={setAuthOpen} />
      </>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full">
            {user.avatar_url?.trim() && !avatarFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatar_url}
                alt=""
                className="size-9 rounded-full object-cover"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-full text-xs font-medium">
                {initials(user.email, user.full_name, t('auth.user'))}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col gap-1">
              <p className="text-sm leading-none font-medium">
                {displayName(user.email, user.full_name, t('auth.user'))}
              </p>
              {user.email ? (
                <p className="text-muted-foreground text-xs">{user.email}</p>
              ) : null}
              <p className="text-muted-foreground text-xs">
                {user.role === 'admin' ? t('auth.admin') : t('auth.account')}
              </p>
            </div>
          </DropdownMenuLabel>
          {user.role === 'admin' ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/admin">
                  <Settings />
                  {t('auth.admin')}
                </Link>
              </DropdownMenuItem>
            </>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => void optimisticLogout()}
          >
            <LogOut />
            {t('auth.signOut')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} />
    </>
  );
}
