import { getGeoIP } from "./geoip";
import { isCrawler } from "./isCrawler";

interface TrackOptions {
  event: string;
  page?: string;
  extra?: string;
}

let geoCache: { country_code?: string; city?: string } | null = null;

const getGeo = async () => {
  if (geoCache) return geoCache;
  try {
    const data = await getGeoIP();
    geoCache = { country_code: data.country_code, city: data.city };
  } catch {
    geoCache = {};
  }
  return geoCache;
};

const send = async (options: TrackOptions & { country_code?: string; city?: string }) => {
  try {
    await fetch("/.netlify/functions/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options),
    });
  } catch {
    // silencioso — tracking nunca deve quebrar o app
  }
};

const isAutomated = () =>
  isCrawler() || (typeof navigator !== "undefined" && navigator.webdriver === true);

/** Marca a chave na sessão; devolve false se ela já existia (evento repetido). */
const firstTimeInSession = (key: string): boolean => {
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
  } catch {
    // sem sessionStorage: envia mesmo assim
  }
  return true;
};

/**
 * Cada aviso vira uma mensagem no Telegram, então só vai uma visita por sessão (com a página
 * de entrada) e cada outro evento uma vez por sessão. Robôs e navegadores automatizados não contam.
 */
export const track = async (options: TrackOptions): Promise<void> => {
  if (isAutomated()) return;
  const key = options.event === "pageview" ? "tracked_visit" : `tracked_${options.event}_${options.page ?? ""}`;
  if (!firstTimeInSession(key)) return;

  const geo = await getGeo();
  await send({ ...options, ...geo });
};

/** Links que saem do site (outro domínio, e-mail ou telefone); a navegação interna não é avisada. */
export function isOutboundHref(href: string, origin: string = window.location.origin): boolean {
  if (/^(mailto|tel):/i.test(href)) return true;
  try {
    const url = new URL(href, origin);
    return /^https?:$/.test(url.protocol) && url.origin !== origin;
  } catch {
    return false;
  }
}

export const trackClick = async (options: TrackOptions & { page: string }): Promise<void> => {
  if (isAutomated() || !isOutboundHref(options.page)) return;
  if (!firstTimeInSession(`tracked_click_${options.page}`)) return;
  const geo = await getGeo();
  await send({ ...options, ...geo });
};
