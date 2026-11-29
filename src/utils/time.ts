import { monthsGen } from '../api/http';

const pad = (n: number) => String(n).padStart(2, '0');

export const clock = (at: number) => {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

// Для списка чатов: «14:05», «Вчера», «3 марта»
export function shortWhen(at: number, now = new Date()) {
  if (!at) return '';
  const d = new Date(at);
  const days = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000);
  if (days <= 0) return clock(at);
  if (days === 1) return 'Вчера';
  const sameYear = d.getFullYear() === now.getFullYear();
  return `${d.getDate()} ${monthsGen[d.getMonth()]}${sameYear ? '' : ` ${d.getFullYear()}`}`;
}

// Для разделителей в переписке: «Сегодня», «Вчера», «3 марта»
export function dayLabel(at: number, now = new Date()) {
  const days = Math.round((startOfDay(now) - startOfDay(new Date(at))) / 86_400_000);
  if (days <= 0) return 'Сегодня';
  if (days === 1) return 'Вчера';
  return shortWhen(at, now);
}

export const sameDay = (a: number, b: number) => startOfDay(new Date(a)) === startOfDay(new Date(b));
