import type { NextRequest } from 'next/server';
import { getAccessToken, getAccessTokenFromCookies } from '@/lib/auth/cookies';
import { fetchAdminMe } from '@/lib/auth/server';
import type { AuthUser } from '@/lib/auth/session';
import { AdminAuthError } from '@/lib/admin/auth';

function assertAdminRole(profile: AuthUser): AuthUser {
  if (profile.role !== 'admin') {
    throw new AdminAuthError(403, 'Admin access required');
  }
  return profile;
}

export async function verifyAdminSession(): Promise<AuthUser | null> {
  const token = await getAccessTokenFromCookies();
  if (!token) return null;
  try {
    const profile = await fetchAdminMe(token);
    return profile.role === 'admin' ? profile : null;
  } catch {
    return null;
  }
}

export async function requireAdminFromRequest(req: NextRequest) {
  const token = getAccessToken(req);
  if (!token) throw new AdminAuthError(401, 'Missing authorization');
  try {
    const profile = assertAdminRole(await fetchAdminMe(token));
    return { profile, token };
  } catch (err) {
    if (err instanceof AdminAuthError) throw err;
    const message = err instanceof Error ? err.message : 'Admin access required';
    if (message.toLowerCase().includes('admin') || message.toLowerCase().includes('forbidden')) {
      throw new AdminAuthError(403, message);
    }
    throw new AdminAuthError(401, message);
  }
}
