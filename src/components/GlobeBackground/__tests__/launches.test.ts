import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countdown, groupBySite, launchLines, loadLaunchSites, parseLaunches } from "../launches";

const NOW = Date.parse("2027-01-01T00:00:00Z");
const api = (name: string, net: string, extra: object = {}) => ({
  name,
  net,
  status: { abbrev: "Go" },
  net_precision: { abbrev: "MIN" },
  launch_service_provider: { name: "SpaceX" },
  pad: { name: "SLC-4E", latitude: 34.6, longitude: -120.6, location: { name: "Vandenberg" } },
  ...extra,
});

describe("launches", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("descarta lançamento sem coordenada ou data e resposta inválida", () => {
    expect(parseLaunches({ results: [api("A", "2027-01-02T00:00:00Z"), api("B", "x"), api("C", "2027-01-02T00:00:00Z", { pad: null })] })).toHaveLength(1);
    expect(parseLaunches(null)).toEqual([]);
  });

  it("junta por local, ordena por data e tira os que já passaram", () => {
    const sites = groupBySite(
      parseLaunches({ results: [api("Depois", "2027-01-09T00:00:00Z"), api("Antes", "2027-01-03T05:00:00Z"), api("Passado", "2026-12-30T00:00:00Z")] }),
      NOW
    );
    expect(sites).toHaveLength(1);
    expect(sites[0].launches.map((l) => l.name)).toEqual(["Antes", "Depois"]);
    const lines = launchLines(sites[0], NOW);
    expect(lines).toContain("faltam 2d 5h");
    expect(lines).toContain("+1 na agenda deste local");
  });

  it("não mostra contagem quando a data não está confirmada", () => {
    const [site] = groupBySite(parseLaunches({ results: [api("A", "2027-01-31T00:00:00Z", { status: { abbrev: "TBD" } })] }), NOW);
    expect(launchLines(site, NOW).join()).toContain("31/01/2027 (data a confirmar)");
    expect(launchLines(site, NOW).join()).not.toContain("faltam");
  });

  it("formata a contagem", () => {
    expect(countdown("2027-01-01T03:20:00Z", NOW)).toBe("faltam 3h 20min");
    expect(countdown("2027-01-01T00:00:30Z", NOW)).toBe("agora");
  });

  it("usa o cache por 1h e o cache vencido quando a API falha", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ results: [api("A", "2027-01-05T00:00:00Z")] }) });
    vi.stubGlobal("fetch", fetchMock);
    expect(await loadLaunchSites(NOW)).toHaveLength(1);
    expect(await loadLaunchSites(NOW + 60000)).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 429 });
    expect(await loadLaunchSites(NOW + 2 * 3600000)).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
