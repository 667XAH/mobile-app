import { getJson } from './http';

export const currencies: { code: string; name: string }[] = [
  { code: 'KZT', name: 'Казахстанский тенге' },
  { code: 'USD', name: 'Доллар США' },
  { code: 'EUR', name: 'Евро' },
  { code: 'RUB', name: 'Российский рубль' },
  { code: 'CNY', name: 'Китайский юань' },
  { code: 'TRY', name: 'Турецкая лира' },
  { code: 'GBP', name: 'Фунт стерлингов' },
  { code: 'AED', name: 'Дирхам ОАЭ' },
  { code: 'KGS', name: 'Киргизский сом' },
  { code: 'UZS', name: 'Узбекский сум' },
  { code: 'JPY', name: 'Японская иена' },
  { code: 'KRW', name: 'Южнокорейская вона' },
];

export type Rates = { rates: Record<string, number>; updated: Date };

type Raw = { result: string; time_last_update_utc: string; rates: Record<string, number> };

// open.er-api.com — курсы относительно доллара, обновляются раз в сутки
export async function fetchRates(): Promise<Rates> {
  const res = await getJson<Raw>('https://open.er-api.com/v6/latest/USD');
  if (res.result !== 'success') throw new Error('Сервис курсов временно недоступен.');
  return { rates: res.rates, updated: new Date(res.time_last_update_utc) };
}

export const convert = (amount: number, from: string, to: string, rates: Record<string, number>) =>
  (amount / rates[from]) * rates[to];
