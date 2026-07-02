export const AUTH_COOKIE = {
  access: 'kira_access_token',
  refresh: 'kira_refresh_token',
  oauthVerifier: 'kira_oauth_verifier',
  userHint: 'kira_user_hint',
} as const;

export type AuthUser = {
  id: string;
  email: string | null;
  full_name: string | null;
  role?: string;
  avatar_url?: string | null;
};

export type AuthSession = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  user: AuthUser;
};

export const AUTH_CHANGE_EVENT = 'kira-auth-change';
export const AUTH_OAUTH_RETURN_KEY = 'kira_oauth_return';

export function notifyAuthChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}
