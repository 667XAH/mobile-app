import { useCallback, useEffect, useState } from 'react';

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

export async function getJson<T>(url: string, timeoutMs = 15000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json', 'Api-User-Agent': 'PrototypeApp/1.0' },
    });
    if (res.status === 429) throw new ApiError('Слишком много запросов. Подождите минуту и попробуйте снова.', 429);
    if (!res.ok) throw new ApiError(`Сервер ответил с ошибкой (${res.status}).`, res.status);
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof Error && e.name === 'AbortError') {
      throw new ApiError('Сервер долго не отвечает. Попробуйте ещё раз.');
    }
    throw new ApiError('Не удалось загрузить данные. Проверьте подключение к интернету.');
  } finally {
    clearTimeout(timer);
  }
}

// key — для каких параметров получен ответ. Пока он не совпадает с текущими, идёт загрузка.
type State<T> = { key: string | null; data: T | null; error: string | null };

// Загружает данные при открытии экрана и при смене deps. reload() повторяет запрос.
// Прошлые данные остаются на экране, пока грузятся новые.
export function useApi<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [tick, setTick] = useState(0);
  const key = JSON.stringify([...deps, tick]);
  const [state, setState] = useState<State<T>>({ key: null, data: null, error: null });

  useEffect(() => {
    let alive = true;
    load()
      .then((data) => alive && setState({ key, data, error: null }))
      .catch(
        (e: unknown) =>
          alive &&
          setState((s) => ({ key, data: s.data, error: e instanceof Error ? e.message : 'Что-то пошло не так.' })),
      );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const loading = state.key !== key;
  return { data: state.data, loading, error: loading ? null : state.error, reload };
}

// Число с пробелами между разрядами и запятой вместо точки: 1 234,50
export function formatNum(n: number, digits = 2) {
  const [int, frac] = n.toFixed(digits).split('.');
  const head = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return frac ? `${head},${frac}` : head;
}

export const monthsShort = ['ЯНВ', 'ФЕВ', 'МАР', 'АПР', 'МАЯ', 'ИЮН', 'ИЮЛ', 'АВГ', 'СЕН', 'ОКТ', 'НОЯ', 'ДЕК'];
export const monthsGen = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];
export const weekdays = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
export const weekdaysShort = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

// «ГГГГ-ММ-ДД» → локальная дата без сдвига часового пояса
export function parseDay(s: string) {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
