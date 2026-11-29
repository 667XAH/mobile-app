import { getJson, parseDay, weekdaysShort } from './http';
import type { IconName } from '../types';

export type City = { name: string; sub?: string; lat: number; lon: number };

export const cities: City[] = [
  { name: 'Алматы', lat: 43.2567, lon: 76.9286 },
  { name: 'Астана', lat: 51.1694, lon: 71.4491 },
  { name: 'Шымкент', lat: 42.3417, lon: 69.5901 },
  { name: 'Москва', lat: 55.7558, lon: 37.6173 },
  { name: 'Стамбул', lat: 41.0082, lon: 28.9784 },
  { name: 'Дубай', lat: 25.2048, lon: 55.2708 },
];

type Geo = { name: string; latitude: number; longitude: number; country?: string; admin1?: string };

// Поиск города по названию (геокодер Open-Meteo, ответ на русском)
export async function searchCity(q: string): Promise<City[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=ru&format=json`;
  const res = await getJson<{ results?: Geo[] }>(url);
  return (res.results ?? []).map((g) => ({
    name: g.name,
    sub: [g.admin1, g.country].filter(Boolean).join(', '),
    lat: g.latitude,
    lon: g.longitude,
  }));
}

export function describe(code: number): { text: string; icon: IconName } {
  if (code === 0) return { text: 'Ясно', icon: 'sunny' };
  if (code === 1) return { text: 'Малооблачно', icon: 'partly-sunny' };
  if (code === 2) return { text: 'Переменная облачность', icon: 'partly-sunny' };
  if (code === 3) return { text: 'Пасмурно', icon: 'cloudy' };
  if (code === 45 || code === 48) return { text: 'Туман', icon: 'cloud' };
  if (code >= 51 && code <= 57) return { text: 'Морось', icon: 'rainy' };
  if (code >= 61 && code <= 67) return { text: 'Дождь', icon: 'rainy' };
  if (code >= 71 && code <= 77) return { text: 'Снег', icon: 'snow' };
  if (code >= 80 && code <= 82) return { text: 'Ливень', icon: 'rainy' };
  if (code === 85 || code === 86) return { text: 'Снегопад', icon: 'snow' };
  if (code >= 95) return { text: 'Гроза', icon: 'thunderstorm' };
  return { text: 'Без осадков', icon: 'cloud' };
}

export type Forecast = {
  key: string;
  now: { temp: number; feels: number; humidity: number; wind: number; code: number };
  hours: { label: string; temp: number; code: number }[];
  days: { label: string; min: number; max: number; code: number }[];
};

type Raw = {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
  };
  hourly: { time: string[]; temperature_2m: number[]; weather_code: number[] };
  daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[] };
};

export async function fetchForecast(c: City): Promise<Forecast> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&wind_speed_unit=ms&timezone=auto&forecast_days=7`;
  const r = await getJson<Raw>(url);

  const from = Math.max(0, r.hourly.time.findIndex((t) => t >= r.current.time.slice(0, 13) + ':00'));
  const hours = r.hourly.time.slice(from, from + 24).map((t, i) => ({
    label: t.slice(11, 16),
    temp: r.hourly.temperature_2m[from + i],
    code: r.hourly.weather_code[from + i],
  }));

  const days = r.daily.time.map((t, i) => ({
    label: i === 0 ? 'Сегодня' : weekdaysShort[parseDay(t).getDay()],
    min: r.daily.temperature_2m_min[i],
    max: r.daily.temperature_2m_max[i],
    code: r.daily.weather_code[i],
  }));

  return {
    key: `${c.lat},${c.lon}`,
    now: {
      temp: r.current.temperature_2m,
      feels: r.current.apparent_temperature,
      humidity: r.current.relative_humidity_2m,
      wind: r.current.wind_speed_10m,
      code: r.current.weather_code,
    },
    hours,
    days,
  };
}

export const deg = (n: number) => `${Math.round(n)}°`;
