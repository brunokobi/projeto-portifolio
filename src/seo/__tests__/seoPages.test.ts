import { describe, expect, it } from "vitest";
import messages from "../../i18n/messages/pt.json";
import { CURRICULO } from "../../data/curriculo";
import { posts } from "../../pages/DevBlog/posts";
import {
  applySeo,
  blocksToHtml,
  buildRedirects,
  buildSeoPages,
  buildSitemap,
  inlineToHtml,
  plainText,
  seoFileFor,
} from "../seoPages";

const pages = buildSeoPages({ messages, curriculo: CURRICULO, posts });
const TEMPLATE =
  '<html><head><!--seo:start--><title>x</title><!--seo:end--></head><body><div id="root"></div></body></html>';

describe("seoPages", () => {
  it("política de privacidade com o aviso de cookies do AdSense no HTML", () => {
    const p = pages.find((x) => x.path === "/privacidade")!;
    expect(p.body).toContain("Política de privacidade");
    expect(p.body).toContain("adssettings.google.com");
    expect(p.body).toContain("policies.google.com/technologies/partner-sites");
  });

  it("home com a apresentação, os projetos e os últimos posts", () => {
    const home = pages.find((x) => x.path === "/")!;
    expect(home.body).toContain(messages.home_title);
    expect(home.body).toContain('href="https://empresas.brunokobi.tech"');
    expect(home.body.match(/href="\/blog\//g)).toHaveLength(5);
  });

  it("gera uma página por rota e por post, com título e descrição próprios", () => {
    const paths = pages.map((p) => p.path);
    expect(paths).toEqual(expect.arrayContaining(["/", "/about", "/projects", "/blog", "/curriculo"]));
    for (const post of posts) expect(paths).toContain(`/blog/${post.slug}`);
    expect(new Set(pages.map((p) => p.title)).size).toBe(pages.length);
    for (const p of pages) expect(p.description.length).toBeGreaterThan(50);
  });

  it("coloca título, endereço oficial, prévia e o texto da página no HTML", () => {
    const post = pages.find((p) => p.path === `/blog/${posts[0].slug}`)!;
    const html = applySeo(TEMPLATE, post);
    expect(html).toContain(`<link rel="canonical" href="https://brunokobi.tech/blog/${posts[0].slug}" />`);
    expect(html).toContain('<meta property="og:type" content="article" />');
    expect(html).toContain('"@type":"BlogPosting"');
    expect(html).toContain(`<h1>`);
    expect(html).not.toContain("<title>x</title>");
  });

  it("escapa HTML e converte negrito, código e itálico", () => {
    expect(inlineToHtml("**a** `<b>` *c*")).toBe("<strong>a</strong> <code>&lt;b&gt;</code> <em>c</em>");
    expect(blocksToHtml([{ type: "list", ordered: true, items: ["x"] }])).toBe("<ol><li>x</li></ol>");
  });

  it("converte links https e ignora links de outros esquemas", () => {
    expect(inlineToHtml("veja [o status](https://status.brunokobi.tech) aqui")).toBe(
      'veja <a href="https://status.brunokobi.tech">o status</a> aqui'
    );
    expect(inlineToHtml("[x](javascript:alert(1))")).toBe("[x](javascript:alert(1))");
    expect(plainText("veja [o status](https://status.brunokobi.tech)")).toBe("veja o status");
  });

  it("não fala em mestrando no texto para buscadores", () => {
    for (const p of pages) expect(`${p.body} ${p.description}`.toLowerCase()).not.toContain("mestrando");
  });

  it("redireciona o netlify.app e serve cada rota pelo HTML gerado", () => {
    const redirects = buildRedirects(pages);
    expect(redirects).toContain("https://brunokobi.netlify.app/* https://brunokobi.tech/:splat 301!");
    expect(redirects).toContain("/about /seo/about.html 200");
    expect(seoFileFor("/")).toBeNull();
  });

  it("lista todas as páginas no sitemap com o domínio oficial", () => {
    const xml = buildSitemap(pages);
    expect(xml.match(/<loc>/g)).toHaveLength(pages.filter((p) => !p.noindex).length);
    expect(xml).not.toContain("netlify.app");
  });

  it("deixa /chat e /map fora do índice e do sitemap", () => {
    const xml = buildSitemap(pages);
    for (const path of ["/chat", "/map"]) {
      expect(pages.find((p) => p.path === path)!.noindex).toBe(true);
      expect(xml).not.toContain(`https://brunokobi.tech${path}<`);
    }
  });

  it("/about linka os 5 posts mais recentes e /blog abre com a introdução", () => {
    const about = pages.find((p) => p.path === "/about")!.body;
    const newest = [...posts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    for (const post of newest) expect(about).toContain(`href="/blog/${post.slug}"`);
    expect(about.match(/href="\/blog\//g)).toHaveLength(5);
    expect(pages.find((p) => p.path === "/blog")!.body).toContain("Aqui eu conto como foram feitos os projetos");
  });

  it("deixa /news fora do índice: meta robots noindex e fora do sitemap", () => {
    const html =
      '<html><head><meta name="robots" content="index, follow, max-image-preview:large" />' +
      '<!--seo:start--><title>x</title><!--seo:end--></head><body><div id="root"></div></body></html>';
    const news = pages.find((p) => p.path === "/news")!;
    const about = pages.find((p) => p.path === "/about")!;
    expect(applySeo(html, news)).toContain('<meta name="robots" content="noindex, follow" />');
    expect(applySeo(html, about)).toContain('<meta name="robots" content="index, follow, max-image-preview:large" />');
    expect(buildSitemap(pages)).not.toContain("https://brunokobi.tech/news<");
  });
});
