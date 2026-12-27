import { useState, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { ChatAttachment } from '@/components/ai/chatFiles';

export interface AIMessage {
  role: 'user' | 'assistant';
  content: string;
  attachments?: ChatAttachment[];
}

/** The book page the learner is looking at while asking. */
export interface PageContext {
  page: number;
  text: string;
  title: string;
}

interface SendOptions {
  attachments?: ChatAttachment[];
  pageContext?: PageContext;
  /** Ask the last question again and replace its answer. */
  regenerate?: boolean;
}

export const useAIChat = (bookId?: string) => {
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const lock = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const conversation = useRef<string | null>(null);

  const setConversationId = useCallback((id: string | null) => {
    conversation.current = id;
  }, []);

  const sendMessage = useCallback(async (content: string, options: SendOptions = {}) => {
    const { attachments = [], pageContext, regenerate = false } = options;
    if (lock.current || !content.trim() || !conversation.current) return false;
    lock.current = true;
    setIsLoading(true);
    const abort = new AbortController();
    controller.current = abort;

    const userMessage: AIMessage = { role: 'user', content: content.trim(), attachments };
    const before = (prev: AIMessage[]) =>
      regenerate && prev[prev.length - 1]?.role === 'assistant' ? prev.slice(0, -1) : prev;
    setMessages((prev) => [...(regenerate ? before(prev) : [...prev, userMessage]), { role: 'assistant', content: '' }]);

    let answer = '';
    let success = false;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('გთხოვთ გაიაროთ ავტორიზაცია');

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-tutor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          messages: [{ content: userMessage.content }],
          attachments: regenerate ? undefined : attachments,
          conversationId: conversation.current,
          bookId,
          pageContext: pageContext ? { ...pageContext, text: pageContext.text.slice(0, 8000) } : undefined,
          regenerate,
        }),
        signal: abort.signal,
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'პასუხი ვერ მივიღეთ');
      }
      if (!response.body) throw new Error('პასუხი ცარიელია');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let index: number;
        while ((index = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, index).trim();
          buffer = buffer.slice(index + 1);
          if (!line.startsWith('data:')) continue;
          const text = line.slice(5).trim();
          if (text === '[DONE]') {
            success = true;
            continue;
          }
          const event = JSON.parse(text);
          if (event.error) {
            // A filtered answer must not stay on screen.
            if (event.filtered) answer = '';
            throw new Error(event.error);
          }
          const delta = event.choices?.[0]?.delta?.content;
          if (delta) {
            answer += delta;
            const shown = answer;
            setMessages((prev) => [...prev.slice(0, -1), { role: 'assistant', content: shown }]);
          }
        }
      }
    } catch (error) {
      if (!abort.signal.aborted) toast.error(error instanceof Error ? error.message : 'პასუხი ვერ მივიღეთ');
    } finally {
      // An empty answer bubble is removed; a partial one stays readable.
      const kept = answer;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role !== 'assistant') return prev;
        return kept ? [...prev.slice(0, -1), { role: 'assistant', content: kept }] : prev.slice(0, -1);
      });
      controller.current = null;
      lock.current = false;
      setIsLoading(false);
      queryClient.invalidateQueries({ queryKey: ['ai-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversation-messages'] });
    }
    return success;
  }, [bookId, queryClient]);

  const clearMessages = useCallback(() => {
    if (lock.current) return;
    setMessages([]);
    conversation.current = null;
  }, []);

  const stop = useCallback(() => controller.current?.abort(), []);

  return { messages, isLoading, sendMessage, clearMessages, setMessages, setConversationId, stop };
};
