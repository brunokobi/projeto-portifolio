import { describe, expect, it } from "vitest";
import data from "../../../../public/data/placas-tectonicas.json";
import { platesGraphic, PLATES_ALTITUDE_M, type PlatePath } from "../plates";

const paths = data.paths as unknown as PlatePath[];

describe("placas tectônicas", () => {
  it("têm coordenadas válidas e nenhum trecho atravessa o mapa no meridiano 180", () => {
    expect(paths.length).toBeGreaterThan(200);
    for (const path of paths) {
      expect(path.length).toBeGreaterThan(1);
      path.forEach(([lon, lat], i) => {
        expect(Math.abs(lon)).toBeLessThanOrEqual(180);
        expect(Math.abs(lat)).toBeLessThanOrEqual(90);
        if (i) expect(Math.abs(lon - path[i - 1][0])).toBeLessThan(10);
      });
    }
  });

  it("vira uma linha com altitude", () => {
    expect(platesGraphic([[[1, 2], [3, 4]]]).geometry.paths).toEqual([[[1, 2, PLATES_ALTITUDE_M], [3, 4, PLATES_ALTITUDE_M]]]);
  });
});
