import { createOpenAI } from '@ai-sdk/openai';
import { streamText, UIMessage, convertToModelMessages } from 'ai';
import { loadChatRuntimeConfig } from '@/lib/config/server';

export const maxDuration = 60;

export async function POST(req: Request) {
  const {
    messages,
    webSearch,
  }: {
    messages: UIMessage[];
    webSearch: boolean;
  } = await req.json();

  const runtime = await loadChatRuntimeConfig();
  const provider = runtime.activeProvider;

  if (!provider?.api_key || !provider.base_url || !provider.model) {
    return new Response(
      JSON.stringify({
        error: 'No active model configured. Set is_active: true on one provider in admin config.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const openaiProvider = createOpenAI({
    apiKey: provider.api_key,
    baseURL: provider.base_url,
  });

  const selectedModel =
    provider.id === 'openai'
      ? openaiProvider(provider.model)
      : openaiProvider.chat(provider.model as Parameters<typeof openaiProvider.chat>[0]);

  const result = streamText({
    model: selectedModel,
    messages: convertToModelMessages(messages),
    system: runtime.systemPrompt,
    ...(runtime.supportsWebSearch &&
      webSearch &&
      provider.id === 'openai' && {
        tools: {
          web_search_preview: openaiProvider.tools.webSearch({
            searchContextSize: 'high',
          }),
        },
      }),
  });

  return result.toUIMessageStreamResponse({
    sendSources: true,
    sendReasoning: true,
  });
}
