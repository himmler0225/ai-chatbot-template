import { NextResponse } from 'next/server';

export class AdminAuthError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function adminErrorResponse(err: unknown): NextResponse {
  if (err instanceof AdminAuthError) {
    return NextResponse.json({ success: false, error: err.message }, { status: err.status });
  }
  const message = err instanceof Error ? err.message : 'Internal server error';
  if (message.includes('Admin access required') || message.includes('Forbidden')) {
    return NextResponse.json({ success: false, error: message }, { status: 403 });
  }
  if (message.includes('authorization') || message.includes('token') || message.includes('Invalid')) {
    return NextResponse.json({ success: false, error: message }, { status: 401 });
  }
  console.error('[admin]', err);
  return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
}
