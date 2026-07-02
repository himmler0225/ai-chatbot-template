import { create } from 'zustand';
import {
  getUserHint,
  onAuthChange,
  refreshAuthUser,
} from '@/lib/auth/client';
import type { AuthUser } from '@/lib/auth/session';

type AuthState = {
  user: AuthUser | null;
  loading: boolean;
  initialized: boolean;
};

export const useAuthStore = create<AuthState>(() => ({
  user: typeof window !== 'undefined' ? getUserHint() : null,
  loading: typeof window !== 'undefined' ? !getUserHint() : true,
  initialized: false,
}));

let initStarted = false;

async function loadAuthUser() {
  const refreshed = await refreshAuthUser();
  if (refreshed) {
    useAuthStore.setState({ user: refreshed, loading: false, initialized: true });
    return;
  }

  const hint = getUserHint();
  useAuthStore.setState({
    user: hint ?? null,
    loading: false,
    initialized: true,
  });
}

export function initAuthStore() {
  if (initStarted || typeof window === 'undefined') return;
  initStarted = true;

  const hint = getUserHint();
  useAuthStore.setState({ user: hint, loading: !hint, initialized: false });

  void loadAuthUser();
  onAuthChange(() => void loadAuthUser());
}
