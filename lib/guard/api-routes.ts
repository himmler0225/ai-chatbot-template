export const ALLOWED_API_PREFIXES = [
  '/api/admin',
  '/api/auth',
  '/api/chat',
  '/api/config',
] as const;

export const ALLOWED_PAGE_PATHS = new Set(['/']);

export const ALLOWED_PAGE_PREFIXES = ['/auth', '/admin'] as const;

export const CLIENT_HEADER = 'x-rm-client';
export const CLIENT_HEADER_VALUE = '1';

export function isAllowedApiPath(pathname: string): boolean {
  return ALLOWED_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isAllowedPagePath(pathname: string): boolean {
  if (ALLOWED_PAGE_PATHS.has(pathname)) return true;
  return ALLOWED_PAGE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
