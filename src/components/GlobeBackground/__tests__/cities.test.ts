import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCityAqi } from "../cities";

const respond = (attributes: object | null) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: attributes ? [{ attributes }] : [] }) }));
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

describe("fetchCityAqi", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("usa medição recente e ignora a de mais de 24h, sem data ou sem estação", async () => {
    respond({ value: 10, lastUpdated: hoursAgo(3) });
    expect(await fetchCityAqi(0, 0)).toBeGreaterThan(0);
    respond({ value: 10, lastUpdated: hoursAgo(30) });
    expect(await fetchCityAqi(0, 0)).toBeNull();
    respond({ value: 10 });
    expect(await fetchCityAqi(0, 0)).toBeNull();
    respond(null);
    expect(await fetchCityAqi(0, 0)).toBeNull();
  });
});
