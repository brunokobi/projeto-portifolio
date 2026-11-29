import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../geoip", () => ({ getGeoIP: vi.fn().mockResolvedValue({ country_code: "BR", city: "Vitória" }) }));

import { isOutboundHref, track, trackClick } from "../track";

const sent = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls.map(([, init]) => JSON.parse((init as RequestInit).body as string));

describe("track", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sessionStorage.clear();
    fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("avisa uma visita por sessão, com a página de entrada", async () => {
    await track({ event: "pageview", page: "/" });
    await track({ event: "pageview", page: "/about" });
    await track({ event: "pageview", page: "/blog" });
    expect(sent(fetchMock)).toEqual([{ event: "pageview", page: "/", country_code: "BR", city: "Vitória" }]);
  });

  it("avisa cada outro evento uma vez por sessão", async () => {
    await track({ event: "contact_opened" });
    await track({ event: "contact_opened" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("não avisa visitas de robôs nem de navegadores automatizados", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (compatible; Googlebot/2.1)");
    await track({ event: "pageview", page: "/" });
    vi.restoreAllMocks();
    Object.defineProperty(navigator, "webdriver", { value: true, configurable: true });
    await track({ event: "pageview", page: "/" });
    delete (navigator as { webdriver?: boolean }).webdriver;
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("só avisa cliques em links que saem do site, uma vez por link", async () => {
    await trackClick({ event: "link_click", page: "/projects", extra: "Projetos" });
    await trackClick({ event: "link_click", page: "https://github.com/brunokobi", extra: "GitHub" });
    await trackClick({ event: "link_click", page: "https://github.com/brunokobi", extra: "GitHub" });
    expect(sent(fetchMock).map((p) => p.page)).toEqual(["https://github.com/brunokobi"]);
  });
});

describe("isOutboundHref", () => {
  const origin = "https://brunokobi.tech";

  it("separa links externos da navegação interna", () => {
    expect(isOutboundHref("https://status.brunokobi.tech/", origin)).toBe(true);
    expect(isOutboundHref("mailto:alguem@exemplo.com", origin)).toBe(true);
    expect(isOutboundHref("/blog", origin)).toBe(false);
    expect(isOutboundHref("https://brunokobi.tech/about", origin)).toBe(false);
    expect(isOutboundHref("#topo", origin)).toBe(false);
    expect(isOutboundHref("javascript:void(0)", origin)).toBe(false);
  });
});
