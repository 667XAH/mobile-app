import { getJson } from './http';

export type Coin = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  price: number;
  change: number | null;
  cap: number;
  fiat: Fiat;
};

type Raw = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number | null;
  market_cap: number;
};

export type Fiat = 'usd' | 'eur' | 'rub';

export const fiats: { code: Fiat; sign: string }[] = [
  { code: 'usd', sign: '$' },
  { code: 'eur', sign: '€' },
  { code: 'rub', sign: '₽' },
];


// CoinGecko, публичный метод без ключа
export async function fetchCoins(fiat: Fiat): Promise<Coin[]> {
  const url =
    `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${fiat}` +
    `&order=market_cap_desc&per_page=30&page=1&sparkline=false&price_change_percentage=24h`;
  const raw = await getJson<Raw[]>(url);
  return raw.map((c) => ({
    id: c.id,
    name: c.name,
    symbol: c.symbol.toUpperCase(),
    image: c.image,
    price: c.current_price,
    change: c.price_change_percentage_24h,
    cap: c.market_cap,
    fiat,
  }));
}
