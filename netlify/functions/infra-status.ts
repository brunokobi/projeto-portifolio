import type { Handler } from "@netlify/functions";
import { KUMA_HEARTBEAT_URL, parseKumaSummary, type InfraSummary } from "../lib/kumaStatus";

// Resumo da página de status (status.brunokobi.tech) para a linha de status em /projects.
// Busca só essa URL fixa (não é proxy aberto) e guarda o resultado por 60 s.
const CACHE_TTL_MS = 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

let cached: { summary: InfraSummary; fetchedAt: number } | null = null;

const json = (statusCode: number, body: unknown, maxAge: number) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": `public, max-age=${maxAge}`,
  },
  body: JSON.stringify(body),
});

export const handler: Handler = async () => {
  const now = Date.now();
  if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
    return json(200, cached.summary, 60);
  }

  try {
    const res = await fetch(KUMA_HEARTBEAT_URL, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`status respondeu ${res.status}`);
    const summary = parseKumaSummary(await res.json());
    if (!summary) throw new Error("status em formato inesperado");
    cached = { summary, fetchedAt: now };
    return json(200, summary, 60);
  } catch (err) {
    console.error("[infra-status]", err instanceof Error ? err.message : err);
    return json(502, { error: "status indisponível" }, 30);
  }
};
