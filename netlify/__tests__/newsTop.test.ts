import { describe, expect, it } from "vitest";
import type { Article, Feed } from "../../src/types";
import { decodeEntities, parseFeedXml, pickTop, withSource } from "../lib/newsTop";

const feed = (name: string): Feed => ({
  name,
  url: `https://${name.toLowerCase().replace(/\W/g, "")}.com/feed`,
  flag: "🌎",
  color: "#fff",
});

const article = (title: string, source: string, hoursAgo = 1, desc = ""): Article => ({
  title,
  link: `https://example.com/${encodeURIComponent(title)}`,
  date: new Date(Date.now() - hoursAgo * 3_600_000),
  img: null,
  desc,
  source: feed(source),
});

describe("parseFeedXml", () => {
  it("lê RSS 2.0 com CDATA, entidades e HTML na descrição", () => {
    const xml = `<?xml version="1.0"?><rss><channel><title>Canal</title>
      <item><title><![CDATA[GPT &amp; Claude: o que mudou]]></title><link>https://a.com/1</link>
        <pubDate>Fri, 04 Dec 2026 10:00:00 GMT</pubDate><description>&lt;p&gt;Resumo &amp;amp; mais&lt;/p&gt;</description></item>
      <item><title>Sem link</title></item>
      <item><title>Modelo novo &#8212; lançado</title><link>https://a.com/2</link></item>
    </channel></rss>`;
    const items = parseFeedXml(xml);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      title: "GPT & Claude: o que mudou",
      link: "https://a.com/1",
      desc: "Resumo & mais",
    });
    expect(items[0].date?.toISOString()).toBe("2026-12-04T10:00:00.000Z");
    expect(items[1].title).toBe("Modelo novo — lançado");
    expect(items[1].date).toBeNull();
  });

  it("lê Atom usando o link alternate", () => {
    const xml = `<feed xmlns="http://www.w3.org/2005/Atom"><title>Blog</title>
      <entry><title type="html">Paper novo</title><link rel="self" href="https://b.com/self"/>
        <link rel="alternate" href="https://b.com/post?a=1&amp;b=2"/><updated>2026-12-03T08:00:00Z</updated>
        <summary>Texto</summary></entry></feed>`;
    expect(parseFeedXml(xml)).toEqual([
      {
        title: "Paper novo",
        link: "https://b.com/post?a=1&b=2",
        date: new Date("2026-12-03T08:00:00Z"),
        desc: "Texto",
      },
    ]);
  });

  it("não quebra com XML vazio ou inválido e limita a 8 itens", () => {
    expect(parseFeedXml("")).toEqual([]);
    expect(parseFeedXml("<html>erro 403</html>")).toEqual([]);
    const many = Array.from(
      { length: 12 },
      (_, i) => `<item><title>T${i}</title><link>https://c.com/${i}</link></item>`
    ).join("");
    expect(parseFeedXml(`<rss>${many}</rss>`)).toHaveLength(8);
  });

  it("decodifica entidades numéricas e nomeadas", () => {
    expect(decodeEntities("a &amp; b &lt;c&gt; &#233; &#x1F916; &bogus;")).toBe(
      "a & b <c> é 🤖 &bogus;"
    );
  });
});

describe("pickTop", () => {
  it("aplica os filtros de /news: spam, notícia antiga e fonte mista sem assunto de IA", () => {
    const old = { ...article("Machine learning em 2024", "OpenAI"), date: new Date("2024-06-01") };
    const items = pickTop([
      article("Oferta imperdível de notebook com desconto", "SWEN.AI"),
      old,
      article("Novo celular dobrável chega ao Brasil", "Tecnoblog"),
      article("Machine learning no SUS: novo estudo", "Tecnoblog"),
      article("OpenAI anuncia novo modelo", "OpenAI"),
    ]);
    expect(items.map((i) => i.title)).toEqual([
      "OpenAI anuncia novo modelo",
      "Machine learning no SUS: novo estudo",
    ]);
  });

  it("ordena pela nota, tira títulos repetidos e limita notícias por fonte", () => {
    const items = pickTop(
      [
        article("Notícia A", "OpenAI", 1),
        article("Notícia B", "OpenAI", 1),
        article("Notícia C", "OpenAI", 1),
        article("notícia a!", "Anthropic", 1),
        article("Notícia D", "SWEN.AI", 50),
      ],
      10,
      2
    );
    expect(items.map((i) => i.source)).toEqual(["OpenAI", "OpenAI", "SWEN.AI"]);
    expect(items[0].score).toBeGreaterThanOrEqual(items[2].score);
    expect(items.every((i) => i.date && i.link.startsWith("https://"))).toBe(true);
  });

  it("respeita o limite e devolve nível e categoria", () => {
    const many = Array.from({ length: 30 }, (_, i) => article(`Item ${i}`, `Fonte ${i}`, i));
    const items = pickTop(many, 5);
    expect(items).toHaveLength(5);
    const [top] = pickTop([article("OpenAI lança GPT novo", "MIT Tech Rev", 1)]);
    expect(top.level).not.toBeNull();
    expect(top.category).toMatchObject({ id: "pesquisa" });
  });

  it("withSource liga os itens ao feed", () => {
    const [a] = withSource(
      [{ title: "x", link: "https://x.com", date: null, desc: "" }],
      feed("Fonte")
    );
    expect(a.source.name).toBe("Fonte");
    expect(a.img).toBeNull();
  });
});
