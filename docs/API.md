# APIs Externas

## 🌋 USGS Earthquake Hazards Program

> **Ativo:** carregado uma vez quando o globo termina de montar (`loadQuakes()` em `GlobeBackground/index.tsx`).

**Endpoint:** `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson`  
**Método:** GET  
**Autenticação:** Nenhuma  
**Rate Limit:** Nenhum declarado (público)  
**CORS:** ✅ Habilitado  
**Timeout:** 10s  

### Response Format
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "properties": {
        "mag": 5.5,
        "place": "35 km NNE of Ruteng, Indonesia",
        "time": 1789954896315,
        "url": "https://earthquake.usgs.gov/..."
      },
      "geometry": {
        "type": "Point",
        "coordinates": [120.5793, -8.307, 10]
      }
    }
  ]
}
```

### Filtro
- Magnitude: ≥ 4.5
- Tempo: últimas 24h

### Uso no Código
```typescript
import { loadQuakes, parseQuakes } from './quakes';
const quakes = await loadQuakes();
```

---

## 🛰 wheretheiss.at

**Endpoint:** `https://api.wheretheiss.at/v1/satellites/25544`  
**Método:** GET  
**Autenticação:** Nenhuma  
**Rate Limit:** ~60 req/min (inferido)  
**CORS:** ✅ Habilitado  
**Timeout:** 10s  
**Polling:** 8s (custom interval)

### Response Format
```json
{
  "name": "ISS (ZARYA)",
  "id": 25544,
  "latitude": 51.6442,
  "longitude": -74.6961,
  "altitude": 408.75,
  "velocity": 27598.86,
  "visibility": "daylight",
  "footprint": 2388.72,
  "timestamp": 1790475000
}
```

### Uso no Código
```typescript
import { loadIssPosition, parseIssPosition } from './iss';
const iss = await loadIssPosition();
```

---

## 🌋 Vasturiano Volcanoes Dataset

**URL:** `https://gist.githubusercontent.com/vasturiano/3c27138769a04d1780562ce04afbedf2/raw/.../world_volcanoes.json`  
**Autor:** Vasturiano (globe.gl creator)  
**Fonte:** Oregon State University volcano database  
**Total de Entries:** 425 vulcões  
**Autenticação:** Nenhuma  
**CORS:** ✅ Habilitado  
**Timeout:** 10s  
**Atualização:** Manual (não é live feed)

### Response Format
```json
[
  {
    "name": "Abu",
    "country": "Japan",
    "type": "Shield",
    "lat": 34.5,
    "lon": 131.6,
    "elevation": 641
  },
  ...
]
```

### Volcano Types
- Shield
- Cinder
- Composite
- Caldera
- Etc.

### Uso no Código
```typescript
import { loadVolcanoes, parseVolcanoes } from './volcanoes';
const volcanoes = await loadVolcanoes();
```

---

## ArcGIS Living Atlas (feeds ao vivo)

**Base:** `https://services9.arcgis.com/RHVPKKiFTONKtxq3/arcgis/rest/services/<serviço>/FeatureServer/<camada>/query`  
**Autenticação:** nenhuma  
**CORS:** ✅ liberado (não precisa de proxy)

| Serviço | Uso | Arquivo | Filtro |
|---|---|---|---|
| `Active_Hurricanes_v1` (camada 1) | Furacões (NHC + JTWC) | `hurricanes.ts` | observação mais recente por `STORMID` |
| `Satellite_VIIRS_Thermal_Hotspots_and_Fire_Activity` (0) | Incêndios | `hazards.ts` | `hours_old<=6 AND confidence='high' AND frp>=10`, até 500 |
| `CAP_Alerts_Feed` (0) | Alertas de emergência | `capAlerts.ts` | centroide da área (`returnCentroid`) |
| `Air_Quality_PM25_Latest_Results` (0) | AQI das cidades | `cities.ts`, `hazards.ts` | estação a até 50 km; leituras das últimas 48h |

Os furacões têm cache em memória de 60s em `loadHurricanes()`. O RSS da NOAA deixou de ser usado em 08/10/2026 e o proxy `noaa.ts` / `/api/noaa/*` foi removido em 02/11/2026.

---

## CelesTrak (satélites)

**Endpoint:** `https://celestrak.org/NORAD/elements/gp.php?GROUP=<grupo>&FORMAT=tle`  
**Grupos usados:** `gps-ops`, `galileo`, `weather`  
**Autenticação:** nenhuma  
**CORS:** ✅ liberado  
**Formato:** TLE em texto (3 linhas por satélite)

- A posição é calculada no navegador com SGP4 (`satellite.js`).
- O CelesTrak atualiza os grupos a cada ~2h e pede para não consultar com mais frequência. Por isso o TLE fica em cache por 2h; o polling de 10s só recalcula a posição.
- Às vezes responde 200 com uma mensagem de texto em vez de TLE. Nesse caso o cache anterior é mantido.
- O grupo `starlink` foi retirado (o CelesTrak retornava 403).

---

## Vento (GFS)

**Endpoint:** `https://vento.brunokobi.tech/vento.json` (nginx na VPS, CORS liberado, cache de 30 min)  
**Formato:** duas grades 360×181 (componentes U e V do vento a 1°), mesmo formato do earth.nullschool, com `refTime` e `validTime` no cabeçalho  
**Atualização:** de hora em hora, pelo `gerar_vento.py` na VPS (origem: NOMADS/NOAA); previsão a mais de 24h de agora é descartada

---

## Lançamentos (Launch Library 2)

**Endpoint:** `https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=20&mode=normal`  
**Limite:** acesso anônimo limitado por hora e por IP; cache de 1h no `localStorage`

---

## ArcGIS JavaScript SDK

**Importado via:** `<script>` tag no HTML (CDN)  
**Versão:** 4.x  
**Docs:** `https://developers.arcgis.com/javascript/latest/`

### Classes Usadas
- `esri/Map` — Mapa base
- `esri/views/SceneView` — Visualização 3D
- `esri/Graphic` — Pins/shapes renderizados
- `esri/layers/GraphicsLayer` — Container pra graphics

### Canvas Layers
- Custom canvas rendering via `View.layerId` system
- Não há classe específica; custom code com canvas context

---

## Serviços próprios na VPS (Oracle Cloud, atrás da Cloudflare)

| Serviço | Endpoint | Usado por | Observações |
|---------|----------|-----------|-------------|
| Chat JARVIS (n8n) | `POST /api/jarvis-chat` `{chatInput, sessionId}` → `{output}` | `ChatWidget` | Edge Function (`netlify/edge-functions/jarvis-chat.ts`) esconde a URL real (`N8N_WEBHOOK_URL`); resposta em stream (sem o corte de 10 s das Functions), timeout 55s |
| Piper TTS | `GET https://tts.brunokobi.tech/tts.mp3?text&lang&speed` → MP3 | `src/utils/piperTts.ts` | pt, en, es, fr, de, ru, ar; 1.200 caracteres por pedido; 30 sínteses/min por IP; cache de 30 dias na Cloudflare; `GET /health` lista as vozes |
| Whisper | `POST https://whisper.brunokobi.tech/inference` (multipart: `file`, `language`, `response_format=json`) → `{text}` | `src/hooks/useWhisperRecorder.ts` | whisper.cpp (modelo base); aceita `prompt` (vocabulário, até 500 caracteres); timeout de 30s no cliente |
| Status da infra | `GET /.netlify/functions/infra-status` → resumo do `GET https://status.brunokobi.tech/api/status-page/heartbeat/vpsrafa` | `InfraStatusLine` | A function busca só essa URL e guarda por 60 s |
| Top notícias de IA | `GET /.netlify/functions/news-top` → `{generatedAt, feeds:{total,ok}, items:[{title, link, source, flag, date, score, level, category}]}` | Card de notícias do Git README Studio (`readme.brunokobi.tech/api/news`) | Busca os feeds fixos de `FEEDS`, aplica os mesmos filtros e a mesma nota de `/news` (`netlify/lib/newsTop.ts`), sem tradução; top 10 com no máximo 2 por fonte; cache de 30 min na instância e na CDN (`Netlify-CDN-Cache-Control`), CORS liberado |
| Dataset Grande Vitória | `GET https://empresas.brunokobi.tech/estatisticas` (no build, `vite.config.ts`) | textos com os números do dataset (Home, projetos, perfil do JARVIS, SEO) | A API não libera CORS; o navegador não chama |

O Piper responde `Access-Control-Allow-Origin: *` (áudio público, uma cópia só no cache da Cloudflare). O chat e o Whisper liberam CORS apenas para `brunokobi.tech`, `www.brunokobi.tech`, `brunokobi.netlify.app` e `localhost:3000`.

---

## Resumo de Rate Limits

| API | Limit | Janela | Ação se Exceder |
|-----|-------|--------|-----------------|
| USGS | Ilimitado | - | N/A |
| wheretheiss | ~60 req/min | 1 min | Retry com backoff |
| Open-Meteo | 10k/dia | 24h | Fallback: [] |
| Vasturiano (vulcões) | ~1000 req/min (inferido) | 1 min | Fallback: [] |
| ArcGIS Living Atlas | Não documentado | - | Fallback: [] (furacões: último cache) |
| CelesTrak | ~1 consulta por grupo a cada 2h | 2h | Mantém o TLE em cache |
| Piper TTS (próprio) | 30 sínteses novas por IP | 1 min | 429 → voz do navegador |

---

## Error Handling

Todos os loaders implementam:
```typescript
try {
  const res = await fetch(URL, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) return [];
  return parse(await res.json());
} catch {
  return []; // Silent fail
}
```

Nenhuma exception propaga; o globo continua renderizando mesmo se 1 API falhar.
