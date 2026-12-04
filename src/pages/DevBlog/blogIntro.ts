import type { Post } from "./posts";

export const BLOG_TAGLINE =
  "Bastidores técnicos — o que eu construí, o que quebrou e como resolvi.";

export const BLOG_INTRO =
  "Aqui eu conto como foram feitos os projetos que coloquei no ar: o assistente JARVIS com voz, o dataset das empresas da Grande Vitória, a Rafanutri, jogos, mapas em tempo real, pesquisa com grafos e a infraestrutura numa VPS própria. Cada post mostra as decisões, os números reais, o que deu errado no caminho e os limites que ainda ficaram.";

export function latestPosts(posts: Post[], count: number): Post[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, count);
}
