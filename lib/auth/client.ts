import { clientGuardHeaders } from '@/lib/guard/client-headers';
import {
  AUTH_CHANGE_EVENT,
  AUTH_COOKIE,
  AUTH_OAUTH_RETURN_KEY,
  notifyAuthChange,
  type AuthUser,
} from '@/lib/auth/session';

type ApiRes<T> = { success: boolean; data?: T; error?: string };

function parseUserHintCookie(): AuthUser | null {
  if (typeof document === 'undefined') return null;
  const cookie = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${AUTH_COOKIE.userHint}=`));

  if (!cookie) return null;
  try {
    const raw = decodeURIComponent(cookie.split('=').slice(1).join('='));
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (!parsed?.id) return null;
    return {
      id: parsed.id,
      email: parsed.email ?? null,
      full_name: parsed.full_name ?? null,
      avatar_url: parsed.avatar_url ?? null,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

async function authFetch<T>(
  path: string,
  init?: RequestInit & { json?: unknown },
): Promise<T> {
  const headers: Record<string, string> = {
    ...clientGuardHeaders(),
    ...(init?.json ? { 'Content-Type': 'application/json' } : {}),
    ...(init?.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`/api/auth${path}`, {
    ...init,
    credentials: 'include',
    headers,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });

  const data = (await res.json().catch(() => ({}))) as ApiRes<T>;
  if (!res.ok) throw new Error(data?.error ?? `Auth failed (${res.status})`);
  return data.data as T;
}

export async function signInWithEmail(email: string, password: string) {
  try {
    await authFetch('/signin', { method: 'POST', json: { email, password } });
    notifyAuthChange();
    return { error: null };
  } catch (e) {
    return { error: { message: e instanceof Error ? e.message : 'Sign in failed' } };
  }
}

export async function signUpWithEmail(email: string, password: string, name?: string) {
  try {
    const data = await authFetch<{ user: AuthUser; session: unknown }>('/signup', {
      method: 'POST',
      json: { email, password, full_name: name },
    });
    if (data.session) notifyAuthChange();
    return { error: null, data: { session: data.session, user: data.user } };
  } catch (e) {
    return { error: { message: e instanceof Error ? e.message : 'Sign up failed' } };
  }
}

export async function signInWithGoogle(redirectPath = '/') {
  const data = await authFetch<{ url: string }>('/oauth/google', {
    method: 'POST',
    json: { next: redirectPath },
  });
  markOAuthReturnPending();
  window.location.href = data.url;
}

export async function signOut() {
  await authFetch('/signout', { method: 'POST' }).catch(() => undefined);
  notifyAuthChange();
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    return await authFetch<AuthUser>('/me');
  } catch {
    return null;
  }
}

export function getUserHint(): AuthUser | null {
  return parseUserHintCookie();
}

export function markOAuthReturnPending(): void {
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(AUTH_OAUTH_RETURN_KEY, '1');
  }
}

export function consumeOAuthReturnPending(): boolean {
  if (typeof window === 'undefined') return false;
  const pending = sessionStorage.getItem(AUTH_OAUTH_RETURN_KEY) === '1';
  if (pending) sessionStorage.removeItem(AUTH_OAUTH_RETURN_KEY);
  return pending;
}

let refreshInFlight: Promise<AuthUser | null> | null = null;

export async function refreshAuthUser(): Promise<AuthUser | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = getCurrentUser().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

export function onAuthChange(cb: () => void): () => void {
  window.addEventListener(AUTH_CHANGE_EVENT, cb);
  return () => window.removeEventListener(AUTH_CHANGE_EVENT, cb);
}
