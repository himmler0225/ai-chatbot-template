'use client';

import { useEffect, useState } from 'react';
import { ChatSidebar, ChatSidebarToggle } from '@/components/chat-sidebar';
import { ChatView } from '@/components/chat-view';
import { ThemeToggle } from '@/components/theme-toggle';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { UserMenu } from '@/components/user-menu';
import { ChatShellSkeleton } from '@/components/skeletons/chat-shell-skeleton';
import { getActiveSession, useChatSessionsStore } from '@/stores/chatSessionsStore';

import { useI18n } from '@/hooks/use-i18n';

export function ChatShell() {
  const { t } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const sessions = useChatSessionsStore((s) => s.sessions);
  const activeId = useChatSessionsStore((s) => s.activeId);
  const createSession = useChatSessionsStore((s) => s.createSession);

  useEffect(() => {
    const unsub = useChatSessionsStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
    if (useChatSessionsStore.persist.hasHydrated()) {
      setHydrated(true);
    }
    return unsub;
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get('auth_error');
    if (!error) return;

    if (error === 'oauth_missing_verifier') {
      setAuthError(t('chat.auth.oauthRetry'));
    } else {
      const reason = params.get('reason');
      setAuthError(reason ? decodeURIComponent(reason) : t('chat.auth.oauthFailed'));
    }

    const url = new URL(window.location.href);
    url.searchParams.delete('auth_error');
    url.searchParams.delete('reason');
    window.history.replaceState({}, '', url.toString());
  }, [t]);

  if (!hydrated) {
    return <ChatShellSkeleton />;
  }

  const activeSession = getActiveSession(sessions, activeId);

  return (
    <div className="bg-background flex h-screen w-full overflow-hidden">
      <ChatSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center justify-between border-b px-3 md:h-14 md:px-4">
          <div className="md:hidden">
            <ChatSidebarToggle
              open={sidebarOpen}
              onToggle={() => setSidebarOpen((v) => !v)}
              onNewChat={() => createSession()}
            />
          </div>
          <div className="hidden flex-1 md:block" />
          <div className="flex items-center gap-1">
            <LocaleSwitcher />
            <UserMenu />
            <ThemeToggle />
          </div>
        </header>

        <ChatView
          key={activeSession.id}
          sessionId={activeSession.id}
          initialMessages={activeSession.messages}
          authError={authError}
        />
      </div>
    </div>
  );
}
