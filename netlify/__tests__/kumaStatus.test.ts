import { describe, expect, it } from "vitest";
import { parseKumaSummary } from "../lib/kumaStatus";

const beat = (status: number) => ({ status, time: "2026-11-29 21:50:18.732", msg: "", ping: 40 });

describe("parseKumaSummary", () => {
  it("conta online, fora do ar e aguardando pelo último batimento de cada monitor", () => {
    const json = {
      heartbeatList: {
        "1": [beat(0), beat(1)],
        "2": [beat(1), beat(0)],
        "3": [],
        "4": [beat(2)],
        "5": [beat(1)],
      },
      uptimeList: {},
    };
    expect(parseKumaSummary(json)).toEqual({ total: 5, online: 2, down: 1, pending: 2 });
  });

  it("recusa resposta fora do formato em vez de inventar números", () => {
    expect(parseKumaSummary(null)).toBeNull();
    expect(parseKumaSummary({})).toBeNull();
    expect(parseKumaSummary({ heartbeatList: {} })).toBeNull();
    expect(parseKumaSummary({ heartbeatList: { "1": "x" } })).toBeNull();
  });
});
