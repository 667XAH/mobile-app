import { brookeThread, chats as seedChats } from '../data/chats';
import { createStore } from '../store/createStore';
import { sessionStore } from './auth';
import { backend } from './config';
import { humanize, sb } from './supabase';

export type MessageStatus = 'sending' | 'sent' | 'failed';

export type ChatMessage = {
  id: string;
  chatId: string;
  mine: boolean;
  author?: string;
  text: string;
  at: number; // мс с 1970 года
  status: MessageStatus;
};

export type ChatSummary = {
  id: string;
  name: string;
  last: string;
  at: number;
  unread: number;
};

/* ───────────── Хранилища, из которых читают экраны ───────────── */

// В демо-режиме это и есть «база»; в режиме Supabase — кэш последних данных с сервера,
// чтобы список и переписка открывались мгновенно даже без сети.
export const chatsStore = createStore<ChatSummary[]>([], {
  key: `chats:${backend}`,
  revive: (r) => (Array.isArray(r) ? (r as ChatSummary[]) : undefined),
});
export const messagesStore = createStore<Record<string, ChatMessage[]>>(
  {},
  {
    key: `messages:${backend}`,
    // Сообщения, которые не успели уйти до закрытия приложения, помечаем как неотправленные
    revive: (r) =>
      r && typeof r === 'object'
        ? Object.fromEntries(
            Object.entries(r as Record<string, ChatMessage[]>).map(([k, list]) => [
              k,
              list.map((m) => (m.status === 'sending' ? { ...m, status: 'failed' as const } : m)),
            ]),
          )
        : undefined,
  },
);
// Собеседники, которые сейчас «печатают»
export const typingStore = createStore<string[]>([]);

export const useChats = () => chatsStore.useValue();
export const useMessages = (chatId: string) => messagesStore.useValue()[chatId] ?? [];
export const useTyping = (chatId: string) => typingStore.useValue().includes(chatId);

const firstName = (name: string) => name.split(' ')[0];

const setMessages = (chatId: string, fn: (list: ChatMessage[]) => ChatMessage[]) =>
  messagesStore.update((all) => ({ ...all, [chatId]: fn(all[chatId] ?? []) }));

const touchChat = (chatId: string, patch: Partial<ChatSummary>) =>
  chatsStore.update((list) =>
    list
      .map((c) => (c.id === chatId ? { ...c, ...patch } : c))
      .sort((a, b) => b.at - a.at),
  );

/* ───────────── Демо-режим ───────────── */

const HOUR = 3600_000;

// Начальные чаты из макета: время раскидываем по последним суткам, чтобы список выглядел живым
function seedLocal() {
  if (chatsStore.get().length > 0) return;
  const now = Date.now();
  chatsStore.set(
    seedChats.map((c, i) => ({ id: c.id, name: c.name, last: c.text, at: now - (i + 1) * 2.5 * HOUR, unread: c.unread ?? 0 })),
  );
}

function seedThread(chatId: string): ChatMessage[] {
  const chat = chatsStore.get().find((c) => c.id === chatId);
  const base = (chat?.at ?? Date.now()) - 10 * 60_000;
  if (chatId === 'brooke') {
    return brookeThread.map((m, i) => ({
      id: `seed-${i}`,
      chatId,
      mine: m.mine,
      author: m.mine ? undefined : 'Брук',
      text: m.text,
      at: base + i * 2 * 60_000,
      status: 'sent',
    }));
  }
  return chat
    ? [{ id: 'seed-0', chatId, mine: false, author: firstName(chat.name), text: chat.last, at: chat.at, status: 'sent' }]
    : [];
}

const replies = [
  'Звучит здорово!',
  'Ха-ха, согласна 😄',
  'Давай обсудим это завтра?',
  'Хорошо, договорились.',
  'Интересно, расскажи подробнее.',
  'Я как раз об этом думал(а).',
  'Отличная идея 👍',
  'Не уверен(а), надо подумать.',
  'Спасибо, что написал(а)!',
  'Сейчас занят(а), отвечу чуть позже.',
];

export const pickReply = (text: string, seed = Math.random()) => {
  if (text.includes('?')) return seed < 0.5 ? 'Хороший вопрос. Думаю, да!' : 'Пока не знаю, уточню и напишу.';
  if (/привет|здравств|хай/i.test(text)) return 'Привет! Рада тебя слышать 🙂';
  return replies[Math.floor(seed * replies.length) % replies.length];
};

const replyTimers = new Map<string, ReturnType<typeof setTimeout>[]>();

// Собеседник «печатает» и отвечает через пару секунд, чтобы чат ощущался живым
function scheduleReply(chatId: string, text: string) {
  replyTimers.get(chatId)?.forEach(clearTimeout);
  const chat = chatsStore.get().find((c) => c.id === chatId);
  if (!chat) return;
  const typingAt = 700;
  const replyAt = typingAt + 1200 + Math.min(text.length * 25, 1500);
  const t1 = setTimeout(() => typingStore.update((t) => (t.includes(chatId) ? t : [...t, chatId])), typingAt);
  const t2 = setTimeout(() => {
    typingStore.update((t) => t.filter((x) => x !== chatId));
    const answer = pickReply(text);
    const msg: ChatMessage = {
      id: `r${Date.now()}`,
      chatId,
      mine: false,
      author: firstName(chat.name),
      text: answer,
      at: Date.now(),
      status: 'sent',
    };
    setMessages(chatId, (l) => [...l, msg]);
    const open = openChats.has(chatId);
    touchChat(chatId, { last: answer, at: msg.at, unread: open ? 0 : (chat.unread ?? 0) + 1 });
  }, replyAt);
  replyTimers.set(chatId, [t1, t2]);
}

/* ───────────── Supabase ───────────── */

type MessageRow = { id: string; chat_id: string; sender_id: string; text: string; created_at: string };
type ChatRow = { id: string; title: string; last_text: string | null; last_at: string | null; unread: number };

const rowToMessage = (r: MessageRow, me: string): ChatMessage => ({
  id: r.id,
  chatId: r.chat_id,
  mine: r.sender_id === me,
  text: r.text,
  at: new Date(r.created_at).getTime(),
  status: 'sent',
});

const myId = () => {
  const u = sessionStore.get();
  if (!u) throw new Error('Войдите в аккаунт, чтобы переписываться.');
  return u.id;
};

/* ───────────── Общий интерфейс для экранов ───────────── */

// Экраны, открытые прямо сейчас: в них новые сообщения сразу считаются прочитанными
const openChats = new Set<string>();

export async function refreshChats(): Promise<void> {
  if (backend === 'local') {
    seedLocal();
    return;
  }
  const { data, error } = await sb().rpc('my_chats');
  if (error) throw new Error(humanize(error));
  chatsStore.set(
    (data as ChatRow[]).map((c) => ({
      id: c.id,
      name: c.title,
      last: c.last_text ?? '',
      at: c.last_at ? new Date(c.last_at).getTime() : 0,
      unread: c.unread,
    })),
  );
}

// Открывает переписку: загружает историю и подписывается на новые сообщения. Возвращает функцию отписки.
export function openChat(chatId: string, onError?: (message: string) => void): () => void {
  openChats.add(chatId);

  if (backend === 'local') {
    // Сначала чаты должны появиться, иначе сбрасывать счётчик непрочитанных не у чего
    seedLocal();
    touchChat(chatId, { unread: 0 });
    if (!messagesStore.get()[chatId]) setMessages(chatId, () => seedThread(chatId));
    return () => openChats.delete(chatId);
  }

  touchChat(chatId, { unread: 0 });
  const me = sessionStore.get()?.id;
  if (!me) {
    onError?.('Войдите в аккаунт, чтобы переписываться.');
    return () => openChats.delete(chatId);
  }
  sb()
    .from('messages')
    .select('id, chat_id, sender_id, text, created_at')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true })
    .limit(200)
    .then(({ data, error }) => {
      if (error) return onError?.(humanize(error));
      const server = (data as MessageRow[]).map((r) => rowToMessage(r, me));
      // Неотправленные сообщения остаются в конце, чтобы их можно было повторить
      setMessages(chatId, (local) => [...server, ...local.filter((m) => m.status !== 'sent')]);
    });
  sb().rpc('mark_read', { p_chat_id: chatId }).then(() => {});

  const channel = sb()
    .channel(`messages:${chatId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
      (payload) => {
        const msg = rowToMessage(payload.new as MessageRow, me);
        setMessages(chatId, (l) => (l.some((m) => m.id === msg.id) ? l : [...l, msg]));
        touchChat(chatId, { last: msg.text, at: msg.at, unread: 0 });
        if (!msg.mine) sb().rpc('mark_read', { p_chat_id: chatId }).then(() => {});
      },
    )
    .subscribe();

  return () => {
    openChats.delete(chatId);
    sb().removeChannel(channel);
  };
}

async function deliver(msg: ChatMessage) {
  if (backend === 'local') {
    setMessages(msg.chatId, (l) => l.map((m) => (m.id === msg.id ? { ...m, status: 'sent' } : m)));
    scheduleReply(msg.chatId, msg.text);
    return;
  }
  const { data, error } = await sb()
    .from('messages')
    .insert({ chat_id: msg.chatId, sender_id: myId(), text: msg.text })
    .select('id, chat_id, sender_id, text, created_at')
    .single();
  if (error || !data) {
    setMessages(msg.chatId, (l) => l.map((m) => (m.id === msg.id ? { ...m, status: 'failed' } : m)));
    return;
  }
  const saved = rowToMessage(data as MessageRow, myId());
  // Realtime может прислать это же сообщение раньше ответа на insert — не дублируем
  setMessages(msg.chatId, (l) => {
    const rest = l.filter((m) => m.id !== msg.id && m.id !== saved.id);
    return [...rest, saved].sort((a, b) => a.at - b.at);
  });
}

// Сообщение появляется сразу со статусом «отправляется», а потом обновляется
export async function sendMessage(chatId: string, text: string): Promise<void> {
  const body = text.trim();
  if (!body) return;
  const msg: ChatMessage = {
    id: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    chatId,
    mine: true,
    text: body,
    at: Date.now(),
    status: 'sending',
  };
  setMessages(chatId, (l) => [...l, msg]);
  touchChat(chatId, { last: body, at: msg.at });
  await deliver(msg);
}

export async function retryMessage(chatId: string, id: string): Promise<void> {
  const msg = (messagesStore.get()[chatId] ?? []).find((m) => m.id === id);
  if (!msg || msg.status !== 'failed') return;
  setMessages(chatId, (l) => l.map((m) => (m.id === id ? { ...m, status: 'sending', at: Date.now() } : m)));
  await deliver({ ...msg, status: 'sending' });
}

export function deleteFailed(chatId: string, id: string) {
  setMessages(chatId, (l) => l.filter((m) => !(m.id === id && m.status === 'failed')));
}

// Новый чат с человеком из списка друзей. Возвращает id чата.
export async function startChat(name: string, greeting?: string): Promise<string> {
  if (backend === 'local') {
    seedLocal();
    const existing = chatsStore.get().find((c) => c.name === name);
    if (existing) return existing.id;
    const id = `friend-${Date.now()}`;
    const first = greeting ?? `Привет! Давно не виделись, как дела?`;
    const chat: ChatSummary = { id, name, last: first, at: Date.now(), unread: 0 };
    chatsStore.update((l) => [chat, ...l]);
    setMessages(id, () => [{ id: 'seed-0', chatId: id, mine: false, author: firstName(name), text: first, at: chat.at, status: 'sent' }]);
    return id;
  }
  const { data, error } = await sb().rpc('create_chat', { p_title: name });
  if (error || !data) throw new Error(humanize(error));
  await refreshChats().catch(() => {});
  return data as string;
}

// При выходе из аккаунта чужая переписка не должна остаться на телефоне
export function clearChatCache() {
  replyTimers.forEach((ts) => ts.forEach(clearTimeout));
  replyTimers.clear();
  chatsStore.set([]);
  messagesStore.set({});
  typingStore.set([]);
}
