import { formatNum, parseDay, plural } from '../api/http';
import { convert } from '../api/rates';
import { describe as weather } from '../api/weather';
import { dayLabel, shortWhen } from '../utils/time';

test('числа с пробелами и запятой', () => {
  // Разряды разделяет неразрывный пробел, чтобы число не переносилось на новую строку
  expect(formatNum(1234567.891)).toBe('1 234 567,89');
  expect(formatNum(5, 0)).toBe('5');
  expect(formatNum(0.5)).toBe('0,50');
});

test('склонение', () => {
  const w = (n: number) => plural(n, 'товар', 'товара', 'товаров');
  expect([1, 2, 5, 11, 12, 21, 22, 25, 101, 111].map(w)).toEqual([
    'товар',
    'товара',
    'товаров',
    'товаров',
    'товаров',
    'товар',
    'товара',
    'товаров',
    'товар',
    'товаров',
  ]);
});

test('дата без сдвига часового пояса', () => {
  const d = parseDay('2026-03-08');
  expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 2, 8]);
});

test('конвертация через доллар', () => {
  const rates = { USD: 1, KZT: 500, EUR: 0.9 };
  expect(convert(1000, 'KZT', 'USD', rates)).toBeCloseTo(2);
  expect(convert(9, 'EUR', 'KZT', rates)).toBeCloseTo(5000);
});

test('коды погоды', () => {
  expect(weather(0).text).toBe('Ясно');
  expect(weather(63).icon).toBe('rainy');
  expect(weather(95).text).toBe('Гроза');
});

test('подписи времени в чатах', () => {
  const now = new Date(2026, 10, 29, 15, 0);
  expect(shortWhen(new Date(2026, 10, 29, 9, 5).getTime(), now)).toBe('09:05');
  expect(shortWhen(new Date(2026, 10, 28, 23, 0).getTime(), now)).toBe('Вчера');
  expect(shortWhen(new Date(2026, 2, 3).getTime(), now)).toBe('3 марта');
  expect(shortWhen(new Date(2025, 2, 3).getTime(), now)).toBe('3 марта 2025');
  expect(dayLabel(new Date(2026, 10, 29, 1).getTime(), now)).toBe('Сегодня');
});
