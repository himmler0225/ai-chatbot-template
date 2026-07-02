import { createHmac, timingSafeEqual } from 'crypto';

const TTL_MS = 10 * 60 * 1000;

type OAuthStatePayload = {
  v: string;
  n: string;
  t: number;
};

function secret(): string {
  const key = process.env.API_GUARD_SECRET;
  if (!key) throw new Error('API_GUARD_SECRET is not configured');
  return key;
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function sealOAuthState(verifier: string, next: string): string {
  const body: OAuthStatePayload = { v: verifier, n: next, t: Date.now() };
  const payload = Buffer.from(JSON.stringify(body)).toString('base64url');
  const sig = sign(payload);
  return `${payload}.${sig}`;
}

export function openOAuthState(token: string): { verifier: string; next: string } | null {
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;

  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(payload);

  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }

  try {
    const body = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as OAuthStatePayload;
    if (!body?.v || typeof body.n !== 'string' || !body.t) return null;
    if (Date.now() - body.t > TTL_MS) return null;
    return { verifier: body.v, next: body.n || '/' };
  } catch {
    return null;
  }
}
