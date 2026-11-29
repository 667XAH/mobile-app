import { applyFilters, defaultFilters, emptyFilters, matchesQuery, runQuery, searchStore } from '../data/filters';
import { catalog, productById } from '../data/shop';

const ids = (list: { id: string }[]) => list.map((p) => p.id).sort();

describe('фильтр каталога', () => {
  test('без фильтров и запроса показывается всё', () => {
    expect(applyFilters(catalog, emptyFilters())).toHaveLength(catalog.length);
  });

  test('категория «обувь» — кроссовки и ботинки', () => {
    const shoes = applyFilters(catalog, defaultFilters());
    expect(shoes.every((p) => p.kind === 'shoes' || p.kind === 'boots')).toBe(true);
    expect(shoes).toHaveLength(7);
  });

  test('внутри раздела «или», между разделами «и»', () => {
    const f = { ...emptyFilters(), category: ['ОБУВЬ'], color: ['ЗЕЛЁНЫЙ'], price: ['ДО 10 €', 'ОТ 15 €'] };
    const found = applyFilters(catalog, f);
    expect(found.every((p) => p.colors.includes('ЗЕЛЁНЫЙ'))).toBe(true);
    expect(found.every((p) => p.price < 10 || p.price >= 15)).toBe(true);
    expect(ids(found)).toEqual(['boots', 's6']);
  });

  test('рейтинг и размер', () => {
    const f = { ...emptyFilters(), review: ['4★ И ВЫШЕ'], size: ['XS'] };
    const found = applyFilters(catalog, f);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((p) => p.rating >= 4 && p.sizes.includes('XS'))).toBe(true);
  });

  test('поиск не зависит от окончаний и буквы ё', () => {
    expect(matchesQuery(productById('s1')!, 'Кроссовки')).toBe(true);
    expect(matchesQuery(productById('s1')!, 'кроссовок')).toBe(true);
    expect(matchesQuery(productById('jacket')!, 'куртки')).toBe(true);
    expect(matchesQuery(productById('dress')!, 'эффектное платье')).toBe(true);
    // в описании кроссовок упоминаются брюки, но искать надо по названию
    expect(applyFilters(catalog, emptyFilters(), 'брюки').map((p) => p.id)).toEqual(['pants']);
  });

  test('история поиска: без повторов, свежие сверху', () => {
    runQuery('Куртка');
    runQuery('платье');
    runQuery('куртка');
    const { recent, query } = searchStore.get();
    expect(query).toBe('куртка');
    expect(recent[0]).toBe('куртка');
    expect(recent.filter((r) => r.toLowerCase() === 'куртка')).toHaveLength(1);
  });
});
