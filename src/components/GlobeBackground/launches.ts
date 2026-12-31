// Próximos lançamentos de foguetes — Launch Library 2 (The Space Devs), sem
// chave e com CORS. O acesso anônimo tem limite por hora e por IP, por isso o
// cache de 1h fica no localStorage.

const LAUNCHES_URL = "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=20&mode=normal";
const FETCH_TIMEOUT_MS = 15000;
const CACHE_KEY = "globeLaunchesCache";
const CACHE_TTL_MS = 60 * 60 * 1000;
// Precisões da API em que o horário ainda é confiável: segundo, minuto e hora.
const TIME_PRECISIONS = ["SEC", "MIN", "HR"];

export interface Launch {
  name: string;
  provider: string;
  site: string;
  lat: number;
  lon: number;
  net: string;
  exactTime: boolean;
}

export interface LaunchSite {
  site: string;
  lat: number;
  lon: number;
  launches: Launch[];
}

interface ApiLaunch {
  name?: string;
  net?: string;
  status?: { abbrev?: string };
  net_precision?: { abbrev?: string } | null;
  launch_service_provider?: { name?: string } | null;
  pad?: { name?: string; latitude?: number | string; longitude?: number | string; location?: { name?: string } } | null;
}

export function parseLaunches(json: unknown): Launch[] {
  const results = (json as { results?: ApiLaunch[] } | null)?.results;
  if (!Array.isArray(results)) return [];
  return results.flatMap((r) => {
    const lat = parseFloat(String(r.pad?.latitude));
    const lon = parseFloat(String(r.pad?.longitude));
    if (!r.name || !r.net || Number.isNaN(Date.parse(r.net)) || !Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    return [
      {
        name: r.name,
        provider: r.launch_service_provider?.name ?? "",
        site: r.pad?.location?.name ?? r.pad?.name ?? "",
        lat,
        lon,
        net: r.net,
        exactTime: r.status?.abbrev === "Go" && TIME_PRECISIONS.includes(r.net_precision?.abbrev ?? ""),
      },
    ];
  });
}

/** Junta os lançamentos por local (rampas vizinhas viram um ícone só), do mais próximo ao mais distante no tempo. */
export function groupBySite(launches: Launch[], now: number): LaunchSite[] {
  const sites = new Map<string, LaunchSite>();
  [...launches]
    .filter((l) => Date.parse(l.net) > now)
    .sort((a, b) => Date.parse(a.net) - Date.parse(b.net))
    .forEach((l) => {
      const key = l.site || `${l.lat.toFixed(1)},${l.lon.toFixed(1)}`;
      const site = sites.get(key);
      if (site) site.launches.push(l);
      else sites.set(key, { site: l.site, lat: l.lat, lon: l.lon, launches: [l] });
    });
  return [...sites.values()];
}

export function countdown(net: string, now: number): string {
  const min = Math.floor((Date.parse(net) - now) / 60000);
  if (min < 1) return "agora";
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  if (d > 0) return `faltam ${d}d ${h}h`;
  return h > 0 ? `faltam ${h}h ${min % 60}min` : `faltam ${min}min`;
}

export function launchLines(site: LaunchSite, now: number): string[] {
  const next = site.launches.find((l) => Date.parse(l.net) > now);
  if (!next) return [];
  const lines = ["🚀 Próximo lançamento", next.name];
  if (next.provider) lines.push(next.provider);
  if (site.site) lines.push(site.site);
  if (next.exactTime) {
    lines.push(new Date(next.net).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }));
    lines.push(countdown(next.net, now));
  } else {
    lines.push(`${new Date(next.net).toLocaleDateString("pt-BR", { timeZone: "UTC" })} (data a confirmar)`);
  }
  const others = site.launches.filter((l) => Date.parse(l.net) > now).length - 1;
  if (others > 0) lines.push(`+${others} na agenda deste local`);
  return lines;
}

function readCache(): { at: number; launches: Launch[] } | null {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
    return cache && typeof cache.at === "number" && Array.isArray(cache.launches) ? cache : null;
  } catch {
    return null;
  }
}

export async function loadLaunchSites(now = Date.now()): Promise<LaunchSite[]> {
  const cache = readCache();
  if (cache && now - cache.at < CACHE_TTL_MS) return groupBySite(cache.launches, now);
  try {
    const res = await fetch(LAUNCHES_URL, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`Launch Library respondeu ${res.status}`);
    const launches = parseLaunches(await res.json());
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ at: now, launches }));
    } catch {
      // localStorage cheio ou bloqueado: segue sem cache
    }
    return groupBySite(launches, now);
  } catch {
    return cache ? groupBySite(cache.launches, now) : [];
  }
}
