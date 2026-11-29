import { createStore, isStringArray } from '../store/createStore';
import type { Product } from './shop';

export type FilterKey = 'category' | 'price' | 'color' | 'size' | 'review';

export const filterSections: { key: FilterKey; title: string; options: string[] }[] = [
  { key: 'category', title: 'Категория', options: ['ОБУВЬ', 'КУРТКИ', 'БРЮКИ', 'ПЛАТЬЯ', 'ФУТБОЛКИ'] },
  { key: 'price', title: 'Ценовой диапазон', options: ['ДО 10 €', '10–15 €', 'ОТ 15 €'] },
  {
    key: 'color',
    title: 'Цвет',
    options: [
      'ЧЁРНЫЙ', 'БЕЛЫЙ', 'СЕРЫЙ', 'ЖЁЛТЫЙ', 'СИНИЙ', 'ФИОЛЕТОВЫЙ',
      'ЗЕЛЁНЫЙ', 'КРАСНЫЙ', 'РОЗОВЫЙ', 'ОРАНЖЕВЫЙ',
    ],
  },
  { key: 'size', title: 'Размер', options: ['XS', 'S', 'M', 'L', 'XL', '38', '39', '40', '41', '42', '43'] },
  { key: 'review', title: 'Отзывы покупателей', options: ['4★ И ВЫШЕ', '3★ И ВЫШЕ'] },
];

export type Filters = Record<FilterKey, string[]>;

export const emptyFilters = (): Filters => ({ category: [], price: [], color: [], size: [], review: [] });

export const defaultFilters = (): Filters => ({ ...emptyFilters(), category: ['ОБУВЬ'] });

const categoryKinds: Record<string, Product['kind'][]> = {
  ОБУВЬ: ['shoes', 'boots'],
  КУРТКИ: ['jacket'],
  БРЮКИ: ['pants'],
  ПЛАТЬЯ: ['dress'],
  ФУТБОЛКИ: ['tshirt'],
};

const priceTests: Record<string, (p: number) => boolean> = {
  'ДО 10 €': (p) => p < 10,
  '10–15 €': (p) => p >= 10 && p <= 15,
  'ОТ 15 €': (p) => p >= 15,
};

const minRating = (review: string[]) =>
  review.length === 0 ? 0 : Math.min(...review.map((r) => Number(r.slice(0, 1)) || 0));

// Отбрасывает окончание, чтобы «кроссовки» находили «кроссовок», а «куртка» — «куртки»
const stem = (w: string) => (w.length > 5 ? w.slice(0, -2) : w.length > 3 ? w.slice(0, -1) : w);

export function matchesQuery(p: Product, query: string) {
  const words = query.toLowerCase().replace(/ё/g, 'е').split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  // Ищем по названию, а не по описанию: иначе «брюки» находят кроссовки, «которые сочетаются с брюками»
  const hay = p.name.toLowerCase().replace(/ё/g, 'е');
  return words.every((w) => hay.includes(stem(w)));
}

// Внутри одного раздела условия объединяются через «или», между разделами — через «и»
export function applyFilters(items: Product[], f: Filters, query = ''): Product[] {
  const rating = minRating(f.review);
  return items.filter(
    (p) =>
      matchesQuery(p, query) &&
      (f.category.length === 0 || f.category.some((c) => categoryKinds[c]?.includes(p.kind))) &&
      (f.price.length === 0 || f.price.some((r) => priceTests[r]?.(p.price))) &&
      (f.color.length === 0 || f.color.some((c) => p.colors.includes(c))) &&
      (f.size.length === 0 || f.size.some((sz) => p.sizes.includes(sz))) &&
      p.rating >= rating,
  );
}

export const activeCount = (f: Filters) => Object.values(f).filter((v) => v.length > 0).length;

const isFilters = (v: unknown): v is Filters =>
  !!v &&
  typeof v === 'object' &&
  filterSections.every((sec) => isStringArray((v as Record<string, unknown>)[sec.key]));

type SearchState = { filters: Filters; query: string; recent: string[] };

// Фильтры, последний запрос и история поиска. Сохраняются на устройстве.
export const searchStore = createStore<SearchState>(
  { filters: defaultFilters(), query: 'Кроссовки', recent: ['Кроссовки', 'Куртка', 'Брюки'] },
  {
    key: 'search',
    revive: (raw) => {
      const r = raw as Partial<SearchState> | null;
      if (!r || !isFilters(r.filters) || typeof r.query !== 'string' || !isStringArray(r.recent)) return undefined;
      return { filters: r.filters, query: r.query, recent: r.recent };
    },
  },
);

export const useSearch = () => searchStore.useValue();

export const setFilters = (filters: Filters) => searchStore.update((s) => ({ ...s, filters }));

export function runQuery(q: string) {
  const query = q.trim();
  searchStore.update((s) => ({
    ...s,
    query,
    recent: [query, ...s.recent.filter((r) => r.toLowerCase() !== query.toLowerCase())].slice(0, 8),
  }));
}

export const removeRecent = (q: string) =>
  searchStore.update((s) => ({ ...s, recent: s.recent.filter((r) => r !== q) }));

export const clearRecent = () => searchStore.update((s) => ({ ...s, recent: [] }));
