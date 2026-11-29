import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'prototype:';

type Options<T> = {
  // Ключ в AsyncStorage. Если задан, значение переживает перезапуск приложения.
  key?: string;
  // Проверка того, что прочитано с диска. Вернуть undefined — значит «данные битые, оставить начальные».
  revive?: (raw: unknown) => T | undefined;
};

export type Store<T> = ReturnType<typeof createStore<T>>;

const hydrations: Promise<void>[] = [];

// Маленькое общее хранилище: одно значение, подписка и хук для чтения.
export function createStore<T>(initial: T, options: Options<T> = {}) {
  const { key, revive } = options;
  let state = initial;
  let touched = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((fn) => fn());

  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  };

  const write = (value: T) => {
    if (!key) return;
    AsyncStorage.setItem(PREFIX + key, JSON.stringify(value)).catch(() => {});
  };

  const ready: Promise<void> = key
    ? AsyncStorage.getItem(PREFIX + key)
        .then((raw) => {
          // Если пользователь успел что-то поменять до чтения с диска, его изменения важнее
          if (raw == null || touched) return;
          const parsed: unknown = JSON.parse(raw);
          const value = revive ? revive(parsed) : (parsed as T);
          if (value === undefined) return;
          state = value;
          emit();
        })
        .catch(() => {})
    : Promise.resolve();

  if (key) hydrations.push(ready);

  const set = (next: T) => {
    state = next;
    touched = true;
    emit();
    write(next);
  };

  return {
    get: () => state,
    set,
    update: (fn: (prev: T) => T) => set(fn(state)),
    reset: () => set(initial),
    subscribe,
    ready,
    useValue: () => useSyncExternalStore(subscribe, () => state),
  };
}

// Ждёт, пока все сохраняемые хранилища прочитаются с диска
export const whenHydrated = () => Promise.all(hydrations).then(() => undefined);

// Удаляет всё, что приложение сохранило на устройстве
export async function clearPersisted() {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(PREFIX)));
}

export const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');
