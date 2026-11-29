export const KUMA_HEARTBEAT_URL = "https://status.brunokobi.tech/api/status-page/heartbeat/vpsrafa";

export interface InfraSummary {
  total: number;
  online: number;
  down: number;
  pending: number;
}

const UP = 1;
const DOWN = 0;

/** Resume o último batimento de cada monitor da página pública do Uptime Kuma. */
export function parseKumaSummary(json: unknown): InfraSummary | null {
  if (!json || typeof json !== "object") return null;
  const list = (json as { heartbeatList?: unknown }).heartbeatList;
  if (!list || typeof list !== "object") return null;

  const monitors = Object.values(list as Record<string, unknown>);
  if (monitors.length === 0 || !monitors.every(Array.isArray)) return null;

  const summary: InfraSummary = { total: monitors.length, online: 0, down: 0, pending: 0 };
  for (const beats of monitors as { status?: unknown }[][]) {
    const status = beats.at(-1)?.status;
    if (status === UP) summary.online++;
    else if (status === DOWN) summary.down++;
    else summary.pending++;
  }
  return summary;
}
