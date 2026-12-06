import type { Article, Feed } from "../../src/types";
import { CATEGORIES } from "../../src/pages/News/newsConstants";
import {
  MIXED_SOURCES,
  importanceLevel,
  isRelevant,
  isSpam,
  isTooOld,
  scoreArticle,
} from "../../src/pages/News/newsFunctions";

export interface TopNewsItem {
  title: string;
  link: string;
  source: string;
  flag: string;
  date: string | null;
  score: number;
  level: string | null;
  category: { id: string; title: string } | null;
}

export interface TopNews {
  generatedAt: string;
  feeds: { total: number; ok: number };
  items: TopNewsItem[];
}

type RawItem = Omit<Article, "source" | "img">;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n =
        code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

function unwrap(raw: string): string {
  const cdata = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  const inner = cdata ? cdata[1] : decodeEntities(raw);
  return decodeEntities(inner.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function tagText(block: string, names: string[]): string {
  for (const name of names) {
    const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
    if (m) {
      const text = unwrap(m[1]);
      if (text) return text;
    }
  }
  return "";
}

function atomLink(block: string): string {
  const links = [...block.matchAll(/<link\b([^>]*?)\/?>/gi)].map((m) => m[1]);
  const attr = (attrs: string, name: string) =>
    attrs.match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, "i"))?.[1];
  const alternate = links.find((a) => !attr(a, "rel") || attr(a, "rel") === "alternate");
  const href = alternate ? attr(alternate, "href") : undefined;
  return href ? decodeEntities(href) : "";
}

/** RSS 2.0 / Atom without DOMParser (Netlify Functions run on Node). Keeps the first 8 items, like the page. */
export function parseFeedXml(xml: string): RawItem[] {
  let blocks = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map((m) => m[1]);
  const atom = !blocks.length;
  if (atom) blocks = [...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)].map((m) => m[1]);
  return blocks
    .slice(0, 8)
    .map((block) => {
      const title = tagText(block, ["title"]);
      let link = atom ? atomLink(block) : tagText(block, ["link"]);
      if (!link) link = atomLink(block) || tagText(block, ["guid"]);
      const rawDate = tagText(block, ["pubDate", "published", "updated", "dc:date"]);
      const parsed = rawDate ? new Date(rawDate) : null;
      const desc = tagText(block, ["description", "summary", "content"]).slice(0, 180);
      return { title, link, date: parsed && !Number.isNaN(parsed.getTime()) ? parsed : null, desc };
    })
    .filter((a) => a.title && /^https?:\/\//i.test(a.link));
}

function categoryOf(sourceName: string): TopNewsItem["category"] {
  const cat = CATEGORIES.find((c) => c.sources.includes(sourceName));
  return cat ? { id: cat.id, title: cat.title.replace(/^[^\p{L}\p{N}]+/u, "").trim() } : null;
}

const normalize = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Same filters and score as /news, then the best `limit` items with at most `perSource` from one source. */
export function pickTop(articles: Article[], limit = 10, perSource = 2): TopNewsItem[] {
  const seen = new Set<string>();
  const perSourceCount = new Map<string, number>();
  const scored = articles
    .filter((a) => !isSpam(a) && !isTooOld(a))
    .filter((a) => !(MIXED_SOURCES.has(a.source?.name) && !isRelevant(a)))
    .map((a) => ({ a, score: scoreArticle(a) }))
    .sort((x, y) => y.score - x.score || (y.a.date?.getTime() ?? 0) - (x.a.date?.getTime() ?? 0));

  const top: TopNewsItem[] = [];
  for (const { a, score } of scored) {
    if (top.length >= limit) break;
    const key = normalize(a.title);
    const used = perSourceCount.get(a.source.name) ?? 0;
    if (seen.has(key) || used >= perSource) continue;
    seen.add(key);
    perSourceCount.set(a.source.name, used + 1);
    top.push({
      title: a.title.slice(0, 200),
      link: a.link,
      source: a.source.name,
      flag: a.source.flag,
      date: a.date ? a.date.toISOString() : null,
      score,
      level: importanceLevel(score)?.label ?? null,
      category: categoryOf(a.source.name),
    });
  }
  return top;
}

export function withSource(items: RawItem[], feed: Feed): Article[] {
  return items.map((item) => ({ ...item, img: null, source: feed }));
}
