import { CLIENT_HEADER, CLIENT_HEADER_VALUE } from '@/lib/guard/api-routes';

export function clientGuardHeaders(): Record<string, string> {
  return { [CLIENT_HEADER]: CLIENT_HEADER_VALUE };
}
