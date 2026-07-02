import type { AxiosRequestConfig } from 'axios';
import { getAiLayerClient } from '@/lib/api/server';
import type { AuthSession, AuthUser } from '@/lib/auth/session';

type ApiRes<T> = { success: boolean; data?: T; error?: string };

export async function aiLayerAuthRequest<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    token?: string | null;
    json?: unknown;
  },
): Promise<T> {
  try {
    const client = await getAiLayerClient();
    const config: AxiosRequestConfig = {
      method: options?.method ?? 'GET',
      url: `/ai/auth${path}`,
      headers: options?.token ? { Authorization: `Bearer ${options.token}` } : undefined,
      data: options?.json,
    };
    const res = await client.request<ApiRes<T>>(config);
    if (!res.data?.success) {
      throw new Error(res.data?.error ?? 'Auth request failed');
    }
    return res.data.data as T;
  } catch (err) {
    const ax = err as { code?: string };
    if (ax?.code === 'ECONNREFUSED') {
      throw new Error('ai-layer is not running — start it on AI_LAYER_URL (port 8001)');
    }
    throw err instanceof Error ? err : new Error('Auth request failed');
  }
}

export async function signInEmail(email: string, password: string): Promise<AuthSession> {
  return aiLayerAuthRequest<AuthSession>('/signin', {
    method: 'POST',
    json: { email, password },
  });
}

export async function signUpEmail(
  email: string,
  password: string,
  full_name?: string,
): Promise<{ user: AuthUser; session: AuthSession | null }> {
  return aiLayerAuthRequest('/signup', {
    method: 'POST',
    json: { email, password, full_name },
  });
}

export async function exchangeOAuthCode(
  code: string,
  code_verifier: string,
  redirect_uri?: string,
): Promise<AuthSession> {
  return aiLayerAuthRequest<AuthSession>('/oauth/callback', {
    method: 'POST',
    json: { code, code_verifier, redirect_uri },
  });
}

export async function startOAuth(
  provider: string,
  redirect_to: string,
  code_challenge: string,
): Promise<{ url: string }> {
  return aiLayerAuthRequest<{ url: string }>('/oauth/start', {
    method: 'POST',
    json: { provider, redirect_to, code_challenge },
  });
}

export async function fetchMe(token: string): Promise<AuthUser> {
  return aiLayerAuthRequest<AuthUser>('/me', { token });
}

export async function fetchAdminMe(token: string): Promise<AuthUser> {
  return aiLayerAuthRequest<AuthUser>('/admin/me', { token });
}

export async function proxyAdmin<T>(
  path: string,
  token: string,
  options?: { method?: 'GET' | 'PATCH' | 'POST'; json?: unknown },
): Promise<T> {
  return aiLayerAuthRequest<T>(`/admin${path}`, {
    method: options?.method,
    token,
    json: options?.json,
  });
}
