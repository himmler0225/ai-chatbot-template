import axios, { type AxiosInstance } from 'axios';
import { resolveAiLayer } from '@/lib/server-config';

export async function getAiLayerClient(): Promise<AxiosInstance> {
  const { url, key } = await resolveAiLayer();
  return axios.create({
    baseURL: url,
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': key,
    },
    timeout: 30_000,
  });
}

type ApiRes<T> = { success: boolean; data?: T; error?: string };

export async function aiLayerRequest<T>(path: string): Promise<T> {
  const client = await getAiLayerClient();
  const res = await client.get<ApiRes<T>>(path);
  if (!res.data?.success) {
    throw new Error(res.data?.error ?? 'ai-layer request failed');
  }
  return res.data.data as T;
}
