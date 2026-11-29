import {
  chatsStore,
  messagesStore,
  openChat,
  pickReply,
  refreshChats,
  sendMessage,
  startChat,
  typingStore,
} from '../services/chat';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('в демо-режиме есть чаты из макета', async () => {
  await refreshChats();
  expect(chatsStore.get().map((c) => c.id)).toContain('brooke');
});

test('отправка, «печатает…» и ответ собеседника', async () => {
  await refreshChats();
  const close = openChat('haley');
  expect(chatsStore.get().find((c) => c.id === 'haley')?.unread).toBe(0);

  await sendMessage('haley', 'Привет!');
  const mine = messagesStore.get().haley.at(-1)!;
  expect(mine).toMatchObject({ mine: true, text: 'Привет!', status: 'sent' });

  jest.advanceTimersByTime(800);
  expect(typingStore.get()).toContain('haley');

  jest.advanceTimersByTime(5000);
  expect(typingStore.get()).not.toContain('haley');
  expect(messagesStore.get().haley.at(-1)!.mine).toBe(false);
  expect(chatsStore.get()[0].id).toBe('haley'); // свежий чат поднимается наверх
  expect(chatsStore.get()[0].unread).toBe(0); // чат открыт — ответ сразу прочитан
  close();
});

test('ответ в закрытый чат увеличивает счётчик непрочитанных', async () => {
  await refreshChats();
  openChat('jake')();
  await sendMessage('jake', 'Как дела');
  jest.advanceTimersByTime(6000);
  expect(chatsStore.get().find((c) => c.id === 'jake')?.unread).toBe(1);
});

test('чат, открытый раньше списка, тоже становится прочитанным', () => {
  // Свежий экземпляр модуля — как переход в переписку из «Всех экранов» сразу после запуска
  jest.isolateModules(() => {
    const fresh = require('../services/chat') as typeof import('../services/chat');
    expect(fresh.chatsStore.get()).toHaveLength(0);
    fresh.openChat('brooke')();
    expect(fresh.chatsStore.get().find((c) => c.id === 'brooke')?.unread).toBe(0);
    expect(fresh.messagesStore.get().brooke.length).toBeGreaterThan(1);
  });
});

test('пустое сообщение не отправляется', async () => {
  const before = (messagesStore.get().nathan ?? []).length;
  await sendMessage('nathan', '   ');
  expect((messagesStore.get().nathan ?? []).length).toBe(before);
});

test('чат с другом создаётся один раз', async () => {
  const a = await startChat('Ольга Белова');
  const b = await startChat('Ольга Белова');
  expect(a).toBe(b);
  expect(messagesStore.get()[a]).toHaveLength(1);
});

test('ответы зависят от сообщения', () => {
  expect(pickReply('Придёшь?', 0.1)).toMatch(/вопрос/);
  expect(pickReply('привет', 0.3)).toMatch(/Привет/);
  expect(typeof pickReply('ок', 0.99)).toBe('string');
});
