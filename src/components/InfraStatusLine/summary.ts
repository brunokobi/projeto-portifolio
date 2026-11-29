export interface InfraSummary {
  total: number;
  online: number;
  down: number;
  pending: number;
}

export const isSummary = (data: unknown): data is InfraSummary =>
  !!data &&
  typeof data === "object" &&
  ["total", "online", "down", "pending"].every((k) => typeof (data as Record<string, unknown>)[k] === "number");

export function describeSummary(summary: InfraSummary | null): { color: string; text: string; short: string } {
  if (!summary) return { color: "whiteAlpha.500", text: "Infra própria em produção", short: "Infra própria" };
  if (summary.down > 0) {
    const fora = summary.down === 1 ? "1 serviço fora do ar" : `${summary.down} serviços fora do ar`;
    return { color: "#ff3b3b", text: `Infra própria · ${fora}`, short: `${summary.down} fora do ar` };
  }
  return {
    color: "#42c920",
    text: `Infra própria no ar · ${summary.online} de ${summary.total} serviços online`,
    short: `Infra no ar · ${summary.online}/${summary.total} online`,
  };
}
