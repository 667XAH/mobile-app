import { getJson } from './http';

export type Article = {
  id: number;
  title: string;
  text: string;
  thumb?: string;
  order: number;
};

type Page = {
  pageid: number;
  title: string;
  index?: number;
  extract?: string;
  thumbnail?: { source: string };
};

const base = 'https://ru.wikipedia.org/w/api.php';
const props =
  '&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=240&exintro=1&explaintext=1&exsentences=2&exlimit=max';

async function run(params: string): Promise<Article[]> {
  const res = await getJson<{ query?: { pages?: Record<string, Page> } }>(
    `${base}?action=query&format=json&origin=*${props}&${params}`,
  );
  const pages = Object.values(res.query?.pages ?? {});
  return pages
    .map((p) => ({
      id: p.pageid,
      title: p.title,
      text: (p.extract ?? '').trim(),
      thumb: p.thumbnail?.source,
      order: p.index ?? 0,
    }))
    .filter((a) => a.text.length > 0)
    .sort((a, b) => a.order - b.order);
}

// Случайные статьи русской Википедии
export const randomArticles = () => run('generator=random&grnnamespace=0&grnlimit=15');

export const searchArticles = (q: string) =>
  run(`generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=0&gsrlimit=15`);

export type Summary = {
  title: string;
  description?: string;
  extract: string;
  image?: string;
  url: string;
};

type RawSummary = {
  title: string;
  description?: string;
  extract: string;
  originalimage?: { source: string };
  thumbnail?: { source: string };
  content_urls?: { mobile?: { page: string }; desktop?: { page: string } };
};

export async function fetchSummary(title: string): Promise<Summary> {
  const r = await getJson<RawSummary>(
    `https://ru.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`,
  );
  return {
    title: r.title,
    description: r.description,
    extract: r.extract,
    image: r.thumbnail?.source ?? r.originalimage?.source,
    url:
      r.content_urls?.mobile?.page ??
      r.content_urls?.desktop?.page ??
      `https://ru.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
  };
}
