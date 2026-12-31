// Limites das placas tectônicas (PB2002, Peter Bird 2003; GeoJSON de Hugo
// Ahlenius/Nordpil, licença ODC-By). Não muda, então fica no próprio site,
// simplificado. Desenhado como linha nativa do ArcGIS, não no canvas: são
// milhares de pontos, caro demais para projetar um a um em cada quadro.

const PLATES_URL = "/data/placas-tectonicas.json";
const FETCH_TIMEOUT_MS = 10000;
export const PLATES_ALTITUDE_M = 50000;

export type PlatePath = [number, number][];

export async function loadPlates(): Promise<PlatePath[]> {
  try {
    const res = await fetch(PLATES_URL, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.paths) ? data.paths : [];
  } catch {
    return [];
  }
}

export function platesGraphic(paths: PlatePath[]) {
  return {
    geometry: {
      type: "polyline",
      hasZ: true,
      spatialReference: { wkid: 4326 },
      paths: paths.map((path) => path.map(([lon, lat]) => [lon, lat, PLATES_ALTITUDE_M])),
    },
    symbol: {
      type: "line-3d",
      // Brilho largo por baixo e linha viva por cima: efeito de brasa.
      symbolLayers: [
        { type: "line", size: 6, material: { color: [255, 30, 0, 0.3] } },
        { type: "line", size: 2, material: { color: [255, 48, 8, 0.95] } },
      ],
    },
  };
}
