'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type { UIMessage } from 'ai';

export type ChatSession = {
  id: string;
  title: string;
  updatedAt: number;
  messages: UIMessage[];
};

type ChatSessionsState = {
  sessions: ChatSession[];
  activeId: string;
  createSession: () => string;
  setActiveId: (id: string) => void;
  updateSessionMessages: (id: string, messages: UIMessage[]) => void;
  deleteSession: (id: string) => void;
  renameFromFirstMessage: (id: string, text: string) => void;
};

export const NEW_CHAT_TITLE = '__new_chat__';

function defaultTitle() {
  return NEW_CHAT_TITLE;
}

function createEmptySession(): ChatSession {
  return {
    id: nanoid(),
    title: defaultTitle(),
    updatedAt: Date.now(),
    messages: [],
  };
}

export const useChatSessionsStore = create<ChatSessionsState>()(
  persist(
    (set, get) => ({
      sessions: [createEmptySession()],
      activeId: '',

      createSession: () => {
        const session = createEmptySession();
        set((state) => ({
          sessions: [session, ...state.sessions],
          activeId: session.id,
        }));
        return session.id;
      },

      setActiveId: (id) => set({ activeId: id }),

      updateSessionMessages: (id, messages) => {
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === id
              ? { ...session, messages, updatedAt: Date.now() }
              : session,
          ),
        }));
      },

      deleteSession: (id) => {
        const { sessions, activeId } = get();
        const next = sessions.filter((s) => s.id !== id);
        if (next.length === 0) {
          const session = createEmptySession();
          set({ sessions: [session], activeId: session.id });
          return;
        }
        set({
          sessions: next,
          activeId: activeId === id ? next[0].id : activeId,
        });
      },

      renameFromFirstMessage: (id, text) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        const title = trimmed.length > 48 ? `${trimmed.slice(0, 48)}…` : trimmed;
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === id && session.title === defaultTitle()
              ? { ...session, title, updatedAt: Date.now() }
              : session,
          ),
        }));
      },
    }),
    {
      name: 'chat-sessions',
      partialize: (state) => ({
        sessions: state.sessions,
        activeId: state.activeId,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (!state.sessions.length) {
          const session = createEmptySession();
          state.sessions = [session];
          state.activeId = session.id;
          return;
        }
        if (!state.activeId || !state.sessions.some((s) => s.id === state.activeId)) {
          state.activeId = state.sessions[0].id;
        }
      },
    },
  ),
);

export function getActiveSession(
  sessions: ChatSession[],
  activeId: string,
): ChatSession {
  return sessions.find((s) => s.id === activeId) ?? sessions[0] ?? createEmptySession();
}
