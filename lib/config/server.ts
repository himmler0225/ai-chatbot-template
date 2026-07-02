import { aiLayerRequest } from '@/lib/api/server';

export type ActiveProviderConfig = {
  id: string;
  api_key?: string;
  base_url?: string;
  model?: string;
  max_tokens?: number;
};

export type ChatRuntimeConfig = {
  activeProvider: ActiveProviderConfig | null;
  systemPrompt: string;
  supportsWebSearch: boolean;
};

export type PublicChatConfig = {
  supportsWebSearch: boolean;
};

const DEFAULT_SYSTEM_PROMPT =
  'You are a helpful assistant that can answer questions and help with tasks';

let cachedRuntime: { value: ChatRuntimeConfig; expiresAt: number } | null = null;
const CACHE_TTL_MS = 60_000;

export async function loadChatRuntimeConfig(): Promise<ChatRuntimeConfig> {
  const now = Date.now();
  if (cachedRuntime && cachedRuntime.expiresAt > now) {
    return cachedRuntime.value;
  }

  try {
    const data = await aiLayerRequest<ChatRuntimeConfig>('/ai/runtime/chat-config');
    const value: ChatRuntimeConfig = {
      activeProvider: data.activeProvider ?? null,
      systemPrompt: data.systemPrompt?.trim() || DEFAULT_SYSTEM_PROMPT,
      supportsWebSearch: Boolean(data.supportsWebSearch),
    };
    cachedRuntime = { value, expiresAt: now + CACHE_TTL_MS };
    return value;
  } catch {
    return {
      activeProvider: null,
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
      supportsWebSearch: false,
    };
  }
}

export function toPublicChatConfig(config: ChatRuntimeConfig): PublicChatConfig {
  return {
    supportsWebSearch: config.supportsWebSearch,
  };
}
