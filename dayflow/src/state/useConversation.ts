import { useCallback, useEffect, useRef, useState } from 'react';
import { respond } from '@/assistant';
import type { Action, Block, Context } from '@/assistant/types';
import { errorMessage } from '@/logic/validation';
import { useToast } from '@/components/ui/Toast';
import { speak } from '@/services/voice';
import type { Chat, Message } from '@/types';
import { useActions, useChats } from './data';

const MAX_MESSAGES = 100;
/** Conversations kept only in memory when history is switched off. */
export const unsaved = new Map<string, Chat>();
// Firestore rejects undefined values.
const clean = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

export function useConversation(openId: string | undefined, context: Context) {
  const { save, newId } = useActions();
  const toast = useToast();
  const [id] = useState(() => openId ?? newId());
  const { items, ready } = useChats(undefined, openId);
  const stored = items.find((c) => c.id === id) ?? null;
  const [local, setLocal] = useState<Chat | null>(() => unsaved.get(id) ?? null);
  const keep = context.settings.saveHistory || !!stored;
  const chat = keep ? (stored ?? local) : local;

  // Read through a ref so quick successive updates build on each other.
  const latest = useRef(chat);
  latest.current = chat;
  const busy = useRef(false);
  const [thinking, setThinking] = useState(false);

  const put = useCallback((next: Chat) => {
    const value = clean(next);
    latest.current = value;
    setLocal(value);
    if (keep) save('chats', value);
    else unsaved.set(value.id, value);
  }, [keep, save]);

  const append = useCallback((messages: Message[]) => {
    const now = Date.now();
    const before = latest.current;
    const first = messages.find((m) => m.role === 'user')?.text ?? 'Conversation';
    put({
      id, title: before?.title ?? first.replace(/\s+/g, ' ').slice(0, 60), createdAt: before?.createdAt ?? now, updatedAt: now,
      messages: [...(before?.messages ?? []), ...messages].slice(-MAX_MESSAGES),
    });
  }, [id, put]);

  const send = useCallback(async (input: string) => {
    const text = input.trim().slice(0, 5000);
    if (!text || busy.current) return false;
    busy.current = true;
    setThinking(true);
    try {
      const waiting = latest.current?.messages.at(-1)?.awaiting ?? null;
      const reply = await respond(text, context, waiting);
      // Question and answer are stored together, so an interruption can't leave half a turn.
      append([
        { id: newId(), role: 'user', text, at: Date.now() },
        { id: newId(), role: 'assistant', text: reply.text, at: Date.now(), blocks: reply.blocks, awaiting: reply.awaiting ?? null },
      ]);
      if (context.settings.spokenReplies) speak(reply.text);
      return true;
    } catch (e) {
      toast(errorMessage(e));
      return false;
    } finally {
      busy.current = false;
      setThinking(false);
    }
  }, [context, append, newId, toast]);

  const choose = useCallback((action: Action, label: string) => {
    append([{ id: newId(), role: 'assistant', text: 'Please confirm.', at: Date.now(), blocks: [{ type: 'action', action, label, state: 'proposed' }] }]);
  }, [append, newId]);

  const setBlock = useCallback((messageId: string, index: number, block: Block) => {
    const current = latest.current;
    if (!current) return;
    put({ ...current, updatedAt: Date.now(), messages: current.messages.map((m) => (m.id === messageId ? { ...m, blocks: m.blocks?.map((b, i) => (i === index ? block : b)) } : m)) });
  }, [put]);

  const rename = useCallback((title: string) => latest.current && put({ ...latest.current, title: title.trim().slice(0, 100) || latest.current.title, updatedAt: Date.now() }), [put]);

  useEffect(() => () => { busy.current = false; }, []);
  return { id, chat, ready: ready || !openId, send, thinking, choose, setBlock, rename };
}
