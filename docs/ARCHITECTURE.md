# Arquitetura

## Visão Geral

```
┌──────────────────────────────────────────┐
│            React App (Vite)              │
│  ┌────────────────────────────────────┐  │
│  │ WeatherBar (botões das camadas)    │  │  ← aparece quando o globo fica pronto
│  ├────────────────────────────────────┤  │
│  │ Pages (Home, About, Blog, ...)     │  │
│  │  └─ Home → GlobeBackground (lazy)  │  │
│  │      ├─ ArcGIS SceneView (globo)   │  │
│  │      ├─ canvas de vento            │  │
│  │      └─ canvas de pins (drawPins)  │  │
│  ├────────────────────────────────────┤  │
│  │ Nav (menu fixo embaixo)            │  │
│  └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
        │                    │
        ▼                    ▼
  Loaders (*.ts)       CustomEvents
  CelesTrak, USGS,     globe<Camada>Toggle
  ArcGIS Living Atlas, (WeatherBar → Globe)
  Open-Meteo, ...
```

## Componentes Principais

### `GlobeBackground` (`src/components/GlobeBackground/index.tsx`)
- **Responsabilidade:** renderizar o globo 3D e todas as camadas.
- **Ciclo de vida:**
  1. Ao montar, dispara satélites, qualidade do ar e incêndios em paralelo e liga o polling de satélites (10s).
  2. Na montagem já baixa os módulos do ArcGIS SDK (com `preconnect` no `index.html`); depois de 3s (fim da animação de abertura) cria o `SceneView`. Ao desmontar, chama `view.destroy()` para liberar o contexto WebGL.
  3. Quando a view fica pronta (`view.when`), chama `markGlobeReady()`, que libera a `WeatherBar` na Home. Quando o globo termina o primeiro carregamento (`whenFalseOnce(view, "updating")`), carrega terremotos, ISS (polling 8s), vulcões, furacões e alertas, e começa a rotação.
  4. Loop de desenho com `requestAnimationFrame` (`drawPins`).
  5. Ao desmontar: limpa timers e intervals e chama `resetGlobeReady()`.

### Loaders (`src/components/GlobeBackground/*.ts`)
- `satellites.ts` — TLEs do CelesTrak + SGP4 (cache de TLE 2h)
- `iss.ts` — wheretheiss.at
- `geo.ts` — cidades (`CITIES`); `cities.ts` — AQI real (OpenAQ via ArcGIS), buscado no primeiro hover de cada cidade
- `hazards.ts` — incêndios (NASA VIIRS via ArcGIS)
- `capAlerts.ts` — alertas CAP (ArcGIS)
- `quakes.ts` — USGS
- `volcanoes.ts` — Smithsonian GVP
- `hurricanes.ts` — Active Hurricanes (ArcGIS)
- `wind.ts` — grade de vento GFS
- `iconScale.ts` — fator de tamanho dos ícones pela altitude da câmera
- Removidos em 02/11/2026 por não estarem em uso: `aircraft.ts` (OpenSky bloqueia CORS), `aurora.ts`, `infrastructure.ts`, `ocean.ts`

## Fluxo de Dados

### Chat (n8n)
```
ChatWidget → POST /api/jarvis-chat { chatInput, sessionId }
          → jarvis-chat.ts (Edge Function; URL real em N8N_WEBHOOK_URL, stream sem o corte de 10 s, timeout 55s)
          → webhook n8n (Chat Trigger → baixa /jarvis/perfil.md → agente único JARVIS)
          ← { output } → ChatWidget exibe (e fala, se áudio ativo)
```

### Voz do JARVIS (Whisper e Piper, na VPS)
```
Microfone → useWhisperRecorder (MediaRecorder + AnalyserNode, para após 1,5s de silêncio)
          → POST https://whisper.brunokobi.tech/inference (multipart, language=pt)
          ← { text } → vira a pergunta do chat
Resposta  → speak() → playPiper(): texto sem markdown, dividido em trechos (1º ≤120, demais ≤400)
          → GET https://tts.brunokobi.tech/tts.mp3?text&lang&speed, um <audio> por trecho
          → falha antes de tocar → Web Speech API (voz do navegador)
```
- O Whisper libera CORS só para o site; o Piper responde `Access-Control-Allow-Origin: *` (áudio público, uma cópia só no cache da Cloudflare). Não há proxy na Netlify
- Leituras do hover (`TextAudio`) usam o mesmo Piper
- `sessionId` único por visita (gerado no frontend) → Memória de Conversa do n8n
- Idioma da UI não é enviado; workflow fixo em português
- Detalhes: [FEATURES.md](./FEATURES.md#-chat-ia-n8n)

### Status da infra (página Projetos)
```
InfraStatusLine → GET /.netlify/functions/infra-status (a cada 60s)
                → infra-status.ts → GET https://status.brunokobi.tech/api/status-page/heartbeat/vpsrafa (cache 60s)
                ← { total, online, down, pending }   (último batimento de cada monitor, netlify/lib/kumaStatus.ts)
Números do dataset e latência do navegador: aba "Projetos" do painel status.brunokobi.tech (fora deste repo)
```

### SEO: HTML por rota gerado no build
```
npm run build
  → plugin seoPages (vite.config.ts, depois do bundle)
      → buildSeoPages (src/seo/seoPages.ts): uma página por rota estática e por post do blog
      → dist/index.html recebe a Home; as outras viram dist/seo/<rota>.html
        (título, descrição, canonical, Open Graph, Twitter Card, JSON-LD e o texto da página dentro de #root)
      → dist/sitemap.xml com todas as páginas indexáveis (sem /news)
      → dist/_redirects começa com o 301 do brunokobi.netlify.app e as regras "/<rota> /seo/<rota>.html 200"
Navegação no app → applyRouteMeta (src/seo/routeMeta.ts) troca título, descrição e canonical
Deploy de produção → netlify/functions/deploy-succeeded.ts → IndexNow com as URLs do sitemap
```
- Números do dataset da Grande Vitória (empresas, sócios, processos): o build lê `GET empresas.brunokobi.tech/estatisticas` (`fetchDatasetCounts` em `vite.config.ts`) e preenche os marcadores `{empresas}`, `{empresasCurto}`, `{socios}` e `{processos}` dos textos (`src/data/datasetNumbers.ts`), no idioma de cada página; se a API falhar, usa `FALLBACK_COUNTS`. Atualizam a cada deploy
- O site não troca o idioma pelo IP quando quem visita é robô de busca ou de prévia de link (`isCrawler`); assim o Google indexa em português
- Títulos e descrições das rotas ficam em `ROUTE_META` (`src/seo/routeMeta.ts`), usados no build e no navegador
- Post novo entra sozinho no sitemap e ganha HTML próprio; a imagem de prévia é `public/og/<slug>.jpg` (1200×630) se existir, senão `public/og/default.jpg`
- Rota nova precisa de uma entrada em `ROUTE_META` e outra em `buildSeoPages`
- A chave do IndexNow é pública por definição: fica em `public/<chave>.txt` e em `netlify/lib/indexNow.ts`
- Google AdSense: o portfólio é o domínio principal (`brunokobi.tech`) cadastrado no AdSense, mas **não exibe anúncios**. Tem só a verificação: `public/ads.txt` (vendedor autorizado `pub-1803671473296579`) e a meta `google-adsense-account` no `<head>` do `index.html`, fora do bloco de SEO, para valer em todas as rotas. Os anúncios aparecem no subdomínio `empresas.brunokobi.tech` (repo `projeto_grande_vitoria_empresas`), só para quem não é assinante. Política de privacidade em `/privacidade` (texto em `src/data/privacidade.ts`, usado na página e no HTML do build), com o aviso de cookies de publicidade que o AdSense exige; link no menu (grupo dos links externos). A primeira revisão do AdSense (03/12/2026) reprovou o site quando ele ainda não tinha essa página
- O `robots.txt` aponta para `https://brunokobi.tech/sitemap.xml` e bloqueia `/seo/` (os arquivos só são servidos pelas rotas)
- `/news`, `/chat` e `/map` ficam fora do índice (`/news` só agrega notícias de terceiros; `/chat` e `/map` quase não têm texto; os dois casos pesam contra no AdSense): `noindex: true` em `ROUTE_META` vira `<meta name="robots" content="noindex, follow">` no HTML gerado e na navegação (`applyRouteMeta`), a página sai do sitemap e o `netlify.toml` manda `X-Robots-Tag: noindex, follow`
- Texto para buscadores além dos posts: `/blog` abre com `BLOG_TAGLINE` e `BLOG_INTRO` (`src/pages/DevBlog/blogIntro.ts`, usados no React e no HTML gerado) e `/about` termina com os 5 posts mais recentes (`LatestPosts` no React, a mesma lista no HTML gerado), que leva o robô aos posts novos

### Tempo Real (Polling)
```
Satélites: loadSatellites() a cada 10s → recalcula posição (TLE em cache 2h)
ISS:       loadIssPosition() a cada 8s
Demais:    carregadas uma vez quando o globo monta
```

### Renderização

#### Canvas de vento
- 700 partículas com advecção por interpolação bilinear; rastro com `destination-in`.

#### Canvas de pins (`drawPins`)
- Cada camada projeta lat/lon para a tela com `view.toScreen()` e só desenha o que está no lado visível (`isFacing`).
- Raios, offsets e fontes são multiplicados por `iconScaleForAltitude(cam.z)`: tamanho cheio até 8.000 km de altitude, metade a partir de 22.000 km.

#### Hover
- Cada camada guarda as posições de tela num ref (`satelliteScreenPosRef`, `quakeScreenPosRef`, `volcanoScreenPosRef`, ...).
- No `pointer-move`, a distância ao ponto < 16px mostra o tooltip.

## State Management

Refs (sem re-render):
- `<camada>ScreenPosRef` — posições projetadas para o hover
- `<camada>EnabledRef` — estado ON/OFF de cada camada
- `hoverInfo` — tooltip (useState)

Eventos (`window.dispatchEvent`, WeatherBar → GlobeBackground):
- `globeSatellitesToggle`, `globeIssToggle`, `globeWildfiresToggle`, `globeCapAlertsToggle`, `globeQuakesToggle`, `globeVolcanoesToggle`, `globeHurricanesToggle`, `globeWindToggle`, `globeNightToggle`, `globeRotationToggle`

Globo pronto:
- `src/utils/globeReady.ts` — `markGlobeReady()` / `resetGlobeReady()` no globo e `useGlobeReady()` na `WeatherBar`

## Performance

- **Canvas compositing:** `destination-in` para os rastros do vento
- **Polling barato dos satélites:** a cada 10s só recalcula a posição; rede só a cada 2h
- **Hover em espaço de tela:** só calcula quando o mouse se move

## Minificação sem renomear identificadores

`build.minify: "esbuild"` com `esbuild.minifyIdentifiers: false` em `vite.config.ts` (desde 02/11/2026): minifica espaços e sintaxe, mas não renomeia identificadores. A renomeação causava `Cannot access X before initialization` em event handlers que liam objetos guardados em refs (foi o que desligou terremotos e o hover dos vulcões no passado). Não ligue `minifyIdentifiers` sem testar o hover no build de produção num navegador com GPU (o Chromium headless usa SwiftShader e o ArcGIS não renderiza o globo nele).
