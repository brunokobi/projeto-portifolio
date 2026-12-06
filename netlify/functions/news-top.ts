import type { Handler } from "@netlify/functions";
import { FEEDS } from "../../src/pages/News/newsConstants";
import { parseFeedXml, pickTop, withSource, type TopNews } from "../lib/newsTop";

// As 10 notícias de IA mais importantes agora, já filtradas e pontuadas com as mesmas regras de /news.
// Usado pelo card de notícias do Git README Studio. Só busca os feeds fixos de FEEDS (não é proxy).
// Cache: 30 min na memória da instância e na CDN da Netlify, para não buscar 54 feeds a cada acesso.
const CACHE_TTL_MS = 30 * 60 * 1000;
const FETCH_TIMEOUT_MS = 7000;
const LIMIT = 10;

let cached: { data: TopNews; fetchedAt: number } | null = null;

const respond = (statusCode: number, body: unknown, maxAge: number) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": `public, max-age=${Math.min(maxAge, 600)}`,
    "Netlify-CDN-Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}`,
  },
  body: JSON.stringify(body),
});

async function collect(): Promise<TopNews> {
  const results = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const res = await fetch(feed.url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; BrunoKobiPortfolio/1.0)",
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`${feed.name}: ${res.status}`);
      return withSource(parseFeedXml(await res.text()), feed);
    })
  );
  const ok = results.filter((r) => r.status === "fulfilled");
  const articles = ok.flatMap(
    (r) => (r as PromiseFulfilledResult<ReturnType<typeof withSource>>).value
  );
  return {
    generatedAt: new Date().toISOString(),
    feeds: { total: FEEDS.length, ok: ok.length },
    items: pickTop(articles, LIMIT),
  };
}

export const handler: Handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
      },
      body: "",
    };
  }
  const now = Date.now();
  if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
    return respond(200, cached.data, 1800);
  }
  try {
    const data = await collect();
    if (!data.items.length)
      throw new Error(`nenhuma notícia (${data.feeds.ok}/${data.feeds.total} feeds responderam)`);
    cached = { data, fetchedAt: now };
    return respond(200, data, 1800);
  } catch (err) {
    console.error("[news-top]", err instanceof Error ? err.message : err);
    if (cached) return respond(200, cached.data, 300); // melhor notícia um pouco velha do que nenhuma
    return respond(502, { error: "notícias indisponíveis" }, 60);
  }
};
