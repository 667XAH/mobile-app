import { useSyncExternalStore } from 'react';

// Маленькое общее хранилище: одно значение, подписка и хук для чтения.
export function createStore<T>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();

  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  };

  return {
    get: () => state,
    set(next: T) {
      state = next;
      listeners.forEach((fn) => fn());
    },
    useValue: () => useSyncExternalStore(subscribe, () => state),
  };
}
