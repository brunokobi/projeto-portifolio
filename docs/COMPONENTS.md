# Componentes Principais

## `GlobeBackground`
**Arquivo:** `src/components/GlobeBackground/index.tsx`  
**Responsabilidade:** globo 3D (ArcGIS SceneView) e todas as camadas de dados em tempo real. Carregado com `lazy()` só na Home.

### Props
Nenhuma.

### Estado
- `hoverInfo` / `hoverCity` (useState) — tooltip e card de cidade
- `<camada>ScreenPosRef` — posições de tela para o hover (`satelliteScreenPosRef`, `issScreenPosRef`, `quakeScreenPosRef`, `volcanoScreenPosRef`, `hurricaneScreenPosRef`, `wildfireScreenPosRef`, `capAlertScreenPosRef`, `cityScreenPosRef`)
- `<camada>EnabledRef` — ON/OFF de cada camada, iniciado do `localStorage` (`globeSatellites`, `globeQuakes`, ...)

### Ciclo de Vida
1. Monta: listeners dos `CustomEvent` da `WeatherBar`; carrega satélites e incêndios (o AQI da cidade é buscado no hover); liga o polling dos satélites (10s).
2. Na montagem: começa a baixar os módulos do ArcGIS SDK. Após 3s (fim da animação de abertura): cria o `SceneView`. Ao desmontar: `view.destroy()`.
3. `view.when`: `markGlobeReady()`. Depois do primeiro carregamento: terremotos, ISS (8s), vulcões, furacões, alertas e rotação.
4. Loop `requestAnimationFrame`: vento + `drawPins()`.
5. Desmonta: limpa timers e intervals e chama `resetGlobeReady()`.

### Funções Chave
- `drawPins()` — desenha todas as camadas no canvas; tamanhos escalados por `iconScaleForAltitude(cam.z)` (`iconScale.ts`)
- `drawHurricaneIcon()` (`hurricanes.ts`) — espiral do furacão; recebe o tamanho da fonte da legenda
- Handler de `pointer-move` — hit test < 16px e tooltip

---

## `WeatherBar`
**Arquivo:** `src/components/WeatherBar/index.tsx`  
**Responsabilidade:** barra fixa no topo com clima local e os botões ON/OFF das camadas do globo.

### Props
| Prop | Tipo | Uso |
|---|---|---|
| `waitForGlobe` | `boolean` | `true` na Home (`App.tsx`): a barra só aparece depois de `markGlobeReady()` |

### Botões
| Ícone | Evento | `detail` |
|---|---|---|
| 🌙 / 🌞 | `globeNightToggle` | modo noite |
| 💨 | `globeWindToggle` | `windEnabled` |
| 🛰 ISS | `globeIssToggle` | `issEnabled` |
| 🌀 | `globeHurricanesToggle` | `hurricanesEnabled` |
| 🌍 | `globeQuakesToggle` | `quakesEnabled` |
| 🌋 | `globeVolcanoesToggle` | `volcanoesEnabled` |
| 🛰️ | `globeSatellitesToggle` | `satellitesEnabled` |
| 🔥 | `globeWildfiresToggle` | `wildfiresEnabled` |
| ⚠️ | `globeCapAlertsToggle` | `capAlertsEnabled` |
| 🌐 | `globeRotationToggle` | rotação do globo |

### Comportamento
- Cada botão grava a escolha no `localStorage` e dispara o `CustomEvent`; o globo atualiza o `EnabledRef` e o loop de desenho respeita.
- O clima não bloqueia a barra: temperatura e cidade aparecem quando o Open-Meteo responde e ficam ocultas se falhar.
- Localização: geolocalização do navegador (timeout 8s) com fallback para `ipapi.co`.
- Celular (abaixo do breakpoint `md`): a cidade some, as camadas ficam num botão "🗺️ Camadas N/11" que abre um popover com o modo noite e uma grade 2×N de botões de 44px (`aria-pressed`). As camadas só aparecem na Home (`waitForGlobe`); nas outras páginas fica só o clima, e sem clima a barra não é renderizada. No desktop a barra continua igual.
- Testes: `__tests__/WeatherBar.test.tsx` (inclui "botões aparecem mesmo com o clima falhando", "na Home espera o globo" e o bloco "no celular"). O `matchMedia` do jsdom é simulado em `src/test/setup.ts`.

---

## `DevBlog`
**Arquivo:** `src/pages/DevBlog/index.tsx`  
**Responsabilidade:** Página de blog com posts

### Sub-componentes
- `PostRenderer` — renderiza Block[] com markdown-lite: `[texto](https://...)` (só https), **negrito**, `código` e *itálico*; o HTML para buscadores (`inlineToHtml` em `src/seo/seoPages.ts`) segue a mesma regra
  - **bold:** `**text**` → `<span style="color: #42c920">`
  - **code:** `` `text` `` → `<code>` monospace
  - **italic:** `*text*` → `<em>`
  - Blocos: `heading`, `paragraph`, `list`, `code`, `hr` e `image` (`src`, `alt`, `caption` opcional; imagens em `public/blog/<post>/`, em WebP)
- `formatPostDate` — data do post sem voltar um dia pelo fuso

### Estrutura
```typescript
interface Post {
  slug: string;
  title: string;
  date: string;      // "AAAA-MM-DD", mostrado por formatPostDate
  tags: string[];
  excerpt: string;
  blocks: Block[];
}

type Block =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "code"; language?: string; code: string }
  | { type: "image"; src: string; alt: string; caption?: string }
  | { type: "hr" };
```

A lista do blog segue a ordem do array `posts`, então post novo entra na posição certa pela data (mais novo primeiro).

### LatestPosts (`src/components/LatestPosts/`)
**Responsabilidade:** no fim de `/about`, lista os posts mais recentes (padrão 5, por data, via `latestPosts` de `src/pages/DevBlog/blogIntro.ts`) com link para cada um e para `/blog`. Título traduzido pela chave `latestPosts` nos 9 idiomas.

### Posts existentes
| Slug | Data | Assunto |
|---|---|---|
| `globo-vento-parado-foguetes-placas` | 31/12/2026 | Globo: vento parado há 2 meses, geração própria a partir do GFS, limite de 24h para vento e AQI, foguetes e placas tectônicas (imagem em `public/blog/globo-camadas/`) |
| `tv-bk-tv-publica-youtube-antena` | 13/12/2026 | TV BK: interface de TV para canais públicos abertos, YouTube ao vivo oficial e antena (Tvheadend); catálogo, controle remoto, guia XMLTV, proteção contra SSRF e as três versões (imagem em `public/blog/tv-bk/`). Antes se chamava `tv-bk-player-listas-m3u`; o endereço antigo redireciona (301 em `public/_redirects`) |
| `jarvis-rosto-de-robo-canvas` | 06/12/2026 | Rosto de robô do JARVIS em canvas: estados, boca com o espectro do Piper, reações, cochilo, cócegas e mau humor (imagem em `public/blog/jarvis-rosto/`) |
| `git-readme-studio-cards-svg-github` | 06/12/2026 | Git README Studio BK: cards SVG para o README do GitHub, regras do proxy camo, contagem só com CSS, modo claro por cor, minijogos e notícias (imagens em `public/blog/git-readme-studio/`) |
| `menace-caixas-de-fosforo` | 04/12/2026 | MENACE (Donald Michie, 1961) recriado em Python: 304 caixas confirmadas, curva de aprendizado e a regra da caixa vazia que trava (gráfico e `menace.py` em `public/blog/menace-caixas-de-fosforo/`) |
| `project-maven-custo-infra-ia` | 04/12/2026 | Project Maven: custo de IA em borda, satélite e nuvem (JWCC, contrato da Palantir) e lições para sistemas comuns (ilustração em `public/blog/project-maven-custo-infra/`) |
| `noticias-ia-tempo-real-54-fontes` | 04/12/2026 | Como funciona o /news: 54 feeds, proxy com allowlist, filtros, nota de importância, tradução e os feeds que falham (print das fontes em `public/blog/noticias-ia-tempo-real/`) |
| `loterias-ia-machine-learning` | 04/12/2026 | Loterias IA: Mega-Sena e Loteca com Machine Learning, validação contra o acaso e resultado honesto (prints do site em `public/blog/loterias-ia/`) |
| `hin-empresas-grafos-heterogeneos` | 04/12/2026 | HIN Empresas: grafo heterogêneo da rede de sócios, GNN (HGT) contra XGBoost e GraphSAGE, preprint no Zenodo e revisão posterior (figuras em `public/blog/hin-empresas/`) |
| `bpf-check-auditorias-sanitarias` | 04/12/2026 | BPF Check: app de auditoria sanitária offline, TCC da Rafaela no Ifes (imagens em `public/blog/bpf-check/`) |
| `frota-onibus-tempo-real` | 04/12/2026 | Ônibus do Rio em tempo real: proxy em Netlify Function, payload compacto, animação e MapLibre × Mapbox (imagens em `public/blog/frota-tempo-real/`) |
| `fullstack-invasion-3d` | 04/12/2026 | Fullstack Invasion 3D: portfólio como jogo em React Three Fiber (imagens em `public/blog/fullstack-invasion-3d/`) |
| `rafanutri-plataforma-nutricionista` | 04/12/2026 | Rafanutri, plataforma criada pela nutricionista Rafaela Soares Souza Kobi: módulos, arquitetura (Next.js + Directus), isolamento, testes e limites (telas da demonstração em `public/blog/rafanutri/`) |
| `seo-react-spa-sem-ssr` | 04/12/2026 | SEO da SPA sem SSR: HTML por rota no build, prévias de link, domínio oficial, idioma para robôs, sitemap e IndexNow (OG em `public/og/seo-react-spa-sem-ssr.jpg`) |
| `status-uptime-kuma` | 29/11/2026 | Painel status.brunokobi.tech: Uptime Kuma, coletor em Python, histórico da VPS, alertas no Telegram/e-mail e custo simulado (prints do painel em `public/blog/status/`) |
| `jarvis-whisper-piper` | 14/11/2026 | Voz do JARVIS com Whisper e Piper na VPS |
| `grande-vitoria-empresas` | 11/11/2026 | Dataset de empresas da Grande Vitória: crescimento da base, atualizações e dificuldades (imagens em `public/blog/grande-vitoria/`) |
| `copa-aspirador` | 07/11/2026 | O jogo Copa Aspirador, em Python no navegador (imagens em `public/blog/copa-aspirador/`) |
| `globo-tempo-real` | 31/10/2026 | Todas as fontes do globo e as APIs que não deram certo |
| `oracle-vps-free-tier` | 20/09/2026 | VPS da Oracle reclamada por ociosidade |

---

## `About`
**Arquivo:** `src/pages/About/index.tsx`  
**Responsabilidade:** Página pessoal com AnimatedStars background

### Styling Template
DevBlog copia esse design:
- AnimatedStars background
- ScaleFade animations
- GREEN (#42c920) accent color
- text-shadow glow effect

---

## `Nav`
**Arquivo:** `src/components/Nav/index.tsx`  
**Responsabilidade:** Navegação principal (barra fixa embaixo)

- Só ícones; o nome aparece num tooltip verde ao passar o mouse (e é falado pelo `TextAudio`). O item da página atual vira uma pílula verde com o nome (o nome some no celular)
- Grupo 1, páginas do site: Home `/`, Sobre `/about`, Projetos `/projects`, JARVIS (abre o chat pelo evento `jarvis:open`; sem `ChatButton` na página, vai para `/chat`), Contato (abre o modal do `ContactForm`), Mapa `/map`, Notícias `/news`, Blog `/blog`
- Grupo 2, links externos (tooltip com "↗"): Portfolio 3D, Empresas GV, Status dos serviços (status.brunokobi.tech), Git README Studio BK (readme.brunokobi.tech), LinkedIn, GitHub. No celular ficam no menu "Mais" (`ExternalLinksMenu`, ícone ⋯), para os itens do site caberem na barra com alvos de toque de 38px
- Respeita a área segura do iPhone (`env(safe-area-inset-bottom)`)
- Idioma: `LanguageMenu`, um botão com a bandeira atual que abre para cima a lista dos 9 idiomas. Na primeira visita o idioma vem do país (GeoIP), como antes
- `Item` (`Nav/Item/index.tsx`) recebe `url` (interno ou `http...`) ou `onClick`. A página ativa vem de `isActivePath` (`Nav/isActivePath.ts`): Home só na raiz, as demais também nas subrotas (`/blog/post` ativa Blog)
- Cabe sem rolagem a partir de 375px de largura

---

## `ChatWidget`
**Arquivo:** `src/components/ChatWidget/index.tsx`  
**Responsabilidade:** UI de chat com o agente n8n: cabeçalho com o JARVIS Core e o status, mensagens, sugestões, indicador de digitando, microfone e campo de texto

- Sem props. Ocupa 100% da altura do contêiner pai (Drawer do `ChatButton` ou página `/chat`)
- Estado local: `messages`, `inputValue`, `isLoading`, `isSpeaking`; o microfone usa `useWhisperRecorder` (Whisper da VPS) e cai para `useSpeechRecognition` quando o navegador não grava áudio; `voiceConversationRef` faz o microfone reabrir depois da resposta a uma pergunta falada
- `sendMessage(text)` serve para o campo, as sugestões e o microfone: adiciona a mensagem, liga o "digitando", chama `generateAIResponse` e fala a resposta
- `generateAIResponse(message)` (função de módulo) faz `POST /api/jarvis-chat` com `{ chatInput, sessionId }`, lê `data.output` e remove a URL do site e "Vamos construir o futuro juntos!"
- `chatSessionId` é gerado uma vez por carregamento da página e mantém a memória de conversa no n8n
- Idioma fixo em pt-BR (o n8n é fixo em português)
- Respostas do assistente renderizadas por `formatMessage` (`formatMessage.tsx`); sugestões em `suggestions.ts`
- Testes: `__tests__/ChatWidget.test.tsx` (sugestões, digitando, formatação, microfone) e `__tests__/formatMessage.test.tsx`
- Detalhes do fluxo: [FEATURES.md](./FEATURES.md#-chat-ia-n8n)

## `RobotFace` e `RobotAvatar`
**Arquivos:** `src/components/ChatWidget/RobotFace.tsx` (desenho), `src/components/ChatWidget/robotFace.ts` (expressões, testadas em `__tests__/robotFace.test.ts`), `src/components/ChatWidget/weatherMood.ts` (tempo local, `__tests__/weatherMood.test.ts`)  
**Responsabilidade:** rosto do JARVIS no cabeçalho do `ChatWidget` (substituiu o `JarvisCore` em 06/12/2026) e o avatar das mensagens

- Props: `state: JarvisState` (`'idle' | 'thinking' | 'speaking' | 'listening'`, tipo exportado de `robotFace.ts`), `size?: number` (altura; padrão 56; a largura é 1,3 × a altura)
- Visor retangular escuro com linhas de varredura, dois olhos em cápsula com brilho, boca e antena, tudo em verde `#42c920`. Desenho próprio, sem copiar personagem de terceiros
- Expressões (`faceFrame`): `idle` sorri, pisca a cada 4,2 s e os olhos seguem o ponteiro; `listening` olhos maiores e boca em "o"; `thinking` olhos para cima e reticências; `speaking` boca de equalizador com 7 barras
- Falando com o Piper, as barras seguem o espectro real (`getPiperAnalyser()` + `mouthBars`, mais altas no centro); com a voz do navegador são animadas
- Desenha com `requestAnimationFrame` direto no canvas, lendo o estado de um ref (trocar de estado não reinicia a animação); respeita `prefers-reduced-motion` (sem piscar, sem seguir o ponteiro)
- Reações (`reaction?: { type, id }`; um `id` novo dispara de novo): `wink` (piscadinha, 1,4 s), `heart` (olhos de coração rosa, 2,6 s), `cry` (sobrancelhas tristes, lágrima azul e boca triste, 3,4 s), `hurricane` (olhos em espiral girando, 3,2 s), `ufo` (disco voador cruzando o visor com feixe de luz, 3,6 s) e `angry` (emburrado depois de cócegas demais, 3 s). Falando, a boca continua sendo o equalizador; a reação muda só os olhos
- Regras em `robotFace.ts`: `reactionForQuestion` (elogio → coração; furacão/ciclone/tufão → espiral; ovni/disco voador/alien/🛸 → disco), `reactionForReply` (erro ou "desculpe" → choro; furacão; disco; emoji ou "haha/kkk" → piscadinha; resposta com menos de 240 caracteres → piscadinha em 20% das vezes) e `nextReaction` (não repete a mesma reação seguida, menos o choro)
- Sozinho, parado, o disco voador passa pelo visor a cada 1 a 2 minutos
- Cócegas: com o mouse em cima do rosto (`onPointerEnter`), olhos viram ">" e "<", a boca abre rindo e o rosto treme (`tickleShake`). Ao sair, se o mouse ficou pelo menos `TICKLE_MIN_MS` (300 ms), solta a reação de coração (`reactionAfterTickle`). Na reação de coração, um coraçãozinho rosa sobe do rosto pelo visor
- Cócegas demais (`tickleMood`): mouse parado em cima por `ANGRY_HOVER_MS` (4 s) ou `ANGRY_TICKLES` (4) entradas em `ANGRY_WINDOW_MS` (20 s) deixam o JARVIS bravo: olhos vermelhos achatados, sobrancelhas franzidas, boca em zigue-zague, fumaça saindo da antena e tremida mais forte. Ao sair bravo, em vez do coração vem a reação `angry` (3 s) e a contagem zera
- `sleeping`: olhos fechados, boca reta, antena apagada e "z" subindo. O `ChatWidget` liga depois de `SLEEP_AFTER_MS` (2 min) sem mouse, toque ou tecla e mostra "Cochilando... mexa o mouse"; qualquer movimento acorda
- Tempo local (`weather?: WeatherMood`, de `weatherMood.ts`, desde 07/12/2026): `rain` (gotas azuis caindo no fundo do visor), `storm` (mais gotas e um clarão a cada 5,5 s), `snow` (flocos lentos), `hot` (bochechas coradas e gota de suor escorrendo a cada 6 s) e `cold` (geada nos cantos e um arrepio a cada 7 s). O `ChatWidget` recebe o humor de `generateGreeting()`, que usa o Open-Meteo da posição do visitante (só com a permissão de localização). Tempo vale mais que temperatura: tempestade > chuva/garoa > neve > calor (≥ 30 °C) > frio (≤ 12 °C). A saudação ganha um comentário curto sorteado entre dois por humor (`weatherComment`), só quando há um humor; sem cidade no Nominatim, diz "Aí agora faz..." em vez de "Seu Local"
- `weatherKind` traduz o código WMO: pancadas de chuva (80 a 82) são chuva; antes caíam no intervalo da neve e apareciam como "neve"
- Atributos `data-state`, `data-reaction`, `data-sleeping` `data-tickled` (`laugh`, `angry` ou `false`) e `data-weather` no canvas (usados nos testes)
- `RobotAvatar`: SVG estático de 32 px usado ao lado das mensagens do JARVIS (antes era um GIF de outro site)

## `ChatButton`
**Arquivo:** `src/components/ChatButton/index.tsx`  
**Responsabilidade:** botão flutuante (canto inferior direito) que abre o `ChatWidget` num Drawer do Chakra

- Sem props; controla abertura com `useDisclosure`
- Renderizado em `App.tsx` em todas as páginas, exceto `/news`; fica oculto em `/chat`, onde o chat já está aberto na página
- No celular tem 48px e fica a 12px da borda, logo acima do menu; o ícone é o rosto animado do JARVIS (`RobotFace` em repouso, 30px): pisca, segue o mouse e ri de cócegas no hover
- Balão "Posso ajudar? 👋" (`hint.ts`): depois de 20 s na mesma página, o botão acena (só sem `prefers-reduced-motion`), o rosto pisca e o balão aparece por 12 s. Uma vez por visitante (`localStorage` `jarvis-hint-seen`); não aparece em `/chat`, com o chat aberto nem para robôs de busca. Clicar no balão abre o chat; eventos `jarvis_hint_shown` e `jarvis_opened_from_hint` no `track`. Textos `jarvis_hint`/`jarvis_hint_close` nos 9 idiomas
- O `ChatWidget` também é usado standalone na rota `/chat` (`src/pages/Chat.tsx`)
- Escuta o evento `jarvis:open` em `window` (disparado por `openJarvisChat()`, `ChatButton/openJarvisChat.ts`) e abre a gaveta; é o que o item JARVIS do menu usa

---

## `Home`
**Arquivo:** `src/pages/Home/index.tsx`  
**Responsabilidade:** apresentação com o globo ao fundo e as frases digitadas

- As frases vêm de `PHRASE_IDS` (`frase_1` a `frase_10` dos arquivos de idioma), na ordem de exibição; o texto de cada uma está nos 9 idiomas
- `useTypewriter(strings, { speed, deleteSpeed, pauseMs, gapMs, paused })` (`src/hooks/useTypewriter.ts`) devolve `{ text, index }`: digita a 70 ms por letra, segura a frase inteira 3,8 s, apaga a 40 ms por letra e deixa a linha vazia 0,6 s antes da próxima. Com `paused` (mouse em cima das frases) a frase não é apagada. A animação só reinicia quando o texto das frases muda (troca de idioma)
- Cursor verde piscando (`keyframes` do Emotion, 1 s)
- Voz: ao abrir, fala o nome e só a primeira frase; o hover nas frases fala a frase da tela
- Abaixo do globo (31/12/2026): `HomeIntro` (`src/components/HomeIntro/`), com apresentação (`home_p1` a `home_p3`), três projetos e os últimos posts. É `lazy()` porque traz o texto de todos os posts. O botão `home_more`, pequeno no canto inferior esquerdo para não disputar com o globo, rola até ele: o globo captura a roda do mouse. `HomeIntro/content.ts` guarda os ids e links, usados também no HTML para buscadores (`seoPages.ts`)

## `Projects`
**Arquivo:** `src/pages/Projects/index.tsx`  
**Responsabilidade:** cards dos projetos (`ProjectCard`) e a linha de status da infra (`InfraStatusLine`, link para status.brunokobi.tech) no topo

O print de cada projeto fica numa moldura 16:9 com `objectFit="contain"` (desde 06/12/2026): prints altos ou muito largos aparecem inteiros, sem esticar a altura do card. Prints novos devem sair em 1280×720 (os muito largos foram recortados para 16:9).

- Cada card tem título e descrição nos arquivos de idioma (`projectNt`/`projectNd`), imagem em `src/assets/img/`, demo, código e tags
- Ordem atual: Dataset Grande Vitória (`project16`), JARVIS (`project14`), Copa Aspirador (`project19`), Tabela ACFDV, Letrinhas Mágicas, Frota Realtime, Arkon, Mega-Sena IA, BPF Check, Portfólio 3D e os projetos da faculdade
- O perfil do JARVIS lista todos os `projectNt`/`projectNd`, então card novo ou alterado entra no que ele sabe no próximo deploy

---

## Componentes UI (Chakra)

### Used Throughout
- `Button` — toggles, CTAs
- `Box` — layout containers
- `VStack`, `HStack` — flex layouts
- `Text` — typography
- `Link` — routing

### Custom Colors
- `greenAccent: #42c920` — brand primary
- Tema light/dark via Chakra provider

---

## Estrutura de Pastas

```
src/
├── components/
│   ├── GlobeBackground/
│   │   ├── index.tsx        (globo + drawPins + hover)
│   │   ├── satellites.ts    (CelesTrak + SGP4)
│   │   ├── iss.ts
│   │   ├── cities.ts, geo.ts
│   │   ├── hazards.ts       (incêndios, PM2.5 → AQI)
│   │   ├── capAlerts.ts
│   │   ├── quakes.ts
│   │   ├── volcanoes.ts
│   │   ├── hurricanes.ts
│   │   ├── wind.ts
│   │   ├── iconScale.ts     (tamanho dos ícones pelo zoom)
│   │   └── __tests__/
│   ├── ChatWidget/
│   │   ├── index.tsx
│   │   ├── RobotFace.tsx
│   │   └── robotFace.ts
│   ├── WeatherBar/
│   ├── Nav/
│   └── ...
├── pages/
│   ├── Home/index.tsx
│   ├── About/
│   ├── DevBlog/ (index.tsx, PostRenderer.tsx, formatPostDate.ts, posts.ts; imagens dos posts em public/blog/)
│   └── ...
├── hooks/useChatWithAudio.ts
├── utils/
│   ├── globeReady.ts        (sinal "globo pronto" para a WeatherBar)
│   ├── generateGreeting.ts, textToSpeech.ts, geoip.ts, ...
└── routes/index.tsx
```
