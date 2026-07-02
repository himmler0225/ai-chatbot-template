'use client';

import {
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  SquarePen,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { NEW_CHAT_TITLE, useChatSessionsStore } from '@/stores/chatSessionsStore';
import { useI18n } from '@/hooks/use-i18n';
import type { MessageKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type Props = {
  open: boolean;
  onClose: () => void;
};

function sessionTitle(
  title: string,
  t: (key: MessageKey, vars?: Record<string, string | number>) => string,
) {
  return title === NEW_CHAT_TITLE ? t('chat.newChat') : title;
}

export function ChatSidebar({ open, onClose }: Props) {
  const { t } = useI18n();
  const sessions = useChatSessionsStore((s) => s.sessions);
  const activeId = useChatSessionsStore((s) => s.activeId);
  const createSession = useChatSessionsStore((s) => s.createSession);
  const setActiveId = useChatSessionsStore((s) => s.setActiveId);
  const deleteSession = useChatSessionsStore((s) => s.deleteSession);

  const handleNewChat = () => {
    createSession();
    onClose();
  };

  const handleSelect = (id: string) => {
    setActiveId(id);
    onClose();
  };

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label={t('chat.closeSidebar')}
          className="bg-black/40 fixed inset-0 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'bg-sidebar text-sidebar-foreground border-sidebar-border z-50 flex h-full w-[260px] shrink-0 flex-col border-r transition-transform duration-200',
          'fixed inset-y-0 left-0 md:static',
          open ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        )}
      >
        <div className="flex items-center gap-2 p-2">
          <Button
            variant="ghost"
            className="h-10 flex-1 justify-start gap-2 px-3 font-normal hover:bg-sidebar-accent"
            onClick={handleNewChat}
          >
            <SquarePen className="size-4" />
            {t('chat.newChat')}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground hover:bg-sidebar-accent md:hidden"
            onClick={onClose}
            aria-label={t('chat.closeSidebar')}
          >
            <PanelLeftClose className="size-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1 px-2">
          <div className="space-y-0.5 pb-2">
            {sessions.map((session) => {
              const isActive = session.id === activeId;
              return (
                <div key={session.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => handleSelect(session.id)}
                    className={cn(
                      'w-full rounded-lg px-3 py-2.5 pr-9 text-left text-sm leading-snug transition-colors',
                      isActive
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60',
                    )}
                  >
                    <span className="line-clamp-2">{sessionTitle(session.title, t)}</span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-1/2 right-1 -translate-y-1/2 opacity-0 group-hover:opacity-100 hover:bg-sidebar-accent"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(session.id);
                    }}
                    aria-label={t('chat.deleteChat')}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </aside>
    </>
  );
}

export function ChatSidebarToggle({
  open,
  onToggle,
  onNewChat,
}: {
  open: boolean;
  onToggle: () => void;
  onNewChat: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="flex items-center gap-1 px-2 py-2 md:px-3">
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0"
        onClick={onToggle}
        aria-label={open ? t('chat.closeSidebar') : t('chat.openSidebar')}
      >
        {open ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 md:hidden"
        onClick={onNewChat}
        aria-label={t('chat.newChat')}
      >
        <Plus className="size-5" />
      </Button>
      <div className="flex-1 text-center text-sm font-medium md:hidden">{t('chat.title')}</div>
      <div className="size-9 md:hidden" />
    </div>
  );
}
