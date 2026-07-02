'use client';

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation';
import {
  Message,
  MessageContent,
  MessageResponse,
  MessageActions,
  MessageAction,
} from '@/components/ai-elements/message';
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputButton,
  PromptInputHeader,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputTools,
} from '@/components/ai-elements/prompt-input';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { CopyIcon, GlobeIcon, RefreshCcwIcon } from 'lucide-react';
import {
  Source,
  Sources,
  SourcesContent,
  SourcesTrigger,
} from '@/components/ai-elements/sources';
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from '@/components/ai-elements/reasoning';
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from '@/components/ai-elements/tool';
import { Loader } from '@/components/ai-elements/loader';
import { EmptyState } from '@/components/empty-state';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { clientGuardHeaders } from '@/lib/guard/client-headers';
import { consumeOAuthReturnPending, refreshAuthUser } from '@/lib/auth/client';
import { useChatSessionsStore } from '@/stores/chatSessionsStore';
import { useI18n } from '@/hooks/use-i18n';

type Props = {
  sessionId: string;
  initialMessages: import('ai').UIMessage[];
  authError: string | null;
};

export function ChatView({ sessionId, initialMessages, authError }: Props) {
  const { t } = useI18n();
  const [input, setInput] = useState('');
  const [webSearch, setWebSearch] = useState(false);
  const [supportsWebSearch, setSupportsWebSearch] = useState(false);

  const updateSessionMessages = useChatSessionsStore((s) => s.updateSessionMessages);
  const renameFromFirstMessage = useChatSessionsStore((s) => s.renameFromFirstMessage);
  const skipNextPersist = useRef(false);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
        headers: clientGuardHeaders(),
      }),
    [],
  );

  const { messages, sendMessage, status, regenerate, setMessages } = useChat({
    id: sessionId,
    messages: initialMessages,
    transport,
  });

  useEffect(() => {
    skipNextPersist.current = true;
    setMessages(initialMessages);
  }, [sessionId, initialMessages, setMessages]);

  useEffect(() => {
    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }
    updateSessionMessages(sessionId, messages);
  }, [messages, sessionId, updateSessionMessages]);

  useEffect(() => {
    fetch('/api/config', { headers: clientGuardHeaders() })
      .then((res) => res.json())
      .then((body: { success?: boolean; data?: { supportsWebSearch?: boolean } }) => {
        if (body.success && body.data) {
          setSupportsWebSearch(Boolean(body.data.supportsWebSearch));
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (consumeOAuthReturnPending()) {
      void refreshAuthUser();
    }
  }, []);

  const handleSubmit = (message: PromptInputMessage) => {
    const hasText = Boolean(message.text);
    const hasAttachments = Boolean(message.files?.length);

    if (!(hasText || hasAttachments)) {
      return;
    }

    if (message.text?.trim()) {
      renameFromFirstMessage(sessionId, message.text);
    }

    sendMessage(
      {
        text: message.text || t('chat.sentWithAttachments'),
        files: message.files,
      },
      {
        body: {
          webSearch: supportsWebSearch ? webSearch : false,
        },
      },
    );
    setInput('');
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {authError && (
        <Alert variant="destructive" className="mx-auto mt-3 w-full max-w-3xl shrink-0 px-4">
          <AlertDescription>{authError}</AlertDescription>
        </Alert>
      )}

      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl px-4">
          {messages.length === 0 && status !== 'submitted' && <EmptyState />}
          {messages.map((message) => (
            <div key={message.id}>
              {message.role === 'assistant' &&
                message.parts.filter((part) => part.type === 'source-url').length > 0 && (
                  <Sources>
                    <SourcesTrigger
                      count={
                        message.parts.filter((part) => part.type === 'source-url').length
                      }
                    />
                    {message.parts
                      .filter((part) => part.type === 'source-url')
                      .map((part, i) => (
                        <SourcesContent key={`${message.id}-${i}`}>
                          <Source href={part.url} title={part.url} />
                        </SourcesContent>
                      ))}
                  </Sources>
                )}
              {message.parts.map((part, i) => {
                switch (part.type) {
                  case 'text':
                    return (
                      <Message key={`${message.id}-${i}`} from={message.role}>
                        <MessageContent>
                          <MessageResponse>{part.text}</MessageResponse>
                        </MessageContent>
                        {message.role === 'assistant' && i === message.parts.length - 1 && (
                          <MessageActions>
                            <MessageAction onClick={() => regenerate()} label={t('chat.retry')}>
                              <RefreshCcwIcon className="size-3" />
                            </MessageAction>
                            <MessageAction
                              onClick={() => navigator.clipboard.writeText(part.text)}
                              label={t('chat.copy')}
                            >
                              <CopyIcon className="size-3" />
                            </MessageAction>
                          </MessageActions>
                        )}
                      </Message>
                    );
                  case 'reasoning':
                    return (
                      <Reasoning
                        key={`${message.id}-${i}`}
                        className="w-full"
                        isStreaming={
                          status === 'streaming' &&
                          i === message.parts.length - 1 &&
                          message.id === messages.at(-1)?.id
                        }
                      >
                        <ReasoningTrigger />
                        <ReasoningContent>{part.text}</ReasoningContent>
                      </Reasoning>
                    );
                  default:
                    if (part.type.startsWith('tool-')) {
                      const toolPart = part as {
                        state?: string;
                        input?: unknown;
                        output?: unknown;
                        errorText?: string;
                      };
                      const isCompleted = toolPart.state === 'output-available';
                      const hasError = toolPart.state === 'output-error';

                      return (
                        <Tool
                          key={`${message.id}-${i}`}
                          defaultOpen={isCompleted || hasError}
                        >
                          <ToolHeader
                            type={part.type as `tool-${string}`}
                            state={
                              toolPart.state as
                                | 'input-streaming'
                                | 'input-available'
                                | 'output-available'
                                | 'output-error'
                            }
                          />
                          <ToolContent>
                            {toolPart.input != null && <ToolInput input={toolPart.input} />}
                            {(toolPart.output != null || toolPart.errorText) && (
                              <ToolOutput
                                output={toolPart.output}
                                errorText={toolPart.errorText}
                              />
                            )}
                          </ToolContent>
                        </Tool>
                      );
                    }
                    return null;
                }
              })}
            </div>
          ))}
          {status === 'submitted' && (
            <Message from="assistant">
              <MessageContent>
                <Loader />
              </MessageContent>
            </Message>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-4 pt-2">
        <PromptInput onSubmit={handleSubmit} globalDrop multiple>
          <PromptInputHeader>
            <PromptInputAttachments>
              {(attachment) => <PromptInputAttachment data={attachment} />}
            </PromptInputAttachments>
          </PromptInputHeader>
          <PromptInputBody>
            <PromptInputTextarea
              onChange={(e) => setInput(e.target.value)}
              value={input}
              placeholder={t('chat.messagePlaceholder')}
            />
          </PromptInputBody>
          <PromptInputFooter>
            <PromptInputTools>
              <PromptInputActionMenu>
                <PromptInputActionMenuTrigger />
                <PromptInputActionMenuContent>
                <PromptInputActionAddAttachments label={t('chat.attachments.add')} />
                </PromptInputActionMenuContent>
              </PromptInputActionMenu>
              {supportsWebSearch && (
                <PromptInputButton
                  variant={webSearch ? 'default' : 'ghost'}
                  onClick={() => setWebSearch(!webSearch)}
                >
                  <GlobeIcon size={16} />
                  <span>{t('chat.search')}</span>
                </PromptInputButton>
              )}
            </PromptInputTools>
            <PromptInputSubmit disabled={!input && !status} status={status} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
