import { getJson, parseDay } from './http';

export type Holiday = {
  id: string;
  date: string; // ГГГГ-ММ-ДД
  title: string;
  english: string;
};

type Raw = { date: string; localName: string; name: string };

const pad = (n: number) => String(n).padStart(2, '0');

export const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Государственные праздники Казахстана на текущий и следующий год (date.nager.at)
export async function fetchHolidays(): Promise<Holiday[]> {
  const year = new Date().getFullYear();
  const [a, b] = await Promise.all([
    getJson<Raw[]>(`https://date.nager.at/api/v3/PublicHolidays/${year}/KZ`),
    getJson<Raw[]>(`https://date.nager.at/api/v3/PublicHolidays/${year + 1}/KZ`),
  ]);
  const today = todayKey();
  return [...a, ...b]
    .filter((h) => h.date >= today)
    .sort((x, y) => (x.date < y.date ? -1 : 1))
    .map((h) => ({ id: `${h.date}-${h.name}`, date: h.date, title: h.localName, english: h.name }));
}

export const sameMonth = (iso: string, offset = 0) => {
  const d = parseDay(iso);
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return d.getFullYear() === target.getFullYear() && d.getMonth() === target.getMonth();
};
