// Conteúdo dos posts do blog dev — array simples versionado no git, sem CMS.
// Formato "markdown-lite": [link](https://...), **negrito**, `código inline`, *itálico* dentro de
// paragraph/list são renderizados pelo PostRenderer (ver renderInline).
// Nunca colocar IP/chave/dado sensível real aqui — sempre placeholder.

export type Block =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "code"; language?: string; code: string }
  | { type: "image"; src: string; alt: string; caption?: string }
  | { type: "hr" };

export interface Post {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  excerpt: string;
  blocks: Block[];
}

export const posts: Post[] = [
  {
    "slug": "globo-vento-parado-foguetes-placas",
    "title": "O vento do meu globo estava parado há dois meses (e o que entrou no mapa depois disso)",
    "date": "2026-12-31",
    "tags": [
      "Dados Abertos",
      "NOAA",
      "Python",
      "ArcGIS",
      "TypeScript",
      "3D"
    ],
    "excerpt": "Fui conferir as fontes de dados do globo 3D da home e descobri que o vento mostrado como atual era de outubro. Agora ele vem direto do modelo GFS da NOAA, e o mapa ganhou lançamentos de foguetes e placas tectônicas.",
    "blocks": [
      {
        "type": "paragraph",
        "text": "O fundo da home deste site é um globo 3D com dados públicos: satélites, terremotos, incêndios, furacões, vento. Hoje resolvi conferir, uma por uma, se todas as fontes ainda estavam funcionando. Quase todas estavam. O **vento** respondia sem nenhum erro, só que com dados de 31 de outubro: fazia dois meses que o mapa mostrava o mesmo vento como se fosse o de agora."
      },
      {
        "type": "image",
        "src": "/blog/globo-camadas/placas-tectonicas.webp",
        "alt": "Globo 3D com os limites das placas tectônicas em vermelho, vulcões em laranja nos Andes e na América Central e as partículas de vento",
        "caption": "O globo com a camada de placas ligada: os vulcões se alinham com os limites das placas nos Andes, na América Central e no Caribe."
      },
      {
        "type": "heading",
        "level": 2,
        "text": "Resumo"
      },
      {
        "type": "list",
        "items": [
          "**Vento:** agora sai do modelo GFS da NOAA, convertido na minha VPS, com tarefa agendada de hora em hora.",
          "**Qualidade do ar:** medições com mais de 24 horas deixaram de aparecer.",
          "**🚀 Lançamentos de foguetes:** próximos lançamentos em cada base, pela Launch Library 2.",
          "**🧩 Placas tectônicas:** os limites das placas em vermelho fogo, para ligar no botão da barra do topo.",
          "**A lição:** uma fonte que responde 200 pode estar quebrada. É preciso conferir a data do dado."
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "O erro que não dava erro"
      },
      {
        "type": "paragraph",
        "text": "A grade de vento vinha de um repositório público do GitHub que republicava o GFS. O repositório parou de ser atualizado, mas o arquivo continuou lá: a requisição respondia 200, o formato estava certo e as partículas continuavam andando pela tela. Nada no código tinha motivo para reclamar."
      },
      {
        "type": "paragraph",
        "text": "O mesmo problema aparecia, em menor escala, na **qualidade do ar**. O card das cidades mostrava a última medição da estação mais próxima, sem olhar quando ela foi feita. No Rio de Janeiro, a última era de 20 dias atrás. Em Buenos Aires, de quase 18."
      },
      {
        "type": "heading",
        "level": 2,
        "text": "Vento direto da fonte"
      },
      {
        "type": "paragraph",
        "text": "Em vez de trocar um intermediário por outro, passei a gerar o arquivo. A NOAA distribui as rodadas do **GFS** pelo servidor NOMADS, que tem um filtro para baixar só as variáveis necessárias. Pedindo apenas o vento a 10 metros na grade de 1°, o download fica em torno de 160 KB."
      },
      {
        "type": "paragraph",
        "text": "O arquivo vem em **GRIB2**, um formato binário de meteorologia que o navegador não lê. Um script em Python com a biblioteca `eccodes` (do ECMWF, o centro europeu de previsão) faz a conversão:"
      },
      {
        "type": "list",
        "items": [
          "Procura a rodada mais nova do modelo, que sai a cada 6 horas, e volta para a anterior se ela ainda não foi publicada.",
          "Escolhe a previsão mais próxima da hora atual, em passos de 3 horas.",
          "Confere o tamanho da grade (360×181) e descarta valores impossíveis.",
          "Grava num arquivo temporário e só então substitui o publicado. Se algo falhar no meio, o anterior continua valendo."
        ]
      },
      {
        "type": "paragraph",
        "text": "O JSON leva no cabeçalho a hora da rodada e a hora para a qual a previsão vale. É isso que permite ao site recusar vento velho:"
      },
      {
        "type": "code",
        "language": "typescript",
        "code": "const MAX_AGE_MS = 24 * 60 * 60 * 1000;\n\nexport function isWindFresh(json: unknown, now: number): boolean {\n  const validTime = (json as { header?: { validTime?: string } }[] | null)?.[0]?.header?.validTime;\n  return Math.abs(now - Date.parse(validTime ?? \"\")) < MAX_AGE_MS;\n}"
      },
      {
        "type": "paragraph",
        "text": "Se a geração parar por mais de um dia, o globo fica sem vento. Prefiro uma camada vazia a uma camada errada. A qualidade do ar ganhou a mesma regra de 24 horas."
      },
      {
        "type": "heading",
        "level": 2,
        "text": "🚀 Lançamentos de foguetes"
      },
      {
        "type": "paragraph",
        "text": "A **Launch Library 2**, do The Space Devs, lista os próximos lançamentos do mundo todo, sem chave e com CORS liberado. No globo, cada base vira um ícone. Ao passar o mouse aparecem o foguete, a empresa, o local e a data."
      },
      {
        "type": "paragraph",
        "text": "Data de lançamento muda bastante, e a API informa o quanto ela é precisa. Por isso a contagem regressiva só aparece quando o lançamento está confirmado e com horário definido. Nos outros casos, o card diz \"data a confirmar\". Como o acesso sem chave tem limite de consultas, a resposta fica guardada no navegador por uma hora."
      },
      {
        "type": "heading",
        "level": 2,
        "text": "🧩 Placas tectônicas"
      },
      {
        "type": "paragraph",
        "text": "Os limites vêm do modelo **PB2002**, publicado por Peter Bird em 2003, na versão em GeoJSON de [Hugo Ahlenius](https://github.com/fraxen/tectonicplates) (licença ODC-By). Esse dado não muda de um dia para o outro, então fica no próprio site: simplifiquei as linhas e o arquivo caiu de 226 KB para 36 KB."
      },
      {
        "type": "paragraph",
        "text": "As outras camadas são desenhadas num `<canvas>` por cima do globo, ponto a ponto, a cada quadro. Com cerca de 2.400 pontos, as placas pesariam demais nesse esquema, então são uma linha 3D nativa do ArcGIS: um traço largo e transparente por baixo e um fino e vivo por cima, que dá o efeito de brasa."
      },
      {
        "type": "paragraph",
        "text": "Ela começa desligada para não poluir o mapa. Vale ligar junto com os vulcões e os terremotos: fica fácil ver por que eles acontecem onde acontecem."
      },
      {
        "type": "heading",
        "level": 2,
        "text": "O que ficou de lição"
      },
      {
        "type": "list",
        "items": [
          "**Status 200 não é saúde.** Para dado em tempo real, a pergunta certa é \"de quando é isso?\".",
          "**Todo dado precisa carregar a própria data**, e quem mostra precisa olhar para ela.",
          "**Intermediário gratuito some sem avisar.** Quando a fonte oficial é aberta, vale o trabalho de ir direto nela.",
          "**Conferir de vez em quando.** Este problema só apareceu porque parei para testar cada camada."
        ]
      },
      {
        "type": "paragraph",
        "text": "O globo está na [página inicial](https://brunokobi.tech), com os botões das camadas na barra do topo. Para saber de onde vem cada uma das outras, escrevi sobre isso em [todas as fontes de dados do globo](https://brunokobi.tech/blog/globo-tempo-real)."
      }
    ]
  },
  {
    slug: "tv-bk-tv-publica-youtube-antena",
    title: "TV BK: uma tela de TV para canais públicos, YouTube ao vivo e a antena de casa",
    date: "2026-12-13",
    tags: ["React", "Node.js", "hls.js", "Electron", "TypeScript"],
    excerpt:
      "Montei uma interface de TV com a identidade do meu portfólio para usar no sofá com o controle remoto: canais públicos abertos, transmissões oficiais do YouTube e a antena de casa numa grade só, com números de canal, guia de programação e favoritos.",
    blocks: [
      {
        type: "paragraph",
        text: "Em casa eu assisto TV por vários caminhos: a antena, os canais públicos que transmitem pela internet (como TV Câmara e TV Senado) e os canais de notícias que ficam ao vivo no YouTube. Cada um tem o seu aplicativo e o seu jeito de navegar. Eu queria uma tela só, organizada do meu jeito e usável com o controle remoto. Daí saiu o **TV BK**, uma interface de TV com a cara do meu portfólio: preto, verde e o HUD em fonte monoespaçada.",
      },
      {
        type: "heading",
        level: 2,
        text: "O que ele é (e o que não é)",
      },
      {
        type: "paragraph",
        text: "O TV BK é um player, como o VLC: ele não produz nem hospeda nenhum vídeo. Ele lê listas de reprodução no formato M3U, um arquivo de texto simples com o nome e o endereço de cada transmissão, e organiza tudo numa grade de canais. As fontes que eu uso são todas abertas:",
      },
      {
        type: "list",
        items: ["**Canais públicos abertos** que transmitem pela internet, da lista pública mantida pelo projeto de código aberto [iptv-org](https://github.com/iptv-org/iptv).", "**Transmissões ao vivo do YouTube**, tocadas no player oficial incorporado do próprio YouTube.", "**A antena de casa**, com um sintonizador de TV digital e o Tvheadend na rede local.", "**Vídeos de domínio público**, como o curta Big Buck Bunny, que usei nos testes."],
      },
      {
        type: "image",
        src: "/blog/tv-bk/listas.webp",
        alt: "Painel Minhas listas do TV BK com cadastro por endereço ou arquivo e as listas públicas de canais abertos do Brasil e de Portugal",
        caption: "O painel de listas, com as listas públicas de canais abertos do Brasil e de Portugal.",
      },
      {
        type: "heading",
        level: 2,
        text: "Resumo",
      },
      {
        type: "list",
        items: ["**Front-end** em React 18, Vite, TypeScript, Chakra UI e hls.js, a mesma base deste portfólio.", "**Servidor** em Node 20 com Express, que junta as fontes num catálogo único, com busca e categorias.", "**Interface de TV**: setas, Enter, troca de canal e discagem pelo número, inclusive subcanais como 4.1.", "**Guia de programação** com o que está passando agora e o que vem a seguir.", "**Três versões**: servidor na rede de casa, site estático (os dados ficam só no navegador) e aplicativo para Windows."],
      },
      {
        type: "heading",
        level: 2,
        text: "Um catálogo único",
      },
      {
        type: "paragraph",
        text: "Cada item de uma lista M3U tem uma linha de metadados (`#EXTINF`, com nome, logo, grupo e identificador do canal) e uma linha com o endereço da transmissão. O servidor lê as listas ativas e monta um catálogo único. A ordem das listas define a numeração dos canais, e o mesmo canal vindo de fontes diferentes (com o mesmo `tvg-id`) vira um canal só, com fontes alternativas, em vez de aparecer repetido. A busca, a paginação e o filtro por categoria rodam no servidor, então a tela da TV recebe só a página que vai mostrar.",
      },
      {
        type: "heading",
        level: 2,
        text: "Feito para o controle remoto",
      },
      {
        type: "paragraph",
        text: "A ideia era usar no sofá, sem mouse. Tudo funciona pelo teclado ou pelo controle remoto: setas para navegar entre os cards, Enter para assistir, Page Up e Page Down (ou os botões de canal) para trocar de canal e os números para ir direto a um canal. Se a fonte informa o número do canal (`tvg-chno`), ele aparece no card e aceita discagem como na TV digital: 4.1, usando o ponto ou o traço do controle como separador. Favoritos, recentes e a última categoria ficam salvos no navegador.",
      },
      {
        type: "heading",
        level: 2,
        text: "Guia de programação",
      },
      {
        type: "paragraph",
        text: "O guia vem de arquivos XMLTV, um formato aberto de programação de TV. O servidor guarda só a janela que interessa (de 2 horas atrás até 48 horas à frente) e liga cada programa ao canal em três tentativas: pelo identificador do guia (`tvg-epg`), pelo `tvg-id` e, por último, pelo nome normalizado, para que \"TV Senado (1080p)\" e \"TV Senado\" sejam reconhecidos como o mesmo canal. O resultado aparece como \"agora / a seguir\" no player, no card de cada canal e numa visão de guia.",
      },
      {
        type: "heading",
        level: 2,
        text: "YouTube ao vivo, pelo player oficial",
      },
      {
        type: "paragraph",
        text: "Vários canais de notícias e instituições públicas transmitem ao vivo no YouTube. No TV BK, um canal do YouTube toca no **player incorporado oficial** (`youtube-nocookie.com`), com a publicidade e as regras do próprio YouTube. O servidor só descobre qual vídeo está ao vivo naquele canal; quando o canal encerra a transmissão, ele some da grade até voltar.",
      },
      {
        type: "heading",
        level: 2,
        text: "A antena de casa dentro do app",
      },
      {
        type: "paragraph",
        text: "Para a programação local, o caminho é o mais antigo: antena. Um sintonizador de TV digital USB ligado a um computador da rede de casa, com o [Tvheadend](https://tvheadend.org) (software livre), sintoniza os canais abertos e gera uma lista com eles. Basta cadastrar essa lista no TV BK, e os canais da antena aparecem junto com os outros, com número e guia.",
      },
      {
        type: "heading",
        level: 2,
        text: "Segurança: o servidor não vira ponte para a rede",
      },
      {
        type: "paragraph",
        text: "Um servidor que aceita endereços digitados pelo usuário corre um risco clássico, o SSRF: alguém cadastra um endereço interno (como o painel do roteador) e usa o servidor como ponte. O TV BK bloqueia endereços privados e internos no cadastro e nos redirecionamentos, e a rede de casa só é liberada para os hosts informados de propósito na configuração (como o computador do Tvheadend). Com uma senha de administrador configurada, só quem tem a senha cadastra ou altera fontes.",
      },
      {
        type: "heading",
        level: 2,
        text: "Três versões do mesmo código",
      },
      {
        type: "list",
        items: ["**Rede de casa**: o servidor Node e a interface rodando num computador de casa, abertos na TV pelo navegador.", "**Site estático**: o \"servidor\" roda dentro do navegador, reaproveitando os mesmos módulos de leitura, catálogo e guia. Os dados ficam só no navegador de cada pessoa (IndexedDB) e nada é enviado para servidor nenhum.", "**Windows**: um aplicativo em Electron com o mesmo servidor e a mesma tela, numa janela própria."],
      },
      {
        type: "heading",
        level: 2,
        text: "Conclusão",
      },
      {
        type: "paragraph",
        text: "O TV BK resolveu o que eu queria: uma tela única, bonita e navegável pelo controle, que junta canais públicos, YouTube oficial e a antena de casa. Ele não substitui as emissoras nem os serviços de streaming; só organiza, num lugar só, o que já é aberto. Foi também um bom exercício de interface para TV, que é bem diferente de desenhar para mouse e celular.",
      },
    ],
  },
  {
    slug: "jarvis-rosto-de-robo-canvas",
    title: "O JARVIS ganhou um rosto: olhos, boca e reações desenhados em canvas",
    date: "2026-12-06",
    tags: ["React", "Canvas", "Web Audio API", "TypeScript", "UX"],
    excerpt:
      "Troquei o núcleo animado do JARVIS por um rosto de robô desenhado em canvas: olhos que piscam e seguem o mouse, boca que vira equalizador com o espectro real da voz, reações ao que você escreve, cochilo, cócegas e um robô que fica bravo se você exagerar.",
    blocks: [
      {
        type: "paragraph",
        text: "O JARVIS, o assistente do meu portfólio, já ouvia com o Whisper e falava com o Piper (contei isso no post [Dando voz ao JARVIS](/blog/jarvis-whisper-piper)). Visualmente, porém, ele era um núcleo circular que pulsava. Funcionava, mas não tinha personalidade. Desenhei um rosto de robô para ele: um visor escuro com dois olhos verdes, uma boca e uma antena. O rosto aparece no topo do chat, no avatar das mensagens e agora também no botão flutuante que abre o chat em todas as páginas.",
      },
      {
        type: "image",
        src: "/blog/jarvis-rosto/expressoes.webp",
        alt: "Doze expressões do rosto do JARVIS num visor verde: repouso, ouvindo, pensando, falando, coração, piscadinha, choro, furacão, disco voador, bravo, cochilando e cócegas",
        caption: "Os quatro estados do chat na primeira linha e as reações na segunda e terceira.",
      },
      {
        type: "heading",
        level: 2,
        text: "Resumo",
      },
      {
        type: "list",
        items: ["**Canvas 2D** com `requestAnimationFrame`, sem biblioteca de animação e sem imagem.", "**Quatro estados**: em repouso sorri e segue o mouse, ouvindo arregala os olhos, pensando olha para cima com reticências e falando vira um equalizador.", "**A boca falando usa o espectro real da voz** do Piper, lido por um `AnalyserNode` da Web Audio API.", "**Seis reações** disparadas pelo que você escreve e pelo que ele responde: coração, piscadinha, choro, furacão, disco voador e bravo.", "**Cochila** depois de 2 minutos sem ninguém mexer e **ri de cócegas** quando o mouse passa por cima. Se você exagerar, fica bravo.", "Toda a lógica de expressão fica num arquivo de **funções puras com testes**; o componente só desenha."],
      },
      {
        type: "heading",
        level: 2,
        text: "Por que canvas e não SVG ou CSS",
      },
      {
        type: "paragraph",
        text: "O rosto muda a cada quadro: os olhos acompanham o ponteiro com suavização, as barras da boca seguem o áudio, o rosto treme quando ri. Com SVG ou CSS, cada uma dessas mudanças passaria pelo React e pelo DOM. No canvas, um único laço de `requestAnimationFrame` lê o estado atual e redesenha tudo. O que muda com frequência (estado, reação, cochilo, posição do mouse) fica em `refs`, e não em estado do React. Assim, uma troca de expressão não reinicia o laço nem recria o canvas.",
      },
      {
        type: "paragraph",
        text: "Duas armadilhas apareceram no caminho. A primeira foi a nitidez: em telas com `devicePixelRatio` maior que 1, o canvas precisa ter o tamanho interno multiplicado e a transformação reaplicada a cada quadro (`ctx.setTransform(dpr, 0, 0, dpr, 0, 0)`), senão o tremido das cócegas acumula deslocamento. A segunda foi acessibilidade: quem ativa `prefers-reduced-motion` no sistema continua vendo as expressões, só que paradas: sem tremido, sem o olhar seguindo o mouse e com o disco voador parado no meio do visor em vez de cruzar a tela.",
      },
      {
        type: "heading",
        level: 2,
        text: "Separar o que decidir do que desenhar",
      },
      {
        type: "paragraph",
        text: "Testar um canvas é chato: o jsdom não desenha nada. Por isso dividi em dois arquivos. O `robotFace.ts` só tem funções puras que respondem perguntas como \"qual a abertura do olho neste instante?\" ou \"essa resposta merece qual reação?\". O `RobotFace.tsx` chama essas funções e desenha o resultado. A piscada, por exemplo, é uma função do tempo: a cada 4,2 segundos o olho fecha e abre em 0,16 segundo.",
      },
      {
        type: "code",
        language: "ts",
        code: "const BLINK_PERIOD = 4.2;\nconst BLINK_LENGTH = 0.16;\n\nexport function blinkOpenness(t: number): number {\n  const phase = t % BLINK_PERIOD;\n  if (phase >= BLINK_LENGTH) return 1;\n  const half = BLINK_LENGTH / 2;\n  return Math.max(0.08, Math.abs(phase - half) / half);\n}",
      },
      {
        type: "paragraph",
        text: "Cada estado do chat vira um conjunto de parâmetros (abertura e tamanho dos olhos, para onde olham, formato e abertura da boca), e o desenho só interpreta esses números. Isso deixou os testes simples: verifico que ouvindo a boca vira um \"o\", que pensando os olhos sobem e que, em repouso, o olhar acompanha o ponteiro sem sair do visor.",
      },
      {
        type: "heading",
        level: 2,
        text: "A boca que fala com a voz de verdade",
      },
      {
        type: "paragraph",
        text: "Quando o JARVIS fala, a boca vira um equalizador de 7 barras. A altura de cada barra vem do espectro do áudio que está tocando: o player do Piper passa pelo `AnalyserNode` (com `fftSize` 64), e cada quadro lê as frequências. As barras do centro pegam as faixas mais graves, onde está a maior parte da energia da voz, e as das pontas ficam um pouco mais baixas, para a boca ter formato de boca e não de gráfico. Quando a voz é a do navegador, que não expõe o sinal de áudio, as barras são animadas sem o espectro.",
      },
      {
        type: "code",
        language: "ts",
        code: "export function mouthBars(spectrum: ArrayLike<number>, count: number): number[] {\n  const out: number[] = [];\n  const center = (count - 1) / 2;\n  for (let i = 0; i < count; i++) {\n    const bin = 1 + Math.round(Math.abs(i - center) * 2);\n    const v = (spectrum[bin] ?? 0) / 255;\n    const shape = 1 - (Math.abs(i - center) / (center + 1)) * 0.5;\n    out.push(Math.min(1, v * shape));\n  }\n  return out;\n}",
      },
      {
        type: "heading",
        level: 2,
        text: "Reações: o que você escreve muda a cara dele",
      },
      {
        type: "paragraph",
        text: "As reações são expressões curtas que entram por cima do estado e somem sozinhas depois de 1,4 a 3,6 segundos. Elas vêm de expressões regulares simples, sem chamar modelo nenhum:",
      },
      {
        type: "list",
        items: ["**Coração**: quando você elogia (\"valeu\", \"gostei\", \"muito bom\", \"parabéns\"...). Os olhos viram corações e um coração sobe pelo visor.", "**Furacão**: quando a conversa fala de furacão, ciclone ou tufão. Os olhos viram espirais girando, uma piada com a camada de furacões do globo da home.", "**Disco voador**: quando aparece OVNI, alienígena ou 👽. Um disco cruza o visor com o feixe de luz. Ele também passa sozinho a cada 1 a 2 minutos com o chat parado.", "**Choro**: quando a resposta é um erro (\"Desculpe, ocorreu um erro...\"). Sobrancelhas tristes e uma lágrima azul.", "**Piscadinha**: quando a resposta tem 😉 ou risada, e às vezes (20% das vezes) em respostas curtas, para não ficar previsível."],
      },
      {
        type: "paragraph",
        text: "Uma regra evita que ele fique repetitivo: a mesma reação não aparece duas vezes seguidas. A exceção é o choro, porque ele avisa de um erro, e esconder o segundo erro seria pior.",
      },
      {
        type: "code",
        language: "ts",
        code: "export function nextReaction(candidate: Reaction | null, last: Reaction | null): Reaction | null {\n  if (!candidate) return null;\n  if (candidate === last && candidate !== 'cry') return null;\n  return candidate;\n}",
      },
      {
        type: "heading",
        level: 2,
        text: "Cochilo, cócegas e mau humor",
      },
      {
        type: "paragraph",
        text: "Depois de 2 minutos sem movimento do mouse, tecla ou toque, o JARVIS fecha os olhos, solta uns \"z\" e o status do chat muda para \"Cochilando... mexa o mouse\". Qualquer movimento acorda.",
      },
      {
        type: "paragraph",
        text: "Passar o mouse por cima do rosto faz cócegas: os olhos viram \">\" e \"<\", a boca abre numa risada e o rosto treme. Se o mouse ficou pelo menos 300 ms em cima, ele solta um coração quando você sai. Mas cócegas demais irritam: se o mouse fica parado em cima por 4 segundos, ou se você faz cócegas 4 vezes em 20 segundos, ele fica bravo. Os olhos ficam vermelhos, as sobrancelhas descem, a boca vira um zigue-zague e sai fumaça da antena. Quando você tira o mouse, em vez do coração, ele fica emburrado por uns segundos.",
      },
      {
        type: "code",
        language: "ts",
        code: "export const ANGRY_HOVER_MS = 4000;\nexport const ANGRY_TICKLES = 4;\nexport const ANGRY_WINDOW_MS = 20_000;\n\nexport function tickleMood(starts: number[], now: number, hoverMs: number): TickleMood {\n  if (hoverMs >= ANGRY_HOVER_MS) return 'angry';\n  const recent = starts.filter((t) => now - t <= ANGRY_WINDOW_MS).length;\n  return recent >= ANGRY_TICKLES ? 'angry' : 'laugh';\n}",
      },
      {
        type: "heading",
        level: 2,
        text: "Onde o rosto aparece",
      },
      {
        type: "list",
        items: ["**No topo do chat**, em tamanho grande, com todos os estados e reações.", "**No avatar das mensagens** do JARVIS, numa versão em SVG estática, que é mais leve e não precisa de animação em cada mensagem.", "**No botão flutuante** do canto da tela, que abre o chat em qualquer página. Ali ele fica em repouso: pisca, acompanha o mouse e também ri de cócegas."],
      },
      {
        type: "heading",
        level: 2,
        text: "Testes",
      },
      {
        type: "paragraph",
        text: "As funções puras têm testes de unidade (piscada, bocas, olhar, barras do equalizador, gatilhos das reações, cócegas e mau humor). No componente do chat, os testes conferem pelo atributo `data-*` do canvas que um elogio vira coração, que uma falha no envio vira choro, que ele cochila depois de 2 minutos (com timers falsos do Vitest) e acorda com o mouse, e que quatro cócegas seguidas deixam ele bravo. O projeto está com 241 testes passando.",
      },
      {
        type: "heading",
        level: 2,
        text: "Conclusão",
      },
      {
        type: "paragraph",
        text: "Nada disso muda o que o JARVIS responde: ele continua sendo o mesmo agente no n8n. Mas a conversa ficou menos fria. Ele reage ao elogio, fica sem graça quando dá erro e reclama se você exagera nas cócegas. Abra o [chat](/chat) e teste: pergunte se tem algum furacão ativo, ou só passe o mouse por cima dele algumas vezes seguidas.",
      },
    ],
  },
  {
    slug: "git-readme-studio-cards-svg-github",
    title: "Git README Studio BK: cards SVG animados para o perfil do GitHub, sem script e sem login",
    date: "2026-12-06",
    tags: ["FastAPI", "Python", "SVG", "GitHub API", "React"],
    excerpt:
      "Como fiz o Git README Studio BK: 12 temas de cards SVG para o README do GitHub, números que sobem contando só com CSS, modo claro gerado por cor, minijogos sobre o calendário de contribuições e as regras que um SVG precisa seguir para passar pelo proxy do GitHub.",
    blocks: [
      {
        type: "paragraph",
        text:
          "O README do perfil do GitHub é a primeira coisa que um recrutador ou outro dev vê quando abre o seu perfil. Os cards de estatísticas que existem por aí funcionam, mas são quase todos iguais: um retângulo com números. Eu queria algo com mais personalidade, que parecesse uma tela de jogo ou um painel corporativo, e que qualquer pessoa pudesse usar sem cadastro. Daí saiu o [Git README Studio BK](https://readme.brunokobi.tech): você digita o usuário, escolhe o tema, ajusta as opções e copia uma linha de Markdown. O card passa a se atualizar sozinho.",
      },
      {
        type: "image",
        src: "/blog/git-readme-studio/temas.webp",
        alt: "Quatro temas do Git README Studio lado a lado com um perfil de exemplo: terminal Matrix verde, Neon Sunset com avenida ao pôr do sol, janela de RPG azul e dourada e carta holográfica",
        caption: "Matrix BK, Neon Sunset, Fantasy RPG e War Cards, todos gerados com o mesmo perfil de exemplo.",
      },
      { type: "heading", level: 2, text: "Resumo" },
      {
        type: "list",
        items: [
          "**12 temas**, cada um com layout completo e compacto e versão clara e escura.",
          "**Minijogo por tema** desenhado sobre o calendário de contribuições, **badges de contato** e **notícias de IA ao vivo**.",
          "**6 idiomas**: o seletor traduz a interface e todos os textos dentro das imagens.",
          "**Back-end em FastAPI** (cerca de 13.800 linhas de Python) e **estúdio em React 19, Vite e Tailwind**, num único container Docker.",
          "**690 testes** automatizados, que passam por todos os temas em todos os modos.",
          "Tudo **gratuito, sem login e sem token**. Quem não quer depender do meu servidor pode usar a GitHub Action, que gera os SVGs no próprio repositório.",
        ],
      },
      { type: "heading", level: 2, text: "A regra mais importante: o SVG passa pelo proxy do GitHub" },
      {
        type: "paragraph",
        text:
          "Quando você coloca uma imagem no README, o GitHub não deixa o navegador de quem visita buscar a imagem direto no meu servidor. Ele busca por um proxy próprio, chamado camo, e esse proxy tem regras. Qualquer coisa que execute código ou busque recurso externo é bloqueada ou simplesmente não funciona. Na prática, isso define a arquitetura inteira:",
      },
      {
        type: "list",
        items: [
          "**Sem `<script>` e sem `<foreignObject>`.** Toda animação é CSS dentro do próprio SVG.",
          "**Sem fonte externa.** Nada de Google Fonts: os temas usam fontes que já existem no sistema de quem vê (Segoe UI, Roboto, Arial, Courier New...), com uma família genérica no fim da lista.",
          "**Avatar embutido em base64.** Um `<image href=\"https://...\">` dentro do SVG não carrega pelo camo, então o servidor baixa o avatar e coloca os bytes dentro do arquivo.",
          "**Todo texto do usuário passa por escape de XML.** Nome, bio e nome de repositório vêm de fora, e um `<` no lugar errado quebra a imagem ou abre brecha.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Para não depender de lembrar dessas regras, elas viraram teste. Cada tema, em cada modo, é renderizado e conferido contra uma lista de proibições, e existe um teste que usa como nome de exibição `<script>alert(\"x\")</script> & \"Co\"` para garantir que nada passa sem escape:",
      },
      {
        type: "code",
        language: "python",
        code: "FORBIDDEN = (\"<script\", \"foreignobject\", \"@import\", \"javascript:\", \"http://\", \"https://fonts\")\n\ndef assert_safe_svg(svg: str) -> ET.Element:\n    root = ET.fromstring(svg)  # quebra se o XML estiver inválido\n    assert root.tag == \"{http://www.w3.org/2000/svg}svg\"\n    lowered = svg.lower().replace(\"http://www.w3.org/2000/svg\", \"\")\n    for bad in FORBIDDEN:\n        assert bad not in lowered, bad\n    return root",
      },
      {
        type: "paragraph",
        text:
          "O camo também explica um detalhe: o \"radar de visitante\", que mostra de onde vem quem está vendo o card, só funciona em páginas web comuns, nunca dentro de um README. Como quem busca a imagem é o proxy, o servidor veria sempre o IP do GitHub. O servidor reconhece o camo pelo cabeçalho `User-Agent` e responde com um aviso em vez de uma localização errada. E o IP de quem visita uma página web é usado só para consultar a localização aproximada; ele não é guardado.",
      },
      { type: "heading", level: 2, text: "Os dados: GraphQL do GitHub, um pedido por ano numa consulta só" },
      {
        type: "paragraph",
        text:
          "As estatísticas vêm da API GraphQL v4 do GitHub. O detalhe chato é o total de commits: o campo `contributionsCollection` só aceita um intervalo de até um ano. Fazer um pedido por ano seria lento, então a consulta é montada com um alias para cada ano desde a criação da conta (até 20 anos) e vai numa requisição só:",
      },
      {
        type: "code",
        language: "python",
        code: "for year in range(first_year, now.year + 1):\n    start = f\"{year}-01-01T00:00:00Z\"\n    end = f\"{year}-12-31T23:59:59Z\" if year < now.year else now.strftime(\"%Y-%m-%dT%H:%M:%SZ\")\n    parts.append(f'y{year}: contributionsCollection(from: \"{start}\", to: \"{end}\") {{ totalCommitContributions }}')\nquery = \"query($login: String!) { user(login: $login) { \" + \" \".join(parts) + \" } }\"\ntotal = sum(block[\"totalCommitContributions\"] for block in data[\"user\"].values())",
      },
      {
        type: "paragraph",
        text:
          "Se o GraphQL falhar, o servidor cai para a API REST v3, com números aproximados. Os tokens do servidor ficam num rodízio: se um bate no limite de requisições do GitHub, o próximo é tentado. Por isso quem usa o estúdio não precisa de token próprio.",
      },
      { type: "heading", level: 2, text: "Cache e limites" },
      {
        type: "paragraph",
        text:
          "Um card de perfil popular pode ser pedido muitas vezes por minuto. Três camadas seguram isso:",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "**Cache de 3 horas por usuário** no servidor, em memória.",
          "**Um pedido por usuário de cada vez:** se dez requisições do mesmo usuário chegam juntas com o cache vazio, uma trava por usuário (`asyncio.Lock`) faz só a primeira consultar o GitHub, e as outras usam o resultado dela.",
          "**`Cache-Control` de 2 horas** na resposta, que o camo respeita. Muitas visitas ao seu perfil nem chegam ao meu servidor.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Para evitar abuso, cada IP pode consultar 20 perfis novos por minuto. O camo fica fora desse limite, porque ele concentra as visitas de todos os READMEs e cairia no limite rapidinho.",
      },
      { type: "heading", level: 2, text: "Números que sobem contando, só com CSS" },
      {
        type: "paragraph",
        text:
          "Uma das coisas que mais dão vida aos cards é ver os números subindo do zero até o valor real quando a imagem carrega. Sem JavaScript, não dá para fazer um contador de verdade. A solução foi um pós-processamento do SVG pronto: cada `<text>` que contém só um número (como `4,821`, `1.3k`, `41.2%` ou `17d`) ganha cópias escondidas com 12%, 30%, 50%, 70% e 86% do valor. Uma animação CSS com `step-end` mostra uma cópia de cada vez, em 1,4 segundo, e no fim fica o valor real. A mesma expressão regular reconhece o prefixo (`$`), os separadores de milhar, as casas decimais e o sufixo (`k`, `M`, `%`, `d`), então a cópia intermediária mantém o formato do número original.",
      },
      {
        type: "paragraph",
        text:
          "Quem ativou no sistema a opção de reduzir animações recebe o card já pronto: uma regra `@media (prefers-reduced-motion: reduce)` desliga todas as animações, e como o valor real é a última camada, é ele que aparece.",
      },
      { type: "heading", level: 2, text: "Modo claro gerado por cor" },
      {
        type: "paragraph",
        text:
          "Desenhar cada um dos 12 temas duas vezes, em claro e escuro, seria o dobro de trabalho. Para os 8 temas que nasceram escuros, o modo claro é gerado: cada cor do SVG é convertida para HLS, mantém o tom e tem a luminosidade invertida. Fundo quase preto vira quase branco, texto claro vira escuro, e cores vivas de destaque são escurecidas para continuarem legíveis no fundo branco. Os outros 4 (Candy Pink, Fluent, Material e Minimal) têm as duas versões desenhadas à mão.",
      },
      {
        type: "image",
        src: "/blog/git-readme-studio/modo-claro.webp",
        alt: "Seis temas no modo claro: terminal Matrix verde claro, Neon Sunset rosado, RPG em tons claros, Arcade, Tactical Ops em bege e War Cards",
        caption: "Temas que nasceram escuros, no modo claro (mode=light).",
      },
      { type: "heading", level: 2, text: "Minijogos sobre o calendário de contribuições" },
      {
        type: "paragraph",
        text:
          "O calendário de contribuições do GitHub, aquela grade de quadradinhos verdes, virou tabuleiro. Cada tema tem o seu jogo: cobrinha no Matrix e no Arcade, corrida noturna no Neon Sunset, caça ao tesouro no RPG, jogo da memória no War Cards, drible no Football Card, campo minado no Fluent, quebra-blocos no Material, entre outros. Na cobrinha, por exemplo, a cobra percorre um caminho guloso que passa por todos os dias com contribuição, e cada quadradinho some no momento em que a cabeça passa por ele. Tudo é feito com keyframes CSS calculados no servidor, porque, de novo, não existe JavaScript dentro do README.",
      },
      {
        type: "image",
        src: "/blog/git-readme-studio/minijogos.webp",
        alt: "Doze minijogos sobre o calendário de contribuições, um por tema: cobrinha, corrida noturna, caça ao tesouro, protocolo de desarme, duelo da memória, invasão de portal, desafio de drible, caça aos laços, campo minado, quebra-blocos e linha do tempo",
        caption: "Um minijogo por tema, montados sobre o mesmo calendário de exemplo.",
      },
      { type: "heading", level: 2, text: "Notícias de IA dentro do card" },
      {
        type: "paragraph",
        text:
          "O card de notícias mostra as manchetes de IA mais importantes do momento, no estilo do tema. Elas vêm do meu [painel de notícias](https://brunokobi.tech/blog/noticias-ia-tempo-real-54-fontes), que já junta 54 fontes e dá uma nota de importância para cada artigo. Criei um endpoint no portfólio que devolve as 10 primeiras, com os mesmos filtros do painel. O servidor do estúdio busca essa lista a cada 30 minutos, valida item por item (só aceita links http e https) e guarda a última lista boa: se o feed falhar, o card continua mostrando as notícias anteriores em vez de quebrar.",
      },
      { type: "heading", level: 2, text: "Seis idiomas, inclusive dentro das imagens" },
      {
        type: "paragraph",
        text:
          "O estúdio fala português (padrão), inglês, hindi, mandarim, japonês e alemão. O seletor de idioma traduz a interface e também todo texto desenhado nos cards: rótulos, minijogos, badges, notícias e mensagens de erro. Na URL do card é só o parâmetro `lang`. A parte trabalhosa foi o espaço: \"SEQUÊNCIA\" e \"连续\" ocupam larguras bem diferentes, e o SVG não quebra linha sozinho. O servidor estima a largura de cada texto (caracteres chineses e japoneses contam como dois) e encurta o que não couber. Boa parte dos testes existe só para conferir que nenhum idioma estoura o layout de nenhum tema.",
      },
      { type: "heading", level: 2, text: "Para quem não quer depender do meu servidor" },
      {
        type: "paragraph",
        text:
          "Um serviço gratuito pode sair do ar. Por isso o mesmo gerador funciona pela linha de comando, e o repositório traz uma GitHub Action pronta, com um exemplo de workflow que roda no seu repositório de perfil, gera os SVGs e faz o commit deles. Aí o README aponta para os arquivos do seu próprio repositório. Também dá para hospedar o seu servidor com um `docker compose up`, já que estúdio e API saem numa imagem só.",
      },
      { type: "heading", level: 2, text: "Limites" },
      {
        type: "list",
        items: [
          "Os dados chegam com atraso de até 2 horas, por causa do cache do camo. Para o README de um perfil isso é aceitável, mas um commit não aparece na hora.",
          "Sem token do GitHub (servidor próprio sem configurar token, por exemplo), o servidor usa a API REST e alguns números são aproximados, como o total de commits.",
          "O radar de visitante não funciona dentro do README, pelos motivos que expliquei acima.",
        ],
      },
      {
        type: "paragraph",
        text:
          "O código está no [GitHub](https://github.com/brunokobi/git-readme-studio) e o estúdio no ar em [readme.brunokobi.tech](https://readme.brunokobi.tech). Para criar um tema novo, basta escrever um módulo Python com uma classe que herda de `Theme` e registrá-lo: os testes passam a cobrir o tema novo sozinhos.",
      },
    ],
  },
  {
    slug: "menace-caixas-de-fosforo",
    title: "MENACE: a IA de 1961 feita com 304 caixas de fósforo, recriada em Python",
    date: "2026-12-04",
    tags: ["IA", "Reinforcement Learning", "Python", "História da computação"],
    excerpt:
      "Em 1961, Donald Michie ensinou caixas de fósforo com miçangas a jogar jogo da velha. Recriei o MENACE em Python, confirmei as 304 caixas e descobri que a regra original pode travar o aprendizado.",
    blocks: [
      {
        type: "paragraph",
        text:
          "Hoje se fala o tempo todo em aprendizado por reforço (reinforcement learning), a técnica por trás de IAs que vencem campeões de xadrez e Go. A ideia central é simples: a máquina tenta, recebe recompensa ou punição pelo resultado e ajusta a estratégia. Em 1961, o pesquisador britânico **Donald Michie**, que trabalhou com Alan Turing em Bletchley Park na guerra, quis testar essa ideia sem ter um computador à mão. Ele construiu o **MENACE** (Machine Educable Noughts And Crosses Engine), uma máquina que aprende a jogar jogo da velha feita só de caixas de fósforo e miçangas coloridas.",
      },
      {
        type: "paragraph",
        text:
          "Eu gosto dessa história, mas queria ver os números de perto. Então recriei o MENACE em Python, com as regras que o Michie descreveu no artigo de 1963, e rodei milhares de partidas. Este post conta como a máquina funciona, o que a simulação confirmou e um detalhe da regra original que quase nunca aparece quando a história é contada.",
      },
      { type: "heading", level: 2, text: "Como o MENACE funciona" },
      {
        type: "list",
        items: [
          "**Uma caixa por posição do tabuleiro.** Cada caixa de fósforo tem desenhado um estado do jogo em que é a vez do MENACE jogar.",
          "**Uma cor de miçanga por jogada.** Dentro da caixa ficam miçangas de cores diferentes, uma cor para cada casa livre.",
          "**Jogar é sortear.** Na vez do MENACE, o operador abre a caixa da posição atual, tira uma miçanga sem olhar e joga na casa daquela cor. Quanto mais miçangas de uma cor, maior a chance daquela jogada.",
          "**Recompensa e punição.** No fim da partida, cada miçanga usada volta para a sua caixa com um ajuste: vitória coloca 3 miçangas extras da mesma cor, empate coloca 1 e derrota tira a miçanga usada.",
          "**Caixa vazia é desistência.** Se a caixa da posição atual não tiver nenhuma miçanga, o MENACE desiste da partida.",
        ],
      },
      {
        type: "paragraph",
        text:
          "No começo, as caixas da primeira jogada têm 4 miçangas de cada cor, as da segunda jogada 3, as da terceira 2 e as da quarta 1. A última jogada não precisa de caixa, porque só resta uma casa livre.",
      },
      { type: "heading", level: 2, text: "Por que 304 caixas" },
      {
        type: "paragraph",
        text:
          "O jogo da velha tem milhares de posições possíveis, e o Michie não ia colar milhares de caixas. O truque é a simetria: girar ou espelhar o tabuleiro não muda a situação do jogo, então todas as versões giradas ou espelhadas de uma posição podem usar a mesma caixa. Contando só as posições em que o MENACE (que começa) está na vez, sem vencedor ainda e com mais de uma casa livre, e juntando as simétricas, sobram exatamente **304**. Minha simulação percorre todas as partidas possíveis e chega no mesmo número:",
      },
      {
        type: "code",
        language: "python",
        code: "# as 8 simetrias do tabuleiro: 4 rotações, com e sem espelho\ndef canon(b):\n    return min(''.join(b[i] for i in s) for s in SYMS)\n\nseen = set()\ndef explore(b, turn):\n    if winner(b):\n        return\n    if turn == 'X' and b.count(' ') > 1:\n        seen.add(canon(b))\n    for i in range(9):\n        if b[i] == ' ':\n            explore(b[:i] + turn + b[i+1:], 'O' if turn == 'X' else 'X')\n\nexplore(' ' * 9, 'X')\nprint(len(seen))  # 304",
      },
      {
        type: "paragraph",
        text:
          "O mesmo truque reduz as cores dentro de cada caixa: na posição inicial, por exemplo, só existem 3 jogadas diferentes de verdade (centro, canto e lateral), porque todos os cantos são equivalentes, assim como todas as laterais.",
      },
      { type: "heading", level: 2, text: "Ele aprende mesmo?" },
      {
        type: "paragraph",
        text:
          "Coloquei o MENACE para jogar contra um adversário perfeito, que calcula todas as continuações (minimax) e nunca erra. Contra ele, o melhor resultado possível é empatar. Rodei 50 simulações de 300 partidas cada, e a curva de derrotas ficou assim:",
      },
      {
        type: "image",
        src: "/blog/menace-caixas-de-fosforo/curva-aprendizado.webp",
        alt: "Gráfico da porcentagem de partidas perdidas pelo MENACE contra um adversário perfeito, caindo de 78% nas primeiras 10 partidas para menos de 5% depois de 100 partidas",
        caption: "Média de 50 simulações. Nas primeiras 10 partidas o MENACE perde 78%; da centésima em diante, perde menos de 5% e quase tudo vira empate.",
      },
      {
        type: "paragraph",
        text:
          "Sem nenhuma regra de jogo da velha programada, só com miçangas sendo somadas e tiradas, a máquina passa de perder quase sempre para empatar quase sempre. Em média, levou umas 60 partidas até conseguir 20 seguidas sem perder.",
      },
      {
        type: "paragraph",
        text:
          "No relato do Michie, o MENACE passou a empatar com regularidade depois de umas 20 partidas, num torneio de 220 partidas contra o próprio Michie. É bem mais rápido que a minha simulação, e faz sentido: o Michie é um humano jogando, que testa a máquina de propósito, não um algoritmo que joga sempre a melhor resposta. Também vale uma correção à versão que circula nas redes, de que as caixas \"aprenderam a jogar perfeitamente\": contra um bom jogador, o máximo que se consegue no jogo da velha é o empate, e foi isso que o MENACE aprendeu.",
      },
      { type: "heading", level: 2, text: "O detalhe que trava o aprendizado" },
      {
        type: "paragraph",
        text:
          "A primeira versão da minha simulação seguia a regra ao pé da letra: caixa vazia, o MENACE desiste. Contra o adversário perfeito, das 20 simulações que rodei assim, **15 travaram**: no fim, o MENACE perdia 100% das partidas. Só 5 convergiram para o empate.",
      },
      {
        type: "paragraph",
        text:
          "O motivo é um ciclo sem saída. No começo, o MENACE perde muito, e cada derrota tira miçangas. Quando uma caixa esvazia, ele desiste toda vez que chega naquela posição, e cada desistência conta como derrota e tira miçangas das caixas anteriores, até esvaziar também a caixa da primeira jogada. A partir daí ele desiste antes de começar, para sempre. Em linguagem de aprendizado por reforço, é a punição forte demais acabando com a exploração antes de a máquina achar uma estratégia boa.",
      },
      {
        type: "paragraph",
        text:
          "A correção que usei foi reabastecer: quando uma caixa fica vazia, ela volta a ter uma miçanga de cada cor. Com isso, 49 das 50 simulações convergiram para o empate (a que sobrou ainda perdia de vez em quando no fim das 300 partidas), e é dessa versão o gráfico acima. Contra um adversário que joga ao acaso, o aprendizado é mais lento, porque ele leva o jogo para posições estranhas que a máquina ainda não viu: depois de 2.000 partidas o MENACE vence 82% e ainda perde 8%.",
      },
      { type: "heading", level: 2, text: "O que isso tem a ver com a IA de hoje" },
      {
        type: "paragraph",
        text:
          "Cada caixa do MENACE é, na prática, uma linha de uma tabela de política: dado um estado, qual a probabilidade de cada ação. As miçangas são os pesos, e somar ou tirar miçangas é atualizar a política pelo resultado do episódio. Os algoritmos modernos trocam a tabela por uma rede neural, porque xadrez e Go têm posições demais para caber em caixas, mas a ideia de reforçar o que levou à vitória é a mesma.",
      },
      {
        type: "paragraph",
        text:
          "E os problemas também são parecidos. Recompensa mal calibrada trava o aprendizado (o caso das caixas vazias), o oponente define o que a máquina aprende (contra o adversário perfeito ela aprende a empatar, contra o aleatório aprende a vencer) e quanto mais estados, mais partidas são necessárias. Por trás dos data centers de hoje, a lógica ainda cabe em 304 caixas de fósforo.",
      },
      {
        type: "paragraph",
        text:
          "O [código completo da simulação](https://brunokobi.tech/blog/menace-caixas-de-fosforo/menace.py) tem menos de 100 linhas de Python, sem nenhuma biblioteca externa. Rode `python3 menace.py` para a versão com reabastecimento ou `python3 menace.py --estrito` para ver a regra original travando.",
      },
    ],
  },
  {
    slug: "project-maven-custo-infra-ia",
    title: "Project Maven: o custo de IA não está no modelo, está na infraestrutura",
    date: "2026-12-04",
    tags: ["IA", "Edge Computing", "Cloud", "Arquitetura", "MLOps"],
    excerpt:
      "O que o programa de visão computacional do Pentágono ensina sobre o custo real de colocar IA em produção: inferência na borda, banda de satélite, nuvem de bilhões e o que disso vale para quem desenvolve sistemas comuns.",
    blocks: [
      {
        type: "paragraph",
        text:
          "Quando se fala de IA militar, a conversa costuma ir para o algoritmo ou para a ética. Eu quero olhar para outra coisa: a infraestrutura e o custo de manter um sistema desses de pé. O **Project Maven**, o programa de visão computacional do Departamento de Defesa dos Estados Unidos, é um bom caso de estudo porque leva ao extremo problemas que qualquer pessoa que coloca IA em produção encontra em escala menor. Neste post separo o que é público e verificável do que é estimativa minha, e no fim tiro as lições para o nosso dia a dia.",
      },
      {
        type: "image",
        src: "/blog/project-maven-custo-infra/infra-custo.webp",
        alt: "Ilustração em estilo 8-bit mostrando um drone com inferência na borda, um link de satélite e uma nuvem com clusters Kubernetes, data lake e pipeline de MLOps, cada parte com uma etiqueta de custo",
        caption: "Ilustração das três camadas de custo: hardware na borda, transporte por satélite e a nuvem que guarda os dados e retreina os modelos.",
      },
      { type: "heading", level: 2, text: "O que é o Project Maven" },
      {
        type: "paragraph",
        text:
          "O Maven foi criado em abril de 2017 com o nome oficial de Algorithmic Warfare Cross-Functional Team. O objetivo inicial era usar visão computacional para analisar as horas de vídeo gravadas por drones, detectando veículos, pessoas e estruturas, porque não havia analistas suficientes para assistir a tudo. O Google participou no começo, mas em 2018, depois de protestos de milhares de funcionários, anunciou que não renovaria o contrato. Em 2023 a gestão passou para a NGA, a agência de inteligência geoespacial americana.",
      },
      {
        type: "paragraph",
        text:
          "A parte de software hoje é em boa parte o **Maven Smart System**, da Palantir. O contrato começou em maio de 2024 com teto de US$ 480 milhões em cinco anos. Um ano depois, o Departamento de Defesa aumentou o teto em US$ 795 milhões, para perto de US$ 1,3 bilhão até 2029, justificando com a demanda esperada dos usuários militares. Em março de 2026, segundo a Reuters, um memorando tornou o Maven um programa oficial, com orçamento plurianual, e passou a supervisão para o escritório de dados e IA do Pentágono (CDAO).",
      },
      { type: "heading", level: 2, text: "Camada 1: a borda" },
      {
        type: "paragraph",
        text:
          "No nosso dia a dia de desenvolvimento, a banda é farta e a latência é previsível. Num drone em operação, nenhuma das duas coisas é garantida. Por isso a lógica é o **edge computing** levado ao limite: em vez de mandar o vídeo bruto para a nuvem, roda-se o modelo de detecção no próprio equipamento e envia-se só o resultado, como o tipo de objeto, as coordenadas e a confiança.",
      },
      {
        type: "paragraph",
        text:
          "Para ter uma noção da diferença, fiz uma conta ilustrativa (são suposições minhas, não números do programa). Um vídeo em 1080p comprimido a 5 Mbit/s gera cerca de 2,25 GB por hora. Se em vez disso o equipamento mandar 10 detecções por segundo, com uns 100 bytes cada, são 1 KB/s, ou 3,6 MB por hora. Isso dá **mais de 600 vezes menos dados** para transmitir. O preço é o hardware: processar vídeo em tempo real no equipamento exige chips de inferência ou GPUs embarcadas, feitos para aguentar vibração, calor e frio, e esse hardware é bem mais caro que um servidor comum. Não encontrei números públicos confiáveis do custo por unidade, então não vou inventar um.",
      },
      { type: "heading", level: 2, text: "Camada 2: o transporte" },
      {
        type: "paragraph",
        text:
          "Mesmo enviando só metadados, a informação precisa chegar, e em operação militar isso costuma ser por satélite, com criptografia e redundância. É um custo contínuo: não se paga uma vez, paga-se todo mês, enquanto o sistema estiver no ar. E é o tipo de custo que cresce com o número de equipamentos em campo, não com o tamanho do modelo.",
      },
      { type: "heading", level: 2, text: "Camada 3: a nuvem" },
      {
        type: "paragraph",
        text:
          "O vídeo bruto não desaparece: ele é guardado depois para análise, auditoria e, principalmente, para rotular novos exemplos e retreinar os modelos. Isso significa armazenamento na casa dos petabytes, pipelines de rotulagem e clusters de GPU para treino. É aqui que a conta realmente cresce.",
      },
      {
        type: "paragraph",
        text:
          "Para dar escala: em dezembro de 2022 o Pentágono assinou o **JWCC** (Joint Warfighting Cloud Capability), um contrato de nuvem com teto de **US$ 9 bilhões** até junho de 2028, dividido entre AWS, Google, Microsoft e Oracle. Ele substituiu o JEDI, de US$ 10 bilhões com um fornecedor só, cancelado em 2021. Um cuidado importante, que muita gente erra: o JWCC não é o contrato do Maven. É a nuvem de todo o Departamento de Defesa, em todos os níveis de sigilo, e serve a muitos programas. Também é um teto, não um valor gasto: nenhum dinheiro foi comprometido na assinatura, e cada uso vira um pedido separado. O que ele mostra é a ordem de grandeza da infraestrutura que sustenta programas como o Maven.",
      },
      { type: "heading", level: 2, text: "O que isso ensina para quem desenvolve sistemas comuns" },
      {
        type: "paragraph",
        text:
          "No desenvolvimento de software para empresas, a esteira é mais previsível: uma aplicação web, um banco gerenciado como o Supabase, APIs em FastAPI e alguns contêineres Docker. Mesmo assim, as lições do Maven se aplicam:",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "**O modelo é a parte barata.** O custo está em levar os dados até ele, guardar o resultado e manter tudo rodando. Antes de escolher o modelo, vale estimar o volume de dados por dia e por quanto tempo ele precisa ficar guardado.",
          "**Processe onde o dado nasce, sempre que der.** O mesmo raciocínio de mandar metadados em vez de vídeo vale para um app: resumir, filtrar ou comprimir no cliente ou no servidor mais próximo reduz banda e armazenamento.",
          "**Custo contínuo pesa mais que custo inicial.** Banda, armazenamento e inferência são cobrados todo mês e crescem com o uso. Um protótipo barato pode virar uma conta cara quando o número de usuários sobe.",
          "**Contratos de nuvem são tetos, não preços.** Isso vale também para nós: o plano gratuito ou o limite do cartão não dizem quanto o sistema vai custar de verdade. Quem diz é o uso medido.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Eu sinto isso numa escala bem menor. A infraestrutura dos meus projetos roda em VPS do plano gratuito da Oracle Cloud, e já aprendi que gratuito não significa sem custo: em setembro de 2026 uma das máquinas foi recolhida pela Oracle por ociosidade, e relançar esbarrou em falta de capacidade na região. Escrevi sobre isso no post sobre [manter uma VPS no plano gratuito](https://brunokobi.tech/blog/oracle-vps-free-tier). E no painel de [notícias de IA](https://brunokobi.tech/blog/noticias-ia-tempo-real-54-fontes) a decisão de onde processar (no navegador de cada visitante ou numa tarefa agendada no servidor) muda o custo e o tempo de carga mais do que qualquer ajuste no código.",
      },
      {
        type: "paragraph",
        text:
          "A escala é o verdadeiro teste de qualquer sistema. Se você já precisou cortar custo de nuvem ou otimizar banco em produção, me conte no [LinkedIn](https://www.linkedin.com/in/brunokobi/) qual foi o maior gargalo.",
      },
    ],
  },
  {
    slug: "noticias-ia-tempo-real-54-fontes",
    title: "Notícias de IA em tempo real: como juntei 54 feeds, filtrei o ruído e traduzi para o português",
    date: "2026-12-04",
    tags: ["React", "RSS", "Netlify Functions", "Segurança", "IA"],
    excerpt:
      "Como construí o painel de notícias de IA do site: 54 feeds RSS de pesquisa, indústria e portais brasileiros, um proxy com allowlist, filtro de spam, nota de importância e tradução automática dos títulos. Com os números reais e o que ainda quebra.",
    blocks: [
      {
        type: "paragraph",
        text:
          "Quem trabalha com IA conhece a sensação: basta ficar uma semana sem acompanhar e já saiu modelo novo, framework novo de agentes e uma pilha de papers. Eu fazia esse acompanhamento pulando de site em site, quase todos em inglês, e isso comia um tempo que eu não tinha. Então resolvi o meu próprio problema e construí o [painel de notícias de IA](https://brunokobi.tech/news) deste site. Este post conta como ele funciona por dentro, com os números do código e os problemas que ainda aparecem.",
      },
      { type: "heading", level: 2, text: "Resumo" },
      {
        type: "list",
        items: [
          "**54 feeds RSS** em 6 categorias: pesquisa e ciência, pesquisa asiática, modelos e ferramentas, engenharia, Brasil e indústria.",
          "Os feeds passam por uma **Netlify Function** que funciona como proxy, só para os domínios da lista (allowlist).",
          "Cada artigo passa por **filtro de spam**, corte de data e, nas fontes que falam de tudo, um filtro de relevância com 96 palavras-chave de IA e desenvolvimento.",
          "Uma **nota de importância** combina o peso da fonte, a idade do artigo e palavras do título.",
          "Os títulos das fontes estrangeiras são **traduzidos para o português**; o clique leva sempre ao artigo original.",
        ],
      },
      { type: "heading", level: 2, text: "De 7 para 54 fontes" },
      {
        type: "paragraph",
        text:
          "A primeira versão, em 12 de junho de 2026, era só uma gaveta lateral com 7 feeds: The Verge, TechCrunch, Wired, MIT Technology Review, SWEN.AI, AINEWS e Exame IA. Cinco dias depois ela virou uma página própria, com carrossel e seções por categoria. No dia 18 de junho passei para 30 feeds, incluindo blogs de laboratórios e universidades, e já tive que tirar alguns que respondiam 403 ou nem respondiam. No dia 26 entraram ETH Zurich, TUM, IEEE TV, ChinAI, SCMP Tech e o Reuters Institute; o INRIA ficou de fora porque bloqueava todas as URLs que tentei. Hoje são 54.",
      },
      {
        type: "image",
        src: "/blog/noticias-ia-tempo-real/fontes.webp",
        alt: "Janela Fontes de Feed do painel de notícias, com 54 feeds ativos agrupados por categoria e o endereço RSS de cada um",
        caption: "O botão de interrogação no topo do painel abre a lista de todas as fontes, com o endereço de cada feed.",
      },
      {
        type: "paragraph",
        text:
          "As categorias ficaram assim: **Pesquisa & Ciência** (14 fontes, como MIT News, Google Research, BAIR, DeepMind, arXiv, Stanford AI e Apple ML), **Pesquisa Asiática & China** (5, como Synced, AI Singapore e RIKEN AIP), **Modelos & Ferramentas** (6, como Hugging Face, LangChain e TensorFlow), **Engenharia & Dev** (5, como Pragmatic Engineer, Martin Fowler, Netflix Tech, n8n e Supabase), **Brasil** (10, como Tecnoblog, TabNews, MIT Tech Review Brasil, Exame IA, NeoFeed e Olhar Digital) e **Indústria & Tech** (14, como OpenAI, NVIDIA, TechCrunch, The Verge, Wired e MarkTechPost).",
      },
      { type: "heading", level: 2, text: "Por que um proxy" },
      {
        type: "paragraph",
        text:
          "O navegador não deixa uma página ler o RSS de outro domínio se esse domínio não liberar CORS, e quase nenhum feed libera. A saída foi uma Netlify Function pequena: o front pede `/.netlify/functions/news?url=<feed>`, a function busca o XML no servidor, com timeout de 8 segundos, e devolve com CORS liberado e cache de 5 minutos.",
      },
      {
        type: "paragraph",
        text:
          "Só que a primeira versão dessa function aceitava **qualquer URL**. Percebi isso numa revisão de segurança em 13 de setembro: do jeito que estava, qualquer pessoa podia usar meu servidor para buscar qualquer endereço da internet e devolver o conteúdo com CORS aberto. É o clássico SSRF, ou um relay anônimo de graça. A correção foi montar a allowlist a partir da própria lista de feeds:",
      },
      {
        type: "code",
        language: "ts",
        code: "const ALLOWED_HOSTS = new Set(FEEDS.map((f) => new URL(f.url).hostname.toLowerCase()));\n\nif (parsed.protocol !== \"https:\" || !ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {\n  return { statusCode: 403, body: JSON.stringify({ error: \"Host not allowed\" }) };\n}",
      },
      {
        type: "paragraph",
        text:
          "Como a allowlist vem da mesma constante que alimenta a página, não tem como esquecer de atualizar uma das duas quando entra fonte nova. Cada chamada da function também gera um span de OpenTelemetry com o feed, o status HTTP e o tamanho da resposta, o que ajuda a descobrir qual fonte está falhando.",
      },
      { type: "heading", level: 2, text: "Lendo 54 feeds sem travar" },
      {
        type: "paragraph",
        text:
          "O front dispara as 54 buscas em paralelo com `Promise.allSettled`, com timeout de 10 segundos por feed. O `allSettled` é o detalhe que importa: com `Promise.all`, um único feed fora do ar derrubaria a página inteira. Assim, o que falhar simplesmente não entra.",
      },
      {
        type: "paragraph",
        text:
          "O XML é lido com o `DOMParser` do próprio navegador, que entende tanto RSS (`<item>`) quanto Atom (`<entry>`). De cada feed eu pego os 8 itens mais recentes, ou seja, no máximo 432 artigos por carga. A parte mais chata foi a imagem: cada site coloca a sua num lugar diferente. O código procura em ordem `media:thumbnail`, `media:content`, `enclosure` do tipo imagem, a primeira `<img>` dentro da descrição e, por fim, qualquer URL que termine em .jpg, .png, .gif ou .webp.",
      },
      {
        type: "paragraph",
        text:
          "As descrições também vêm sujas. Alguns portais brasileiros colocam aviso jurídico no começo do resumo (\"Este trecho é parte de conteúdo que pode ser compartilhado...\") e blogs em WordPress terminam com \"The post ... appeared first on ...\". Uma lista de expressões regulares remove esses trechos, e a descrição é cortada em 180 caracteres.",
      },
      { type: "heading", level: 2, text: "Filtrando o ruído" },
      {
        type: "paragraph",
        text:
          "Três filtros decidem o que aparece:",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "**Spam:** 88 termos que indicam promoção ou review de produto (\"cupom\", \"menor preço\", \"vale a pena comprar\", \"unboxing\", \"primeiras impressões\"...). Portal de tecnologia publica muita oferta de celular, e isso não é notícia de IA.",
          "**Data:** nada publicado antes de 2025 entra, porque alguns feeds de universidade devolvem itens antigos.",
          "**Relevância:** 13 fontes falam de tudo (Tecnoblog, Olhar Digital, NeoFeed, ETH Zurich, TUM...). Para elas, o título ou a descrição precisa ter pelo menos uma de 96 palavras-chave de IA e desenvolvimento, em português e inglês, como \"machine learning\", \"modelo de linguagem\", \"agente de ia\" ou \"llm\". As fontes especializadas passam sem esse filtro.",
        ],
      },
      { type: "heading", level: 2, text: "A nota de importância" },
      {
        type: "paragraph",
        text:
          "A ordenação padrão não é por data, é por importância. A nota soma o peso da fonte (laboratórios e universidades pesam mais), um bônus de recência que vai de +40 para menos de 2 horas até zero depois de 4 dias, pontos por palavras do título (+18 para termos como \"regulation\", \"acquisition\" ou \"reasoning model\", +10 e +4 para termos menos fortes) e +6 se o artigo tem imagem. A partir de 65 pontos o card ganha o selo URGENTE, a partir de 45 DESTAQUE e a partir de 28 RELEVANTE. Quem preferir pode trocar para ordem de data no botão do topo.",
      },
      {
        type: "paragraph",
        text:
          "O carrossel do topo tem uma nota própria. Ele só aceita artigos com imagem e dos últimos 7 dias, dá até +55 por recência, +22 por palavra de lançamento (\"launch\", \"lança\", \"announces\"...) e +14 por empresa ou modelo em evidência. Essas duas últimas têm limite de duas ocorrências cada, porque sem o limite um título cheio de nomes de empresa dominava a capa. Os 6 melhores giram a cada 5,5 segundos.",
      },
      { type: "heading", level: 2, text: "A tradução" },
      {
        type: "paragraph",
        text:
          "Os títulos das fontes estrangeiras são traduzidos para o português pelo serviço público do Google Tradutor, em lotes de 5 chamadas em paralelo, com timeout de 3 segundos e cache durante a sessão. Se a tradução falhar, o título fica no original, nunca em branco. Para não estourar o tempo de carga, a tradução tem prioridade: os 8 candidatos ao carrossel são traduzidos primeiro, inclusive a descrição, e depois até 80 títulos dos demais. O texto completo do artigo não é traduzido nem copiado: o card mostra título e resumo curto, e o clique leva ao site original da fonte.",
      },
      { type: "heading", level: 2, text: "O que ainda quebra" },
      {
        type: "paragraph",
        text:
          "Feed RSS é infraestrutura dos outros, e ela muda sem avisar. Numa carga que fiz em 4 de dezembro de 2026, enquanto escrevia este post, 9 dos 54 feeds falharam: quatro responderam 404 (o endereço do feed mudou), dois deram erro 500 no servidor de origem, um 502, um 403 (o site passou a bloquear o acesso) e um 429 (limite de requisições). A página continuou funcionando por causa do `allSettled`, mas essas fontes ficaram de fora sem ninguém perceber.",
      },
      {
        type: "paragraph",
        text:
          "O outro problema é o tempo da primeira carga. Hoje a página só mostra os artigos depois que a primeira leva de traduções termina, e nesse mesmo teste isso passou de 25 segundos. Os próximos passos são claros:",
      },
      {
        type: "list",
        items: [
          "Mostrar os artigos no original assim que os feeds chegam e trocar pelo título traduzido conforme a tradução termina.",
          "Mover a busca e a tradução para uma tarefa agendada no servidor, que grava o resultado pronto, em vez de cada visitante refazer 54 buscas.",
          "Monitorar os feeds na [página de status](https://status.brunokobi.tech) da minha infraestrutura, para saber no dia em que uma fonte quebra, e não meses depois.",
        ],
      },
      { type: "heading", level: 2, text: "Por que a página não é indexada" },
      {
        type: "paragraph",
        text:
          "O painel tem a tag `noindex`: ele não aparece no Google de propósito. O conteúdo ali é de terceiros, com título e resumo de cada fonte, e não faz sentido competir na busca com os próprios autores. O que é meu é o código e as decisões, e isso está neste post. O painel é uma ferramenta para usar, e o link dele está no menu do site.",
      },
      {
        type: "paragraph",
        text:
          "A lógica de leitura do RSS, os filtros e as notas têm 23 testes automatizados (Vitest), que rodam a cada deploy. Se você sente falta de alguma fonte importante de IA ou de engenharia, me mande pelo [LinkedIn](https://www.linkedin.com/in/brunokobi/).",
      },
    ],
  },
  {
    slug: "loterias-ia-machine-learning",
    title: "Loterias IA: dá para prever a Mega-Sena com Machine Learning?",
    date: "2026-12-04",
    tags: ["Machine Learning", "Python", "scikit-learn", "Estatística", "Netlify", "TypeScript"],
    excerpt:
      "Treinei um Gradient Boosting com 30 anos de sorteios da Mega-Sena e comparei com regras que não aprendem nada. O modelo empata com o chute. Na Loteca, odds e Elo acertam mais que o acaso, mas a aposta continua não compensando.",
    blocks: [
      {
        type: "paragraph",
        text:
          "Todo mundo já ouviu alguém dizer que tem um \"sistema\" para a Mega-Sena: números atrasados, números quentes, jogos equilibrados. Eu quis testar isso do jeito certo. Peguei o histórico completo de sorteios, treinei um modelo de Machine Learning e comparei com regras que não aprendem nada. Depois fiz a mesma pergunta para a Loteca, que é futebol e não sorteio. O projeto virou o **Loterias IA**, publicado em [loteriabruno.netlify.app](https://loteriabruno.netlify.app), com o código em [github.com/brunokobi/Loteria_Mega](https://github.com/brunokobi/Loteria_Mega). Spoiler: na Mega-Sena o modelo empata com o chute. Na Loteca ele acerta mais que o acaso, mas isso não deixa a aposta lucrativa.",
      },
      {
        type: "image",
        src: "/blog/loterias-ia/mega-sena-hero.webp",
        alt: "Página inicial do Loterias IA com o título Mega-Sena IA, a data do próximo sorteio e o total de sorteios analisados",
        caption: "A página da Mega-Sena: próximo sorteio, total de sorteios e data do último build.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "Dados: **3.087 sorteios** da Mega-Sena, de 11/03/1996 a 17/11/2026, e **1.283 concursos** da Loteca (17.952 jogos) desde 2002.",
          "Mega-Sena: um **Gradient Boosting** com 5 features por número teve AUC de **0,50** e log loss **pior** que a regra \"todo número tem 10% de chance\".",
          "Em 300 concursos simulados, as 10 combinações do modelo acertaram **0,601** número por jogo. Jogos aleatórios acertaram 0,610. A teoria diz 0,600.",
          "Loteca: odds da Pinnacle e um rating Elo acertam **7,02** de 14 jogos por concurso, contra **4,67** no chute. Acertar mais não paga a aposta.",
          "Site estático na Netlify: Python roda no build, front em TypeScript, e o navegador do visitante consulta a Caixa quando o build não consegue.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. A pergunta e os dados" },
      {
        type: "paragraph",
        text:
          "A pergunta é simples: o histórico de sorteios carrega alguma informação sobre o próximo? Se carregar, um modelo treinado com o passado deveria prever melhor que o acaso em sorteios que ele nunca viu.",
      },
      {
        type: "paragraph",
        text:
          "O dataset é `lottery-br-mega-sena.csv`, com todos os sorteios desde o concurso 1, em 11/03/1996. A base original veio do Kaggle até o concurso 2806 e o resto é completado pela API pública de resultados da Caixa. Na versão do repositório são 3.087 sorteios, até 17/11/2026. Cada linha tem a data e as 6 dezenas.",
      },
      {
        type: "paragraph",
        text:
          "Comecei em 25/12/2025 com um script de terminal, o `mega3.py`. Em maio de 2026 veio a interface web e, em novembro, os testes, a Loteca e o front em TypeScript. São 24 commits.",
      },
      { type: "heading", level: 2, text: "2. O modelo e como eu tentei não me enganar" },
      {
        type: "paragraph",
        text:
          "Transformei cada sorteio em 60 linhas, uma por número. O alvo é 1 se o número saiu e 0 se não saiu, então a taxa base é 6/60 = 10%. Para cada número, em cada sorteio, calculei 5 features usando **só os sorteios anteriores**:",
      },
      {
        type: "list",
        items: [
          "`atraso`: sorteios desde a última vez que o número saiu.",
          "`freq_relativa`: frequência acumulada até o sorteio anterior.",
          "`freq_recente`: aparições nos últimos 20 sorteios.",
          "`paridade` e `decada`: fixas para cada número, na prática dão ao modelo a identidade dele.",
        ],
      },
      {
        type: "paragraph",
        text:
          "São as coisas que um apostador olha: atrasados, quentes e frios. O modelo é um Gradient Boosting do scikit-learn:",
      },
      {
        type: "code",
        language: "python",
        code: "def make_model(n_estimators=100):\n    return GradientBoostingClassifier(\n        n_estimators=n_estimators, learning_rate=0.1, max_depth=3, random_state=42\n    )",
      },
      {
        type: "paragraph",
        text:
          "O mais importante não é o modelo, é a comparação. Ele concorre com dois baselines que não aprendem nada: uma **constante** (0,1 para todo número) e a **frequência histórica** do número até o sorteio anterior. As métricas são AUC, log loss e Brier. AUC 0,5 significa nenhum poder preditivo.",
      },
      {
        type: "paragraph",
        text:
          "A validação é temporal, nunca aleatória. No holdout, treino nos primeiros 80% dos sorteios e testo nos 20% finais. No walk-forward, a partir da metade do histórico, cada um dos 5 folds treina com todo o passado e testa no bloco seguinte. Tem teste automatizado garantindo que nenhuma feature olha o futuro.",
      },
      { type: "heading", level: 2, text: "3. O resultado: o modelo empata com o chute" },
      {
        type: "paragraph",
        text:
          "Rodei o `mega3.py` sobre o CSV do repositório (3.087 sorteios). No holdout, com 2.469 sorteios de treino e 618 de teste:",
      },
      {
        type: "list",
        items: [
          "Modelo: AUC **0,5037**, log loss **0,3314**, Brier 0,0908.",
          "Constante (10%): AUC 0,5000, log loss 0,3251, Brier 0,0900.",
          "Frequência histórica: AUC 0,5095, log loss 0,3250, Brier 0,0900.",
        ],
      },
      {
        type: "paragraph",
        text:
          "No walk-forward o quadro é o mesmo: AUC média de **0,5013 ± 0,0094** para o modelo e log loss de 0,3275, contra 0,3251 da constante. O modelo não supera nem a regra mais burra possível. O log loss pior mostra que ele aprendeu ruído: dá probabilidades um pouco diferentes de 10% e erra por isso.",
      },
      {
        type: "image",
        src: "/blog/loterias-ia/mega-sena-validacao.webp",
        alt: "Seção Transparência do modelo com AUC de 0,4998, importância das features e tabelas de holdout e walk-forward",
        caption: "A seção de validação no site. Os números são do build de 23/11/2026, com 3.089 sorteios, por isso diferem um pouco dos do texto.",
      },
      { type: "heading", level: 3, text: "Teste na véspera, 300 vezes" },
      {
        type: "paragraph",
        text:
          "Também simulei o uso real. Para cada um dos últimos 300 concursos (2788 a 3087), o modelo foi treinado só com os sorteios anteriores (retreinado a cada 50) e gerou as 10 combinações que o site teria mostrado na véspera. Comparei com 10 jogos aleatórios por concurso e com a teoria:",
      },
      {
        type: "list",
        items: [
          "Média de acertos por jogo: **0,601** no modelo, **0,610** no aleatório, **0,600** na teoria.",
          "Concursos com terno ou melhor: 33 no modelo, 30 no aleatório, 29,6 esperados.",
          "Quadras: 3 no modelo, 0 no aleatório, 1,29 esperadas. Em 3.000 jogos, é ruído. Quinas e senas: zero para todos.",
        ],
      },
      { type: "heading", level: 3, text: "Um achado curioso" },
      {
        type: "paragraph",
        text:
          "Rodei um teste a mais. O número que mais saiu foi o 10 (363 vezes) e o que menos saiu foi o 26 (250), contra 308,7 esperados. Simulei 10 mil históricos com o mesmo número de sorteios e só 0,33% tiveram uma diferença entre o mais e o menos sorteado tão grande. Ou seja, o histórico é menos uniforme do que eu esperava.",
      },
      {
        type: "paragraph",
        text:
          "Só que isso não ajuda a prever. Dividi o histórico em duas metades e a correlação entre as frequências de cada número nas duas é **0,07** (p = 0,62). Os 10 mais sorteados da primeira metade saíram em média 152,2 vezes na segunda, abaixo da média geral de 154,4. Quem apostasse nos \"quentes\" da primeira metade teria se dado pior.",
      },
      { type: "heading", level: 2, text: "4. As estratégias de apostador" },
      {
        type: "paragraph",
        text:
          "Testei também regras populares nos últimos 500 sorteios, cada uma escolhendo 6 números antes de cada sorteio: aleatória, quentes (os 6 mais sorteados até ali), frias (os 6 menos sorteados) e balanceada (soma entre 110 e 230, 2 a 4 pares, no máximo 1 par consecutivo e pelo menos 3 décadas).",
      },
      {
        type: "paragraph",
        text:
          "A referência é a distribuição hipergeométrica: um jogo de 6 números acerta em média 6 × 6 / 60 = **0,6** número. Na minha última execução, as médias foram 0,588 (aleatória), 0,602 (quentes), 0,548 (frias) e 0,614 (balanceada). O valor teórico ficou dentro do intervalo de confiança de 95% das quatro. Com quatro estratégias, a diferença entre elas é o tamanho que o acaso produz.",
      },
      {
        type: "paragraph",
        text:
          "Para dar escala: são 50.063.860 combinações possíveis de 6 números entre 60. Uma aposta simples tem 1 chance nessas para a sena, qualquer que seja o método usado para escolher os números.",
      },
      { type: "heading", level: 2, text: "5. Loteca: aqui dá para acertar mais que o acaso" },
      {
        type: "paragraph",
        text:
          "A Loteca é diferente: 14 jogos de futebol, e você marca mandante, empate ou visitante. Time forte ganha de time fraco com mais frequência, então existe informação para usar.",
      },
      {
        type: "paragraph",
        text:
          "Usei 1.283 concursos da API da Caixa (17.952 jogos) e cerca de 100 mil jogos com odds históricas do [football-data.co.uk](https://www.football-data.co.uk). Duas fontes de probabilidade:",
      },
      {
        type: "list",
        items: [
          "**Elo**: cada time começa com 1500 pontos e ganha ou perde pontos jogo a jogo, em ordem cronológica. Uma regressão logística transforma a diferença de Elo em probabilidade de 1, X e 2. A busca em grade escolheu K = 20 e vantagem de mando de 30 pontos.",
          "**Odds da Pinnacle** sem a margem da casa: o inverso das odds, normalizado para somar 1.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Separei os dados com cuidado: os 100 primeiros concursos só aquecem o Elo, os concursos 101 a 641 servem para ajustar os parâmetros e os concursos 642 a 1283 ficam para o teste, sem escolher nada com eles. Resultado em aposta simples:",
      },
      {
        type: "list",
        items: [
          "Odds quando o jogo tem, senão Elo: **7,02** acertos por concurso.",
          "Só Elo: 6,87 (49,0% por jogo).",
          "Sempre o mandante: 6,44 (46,0%).",
          "Chute aleatório: 4,67 (33,4%).",
        ],
      },
      {
        type: "image",
        src: "/blog/loterias-ia/loteca-teste.webp",
        alt: "Tabela do site comparando acertos por concurso das estratégias de odds, Elo, mandante e chute na Loteca",
        caption: "O teste da Loteca no site. O chute aleatório muda um pouco a cada build.",
      },
      {
        type: "paragraph",
        text:
          "Nos cerca de 4 mil jogos de teste com odds históricas, as odds acertaram 52,8% contra 50,1% do Elo, e combinar os dois não melhorou. As odds já embutem o que o Elo sabe, mais lesões e escalações. Por isso o Elo é só reserva.",
      },
      { type: "heading", level: 2, text: "6. O site e como ele se atualiza" },
      {
        type: "paragraph",
        text:
          "O site é estático na Netlify. O comando de build compila o TypeScript com esbuild, instala as dependências Python, baixa os sorteios novos e gera os JSON que as páginas leem:",
      },
      {
        type: "code",
        language: "toml",
        code: "[build]\n  command = \"npm run build && pip install -r requirements.txt && python update_dataset.py && python generate_results.py && python generate_loteca.py\"\n  publish = \".\"",
      },
      {
        type: "paragraph",
        text:
          "O build leva de 2 a 3 minutos. O botão \"Atualizar análise\" chama uma Netlify Function que dispara um novo build pelo build hook.",
      },
      {
        type: "paragraph",
        text:
          "O maior problema foi a Caixa. A API dela responde **HTTP 403** para servidores fora do Brasil, e o build da Netlify roda fora. Resolvi em três camadas:",
      },
      {
        type: "list",
        items: [
          "Na Mega-Sena, o build usa como reserva um espelho comunitário da API e valida cada concurso (6 dezenas únicas entre 1 e 60, número esperado). Se tudo falhar, mantém o CSV atual e o build segue.",
          "O navegador do visitante consulta a Caixa direto, porque a API permite CORS e o visitante está no Brasil. É assim que a página mostra a data certa do próximo sorteio e confere a previsão pendente sem esperar outro build.",
          "Na Loteca não existe espelho, então o histórico só avança quando eu rodo um script numa máquina no Brasil, que atualiza, registra as previsões, faz commit e push.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Como o build da Netlify não guarda arquivos, cada build baixa o `predicoes.json` do deploy anterior, acrescenta as top 10 do próximo concurso, confere as antigas e publica de novo. A primeira previsão de cada concurso é a que vale.",
      },
      { type: "heading", level: 2, text: "Limites" },
      {
        type: "list",
        items: [
          "Testei um modelo com 5 features. Outro algoritmo não muda o teto: se os sorteios são independentes, nada sobre o histórico passa do acaso.",
          "A falta de uniformidade nas frequências é real nos dados, mas não se repete entre as duas metades do histórico. Não sei a causa e não tirei conclusão dela.",
          "O registro das previsões feitas de verdade, daqui para frente, começou em novembro de 2026. Ainda são poucos concursos conferidos.",
          "Na Loteca, o teste das odds cobre principalmente ligas europeias e a Série A: estaduais e Série B não têm odds históricas grátis.",
          "O histórico da Loteca só avança quando eu rodo a atualização no Brasil.",
        ],
      },
      { type: "heading", level: 2, text: "Conclusão" },
      {
        type: "paragraph",
        text:
          "A resposta para a pergunta do título é não. Com 30 anos de sorteios, um modelo de Machine Learning validado com cuidado não prevê a Mega-Sena melhor que uma constante. As estratégias de apostador ficam todas em volta de 0,6 acerto por jogo, que é o que a matemática manda. Na Loteca existe sinal, e odds mais Elo acertam cerca de 2,4 jogos a mais por concurso que o chute. Mesmo assim a aposta continua com retorno esperado negativo: a Caixa retém parte da arrecadação e o prêmio é dividido entre os ganhadores.",
      },
      {
        type: "paragraph",
        text:
          "O projeto me deu prática em validação temporal, em comparar com baselines antes de comemorar e em montar um pipeline que se vira quando a fonte bloqueia o servidor. Se você joga, trate como entretenimento, com um valor que pode perder sem fazer falta. Nenhuma ferramenta, esta incluída, muda as chances a seu favor.",
      },
    ],
  },
  {
    slug: "hin-empresas-grafos-heterogeneos",
    title: "HIN Empresas: grafos heterogêneos, GNN e por que o modelo mais sofisticado perdeu",
    date: "2026-12-04",
    tags: ["Python", "Neo4j", "PyTorch Geometric", "GNN", "Machine Learning", "Dados Abertos"],
    excerpt:
      "Montei um grafo com 344 mil empresas da Grande Vitória, sócios, endereços e vínculos políticos para achar risco de sanção com GNN heterogênea. O modelo mais sofisticado perdeu para um XGBoost e uma GNN simples, e o post conta o porquê e o que revisei depois de publicar.",
    blocks: [
      {
        type: "paragraph",
        text:
          "Em agosto de 2026 eu montei um grafo com as **344.130 empresas da Grande Vitória (ES)**, seus sócios, endereços e vínculos políticos, e treinei redes neurais em grafos para encontrar empresas com risco de sanção administrativa. A aposta era que um modelo que *vê a rede* acharia o que uma planilha não acha. Não achou. Este post conta como o projeto, que chamei de **HIN Empresas**, foi construído, por que o modelo mais sofisticado perdeu para os mais simples e o que eu ainda estou revisando depois de publicar.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "Grafo heterogêneo com 5 tipos de nó (empresa, sócio, endereço, município, vínculo político), montado em **PyTorch Geometric** e espelhado no **Neo4j** para exploração.",
          "Só **188 de 344.130 empresas (0,055%)** têm sanção confirmada. Isso é ranking de risco, não classificação: a métrica é PR-AUC.",
          "Comparei três modelos: **XGBoost** tabular, **GNN homogênea** (GraphSAGE) e **HGT** (transformer de grafo heterogêneo), em 30 folds com teste pareado.",
          "No rótulo principal, o HGT ficou em último em todas as rodadas, inclusive depois de uma busca de hiperparâmetros que melhorou ele em 39%.",
          "O resultado virou um preprint no [Zenodo](https://doi.org/10.5281/zenodo.21961063). Depois dele, achei vazamento temporal parcial e um p-valor otimista, e documentei os dois.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. A pergunta" },
      {
        type: "paragraph",
        text:
          "Uma empresa ligada a outra já sancionada, por sócio em comum, mesmo endereço ou vínculo político do sócio, tem mais risco de também estar envolvida em irregularidade? E qual desses tipos de ligação carrega mais sinal? Dado tabular comum (CNAE, porte, capital social) olha cada empresa isolada. Um grafo olha as conexões.",
      },
      {
        type: "paragraph",
        text:
          "Os dados vêm do meu outro projeto, o dataset de empresas da Grande Vitória, que já cruza Receita Federal, JUCEES, CEIS/CNEP, dívida ativa, IBAMA, TSE e outras fontes por CNPJ. Escrevi sobre ele [neste post](https://brunokobi.tech/blog/grande-vitoria-empresas), e o painel está em [empresas.brunokobi.tech](https://empresas.brunokobi.tech). Base usada: 344.130 empresas, 231.890 vínculos de sócio, 7 municípios.",
      },
      { type: "heading", level: 2, text: "2. O rótulo era o problema mais difícil" },
      {
        type: "paragraph",
        text:
          "O rótulo é \"tem sanção administrativa\". Só 188 empresas têm. Com uma taxa-base de 0,055%, acurácia não diz nada, então tratei como detecção de anomalia: PR-AUC como métrica principal e o **lift**, que é o PR-AUC dividido pela taxa-base. Lift de 50× significa um ranking 50 vezes melhor que sortear.",
      },
      {
        type: "paragraph",
        text:
          "E o rótulo é **positivo-incompleto**: as 188 são as empresas que já foram pegas, não toda irregularidade que existe. Isso está escrito no texto, não escondido.",
      },
      {
        type: "paragraph",
        text:
          "O achado que mudou o escopo veio no segundo dia, reconferindo o banco: parte das 188 não tem sanção na própria empresa. Elas foram marcadas como positivas só por ter **sócio em comum com outra empresa sancionada**. Ou seja, o mecanismo do rótulo é o mesmo que a hipótese queria testar. Um modelo que usa a aresta de sócio teria uma vantagem \"de dentro\".",
      },
      {
        type: "image",
        src: "/blog/hin-empresas/circularidade-socio-comum.webp",
        alt: "Diagrama com um sócio sancionado como pessoa física ligado a duas empresas, A e B, nenhuma sancionada diretamente",
        caption: "Caso real anonimizado: as duas empresas só viram positivas por causa do sócio. É a circularidade que separei em outro rótulo.",
      },
      {
        type: "paragraph",
        text:
          "A saída foi ter dois rótulos. O principal, `y_direto`, usa só as **148 empresas com sanção direta**. O secundário, `y_qualquer`, inclui as 40 via sócio e serve só como análise de sensibilidade, sempre declarado.",
      },
      { type: "heading", level: 2, text: "3. O grafo" },
      {
        type: "paragraph",
        text:
          "A rede heterogênea tem cinco tipos de nó e três caminhos de hipótese (metapaths): empresa–sócio–empresa, empresa–endereço–empresa e empresa–vínculo político–empresa.",
      },
      {
        type: "image",
        src: "/blog/hin-empresas/metapaths.webp",
        alt: "Esquema de três metapaths: sócio comum, endereço comum e vínculo político comum ligando duas empresas",
        caption: "Os três metapaths de hipótese. Cada um liga duas empresas por um nó intermediário de outro tipo.",
      },
      {
        type: "paragraph",
        text:
          "Com 344 mil empresas, extrair metapath com busca em profundidade no `networkx` não escala. Troquei por produto de matrizes esparsas com `scipy.sparse`. A HIN completa monta em 23,5 segundos usando 0,44 GB, e cada metapath de hipótese sai em menos de 0,2 segundo.",
      },
      {
        type: "paragraph",
        text:
          "Dois bugs só apareceram com o banco real, nunca no dado sintético dos testes. O primeiro: `pandas.read_sql_query` devolve `NaN` para texto nulo, e `NaN or \"\"` não pega isso, porque `NaN` é *truthy*. O segundo foi pior: o nó `municipio` tem 7 nós para 344 mil empresas, e o produto do metapath via município tentou alocar **187 GiB**. Coloquei um guarda-corpo que estima o tamanho do produto antes de calcular. E a própria estimativa tinha um overflow silencioso em `int32`:",
      },
      {
        type: "code",
        language: "python",
        code: "# cast explicito para int64: indptr do scipy vem em int32, e np.dot em\n# int32 estoura silenciosamente\nnnz_por_coluna_a = np.diff(a.tocsc().indptr).astype(np.int64)\nnnz_por_linha_b = np.diff(b.tocsr().indptr).astype(np.int64)\nreturn int(np.dot(nnz_por_coluna_a, nnz_por_linha_b))",
      },
      {
        type: "paragraph",
        text:
          "Acima do limite, o código levanta `MetapathExplosionError` com uma mensagem clara em vez de derrubar a máquina. O metapath de município saiu da hipótese.",
      },
      {
        type: "paragraph",
        text:
          "O Neo4j (com Graph Data Science) roda num container na minha VPS e serve para explorar e validar o grafo em Cypher. Ele não treina nada: o treino é em PyTorch Geometric, na máquina local.",
      },
      { type: "heading", level: 2, text: "4. Os três modelos" },
      {
        type: "list",
        items: [
          "**Tabular**: XGBoost com peso de classe por fold, sem ver o grafo.",
          "**GNN homogênea**: os três metapaths colapsados num grafo empresa–empresa único (2.023.424 arestas), com GraphSAGE. Precisei podar endereços com grau muito alto, como grandes prédios comerciais, que dominavam o grafo.",
          "**HAN/HGT**: cada tipo de nó e relação modelado separadamente. Só a empresa tem atributos; sócio, endereço e vínculo político recebem embedding aprendido.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Avaliação: validação cruzada estratificada repetida (5 folds × 6 repetições = 30 folds), mesmos folds e mesma semente para os três modelos, e teste de Wilcoxon pareado sobre o PR-AUC de cada fold.",
      },
      {
        type: "paragraph",
        text:
          "A máquina local tem 7,8 GB de RAM. A configuração original do HGT estourou memória, então reduzi as dimensões e tirei o município. O pico caiu para cerca de 5 GB. Uma rodada completa dos três modelos levava de 7 a 16 horas, e três reboots perderam rodadas inteiras até eu colocar checkpoint por etapa.",
      },
      {
        type: "paragraph",
        text:
          "Também apareceu um bug de reprodutibilidade: `torch.manual_seed` era chamado na construção do modelo, não a cada fold. Movi a semente para dentro do `fit_predict` e escrevi um teste que \"suja\" o RNG global de propósito antes de comparar.",
      },
      { type: "heading", level: 2, text: "5. O resultado: o modelo mais sofisticado perdeu" },
      {
        type: "paragraph",
        text:
          "Rodei a comparação completa quatro vezes, conforme adicionava features (107, 117 e depois 124 colunas) e, por último, com o HGT ajustado. No rótulo principal, o HGT foi significativamente pior que o tabular nas quatro rodadas.",
      },
      {
        type: "paragraph",
        text:
          "A objeção óbvia é \"vocês não treinaram direito\". Ela era justa: os hiperparâmetros do HGT tinham sido reduzidos por causa de memória, não ajustados. Testei 6 configurações e descobri que o modelo estava **subtreinado, não subdimensionado**: só subir de 50 para 150 épocas quase triplicou o PR-AUC numa avaliação rápida de 5 folds. Rodada final, com o HGT ajustado (lift sobre a taxa-base):",
      },
      {
        type: "list",
        items: [
          "`y_direto` (principal): tabular **50,7×**, GNN homogênea **76,3×**, HGT **32,6×**.",
          "`y_qualquer` (secundário): tabular 43,2×, GNN homogênea 40,1×, HGT **60,8×**.",
        ],
      },
      {
        type: "paragraph",
        text:
          "O ajuste melhorou o HGT em 39% no rótulo principal (de 23,5× para 32,6×), mas ele continuou atrás do tabular (p=0,0024) e da GNN homogênea (p<0,0001). O modelo mais simples com sinal de grafo, a GNN homogênea, foi o melhor.",
      },
      {
        type: "paragraph",
        text:
          "No rótulo secundário o HGT vence. Mas é exatamente o rótulo contaminado pela regra do sócio comum. A leitura mais simples é que mais treino deixou o HGT aprender melhor a própria regra de rotulagem, não um sinal novo de risco. Se fosse sinal real, o ganho apareceria também no rótulo principal.",
      },
      { type: "heading", level: 3, text: "Dois ablations que desmentiram minhas explicações" },
      {
        type: "paragraph",
        text:
          "Primeiro, eu achava que o tabular ia bem porque ganhou features explícitas de grafo (grau em cada metapath). Isolei os grupos de features e vi que não: o tabular com 117 colunas, **sem** nenhuma das 7 features novas, era o melhor (75,8×). Cada grupo sozinho não piorava de forma significativa, mas os dois juntos pioravam (50,7×, p=0,0062). Com só 148 positivos, adicionar features plausíveis sem reajustar a regularização piorou o modelo.",
      },
      {
        type: "paragraph",
        text:
          "Segundo, eu explicava a derrota do HGT com \"sobrecarga de informação\": nós sem atributos diluindo o sinal. Removi um tipo de nó por vez (5 folds). Sem sócio, o PR-AUC quase não mudou (0,0244 para 0,0231). Sem endereço, caiu para 0,0080. Sem vínculo político, 0,0102. O sócio comum, o centro da hipótese, foi o que menos importou dentro do HGT.",
      },
      { type: "heading", level: 2, text: "6. Publicação, e o que achei depois" },
      {
        type: "paragraph",
        text:
          "Escrevi o artigo em inglês e a versão em português, e publiquei o preprint no [Zenodo](https://doi.org/10.5281/zenodo.21961063) em 16/08/2026, com DOI e licença CC BY 4.0. Tentei o arXiv antes, mas a política de endosso para contas novas sem e-mail institucional travou a submissão.",
      },
      {
        type: "paragraph",
        text:
          "Em novembro voltei ao projeto para verificar a robustez, separado do preprint e sem mexer nos números publicados:",
      },
      {
        type: "list",
        items: [
          "**Vazamento temporal parcial**: de 18% a 27% dos positivos com contrato público, dívida ativa, renúncia fiscal ou vínculo político só têm esse evento *depois* da sanção.",
          "**Elegibilidade**: 41% dos positivos estão entre 0,42% das empresas que têm contrato público. Sanção CEIS/CNEP atinge quase só quem fornece ao governo. Então \"tem contrato\" mede em boa parte quem *pode* ser sancionado, não quem é arriscado.",
          "**P-valor otimista**: o Wilcoxon trata os 30 folds como independentes, e eles não são. Implementei o teste t corrigido de Nadeau e Bengio, que deixa o erro-padrão 2,92× maior. Os logs antigos só guardaram média e desvio, então não dava para recalcular. Uma análise de limites mostra que só GNN homogênea > HGT sobrevive com correlação moderada entre folds.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Isso não muda a conclusão central, porque os três modelos usam as mesmas features. Muda a leitura dos lifts absolutos de 50× a 80×, que são em parte efeito de elegibilidade. Agora o script salva a métrica de cada fold no repositório, e rodei a comparação de novo com o código da versão publicada, num banco quase idêntico. O ranking se repetiu: no rótulo principal, a GNN homogênea ficou em primeiro, o tabular em segundo e o HGT em último.",
      },
      { type: "heading", level: 2, text: "Limites" },
      {
        type: "list",
        items: [
          "É um estudo **transversal**: feature e rótulo são fotografias de agora. Mostra associação, não prevê sanção no tempo.",
          "O rótulo é incompleto. Empresa \"negativa\" pode só não ter sido pega.",
          "Os ablations de tipo de nó usaram 5 folds, sem teste pareado. São sugestivos, não conclusivos.",
          "O banco exato do preprint não foi guardado. A rerodada é uma replicação em dados quase idênticos, não uma reprodução bit a bit.",
          "O teste corrigido sobre a rerodada ainda não foi calculado. Ainda faltam CV agrupada por comunidade, um baseline de propagação de rótulo e a avaliação só entre empresas com contrato público.",
          "Uma região, 7 municípios. Não sei se o resultado vale para outro lugar.",
        ],
      },
      { type: "heading", level: 2, text: "Conclusão" },
      {
        type: "paragraph",
        text:
          "Fui atrás de mostrar que uma GNN heterogênea enxerga risco que o modelo tabular não enxerga, e os dados disseram o contrário. Um XGBoost bem montado e uma GNN simples, que colapsa tudo num grafo só, ganharam do HGT no rótulo que importa, mesmo depois de eu dar a ele a melhor chance que consegui. Para um órgão de controle com orçamento limitado, a escolha defensável é o modelo mais simples.",
      },
      {
        type: "paragraph",
        text:
          "O que mais aprendi não foi sobre GNN. Foi conferir o rótulo antes de treinar, testar contra o banco real e não só contra dado sintético, guardar a métrica de cada fold e deixar o próprio resultado ser desmentido por um ablation. Duas das minhas explicações caíram assim, e o texto ficou melhor por isso.",
      },
    ],
  },
  {
    slug: "bpf-check-auditorias-sanitarias",
    title: "BPF Check: um app de auditoria sanitária que funciona sem internet",
    date: "2026-12-04",
    tags: ["React", "PWA", "Offline-first", "FastAPI", "n8n"],
    excerpt:
      "Como fiz o BPF Check, app de auditoria de Boas Práticas pela RDC 216 que funciona sem sinal na cozinha: banco no aparelho, fila idempotente, API própria em FastAPI e um assistente multiagente no n8n.",
    blocks: [
      {
        type: "paragraph",
        text:
          "O **BPF Check** é um app de auditoria de Boas Práticas em serviços de alimentação. A nutricionista abre o checklist da **RDC 216/2004** da Anvisa no celular, marca cada item como conforme, não conforme ou não aplicável, tira foto da evidência e no fim gera o relatório. Eu desenvolvi o app para a Rafaela Soares Souza Kobi, e ele virou o Trabalho de Conclusão de Curso dela na pós-graduação em Controle de Qualidade e Segurança de Alimentos do Ifes, Campus Piúma. Este post conta como o app funciona hoje, por que eu troquei o backend inteiro na versão 2 e o que deu trabalho para ele funcionar sem internet.",
      },
      {
        type: "image",
        src: "/blog/bpf-check/login.webp",
        alt: "Tela de login do BPF Check no celular, com o logo e o aviso Baseado na RDC 216/2004",
        caption: "A tela de entrada do app publicado. O botão de interrogação no canto abre o assistente.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "PWA em React + TypeScript + Vite, hospedado no Netlify e publicado na Google Play como TWA.",
          "Checklist da RDC 216/2004 por seções, com progresso, auto-save, foto por item e relatório em PDF.",
          "**Offline-first de verdade**: o banco do aparelho (IndexedDB) é a fonte de verdade da interface, e uma fila envia as mudanças quando a internet volta.",
          "Na versão 2.0.0 troquei o Supabase por uma **API própria em FastAPI + PostgreSQL 16** na minha VPS, com migração automática no primeiro login.",
          "Um assistente no **n8n** com um orquestrador e 8 agentes especialistas responde dúvidas sobre o app e sobre a RDC 216.",
          "Na avaliação do TCC com profissionais de Nutrição, o app teve **81,4 pontos** na escala SUS de usabilidade.",
          "93 commits entre dezembro de 2025 e novembro de 2026.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. O problema" },
      {
        type: "paragraph",
        text:
          "Auditoria de Boas Práticas ainda é feita muito em formulário de papel. O resumo do TCC aponta o que isso custa: rastreabilidade ruim, laudo que demora a sair e não conformidade que demora a ser corrigida. A ideia do BPF Check é simples: transformar os requisitos da RDC 216/2004 numa lista de verificação no celular, com foto tirada na hora, e deixar o relatório pronto no fim da visita.",
      },
      {
        type: "paragraph",
        text:
          "E a auditoria acontece em cozinha, despensa e câmara fria, onde o sinal de celular é ruim. Um app que trava sem internet não serve para esse trabalho.",
      },
      { type: "heading", level: 2, text: "2. O que o app faz" },
      {
        type: "list",
        items: [
          "**Painel inicial** com total de auditorias, em andamento, concluídas e taxa de conformidade.",
          "**Checklist por seção**, com a barra de progresso de cada seção. Cada item recebe conforme, não conforme ou não aplicável, mais uma observação.",
          "**Auto-save**: cada toque já fica salvo. Não existe botão de salvar.",
          "**Foto por item**, tirada direto pela câmera do aparelho, como evidência.",
          "**Finalização com validação**: a auditoria só é concluída com todos os itens respondidos.",
          "**Relatório** da auditoria com exportação em PDF (jsPDF + jspdf-autotable), histórico e lista de relatórios.",
          "**Perfil** com o estado da sincronização: o que ainda está na fila e se algo foi recusado.",
          "Navegação por uma barra inferior com Início, Auditorias, Relatórios, Perfil e um botão central de nova auditoria.",
        ],
      },
      {
        type: "paragraph",
        text:
          "O app é instalável como PWA e também está na [Google Play](https://play.google.com/store/apps/details?id=app.netlify.bpfcheck.twa). A versão da loja é uma TWA, que abre o próprio site dentro de um app Android. Por isso o frontend continua em `bpfcheck.netlify.app`: a TWA depende desse domínio.",
      },
      { type: "heading", level: 2, text: "3. Arquitetura" },
      {
        type: "list",
        items: [
          "**Frontend:** React 18, TypeScript, Vite, Tailwind e shadcn/ui, no Netlify.",
          "**Offline:** IndexedDB com Dexie.js e service worker gerado pelo `vite-plugin-pwa` (Workbox).",
          "**Backend:** FastAPI com psycopg, PostgreSQL 16 num container dedicado e as fotos num volume Docker. Roda na minha VPS, atrás do Traefik do Coolify.",
          "**Chat:** n8n na mesma VPS, chamado por uma função do Netlify que faz o papel de proxy.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Até a versão 1.x o backend era o Supabase: autenticação, banco e storage das fotos. Na 2.0.0, em novembro de 2026, eu troquei tudo por uma API própria. O motivo principal foi o offline: com a API sob meu controle, consegui desenhar todas as escritas para serem idempotentes, e isso simplificou muito a sincronização.",
      },
      { type: "heading", level: 2, text: "4. Offline-first: a parte difícil" },
      { type: "heading", level: 3, text: "A primeira tentativa" },
      {
        type: "paragraph",
        text:
          "O offline não saiu de primeira. O histórico do repositório tem um dia inteiro de março de 2026 com uma sequência de commits de offline seguida de um revert. A versão que foi ao ar em junho (v1.1.0) já guardava o checklist em cache e mantinha uma fila de envio, mas carregava um problema de origem: as auditorias criadas offline ganhavam um ID temporário, e o sincronizador precisava trocar esse ID pelo ID real do servidor depois do envio. Toda resposta e toda foto penduradas naquela auditoria tinham que ser remapeadas.",
      },
      { type: "heading", level: 3, text: "Como ficou na versão 2" },
      {
        type: "paragraph",
        text:
          "A regra nova é: **o banco local é a fonte de verdade da interface**. A tela sempre lê do IndexedDB. A API só alimenta esse banco e recebe as alterações. Três decisões fazem isso funcionar:",
      },
      {
        type: "list",
        items: [
          "**IDs gerados no aparelho.** Auditorias e fotos nascem com `crypto.randomUUID()`. Sem ID temporário, sem remapeamento.",
          "**Uma fila única e idempotente.** Toda alteração vira uma operação na tabela `outbox`, enviada em ordem. As rotas de escrita são `PUT` com o ID do aparelho, então reenviar a mesma operação é seguro. Uma edição nova do mesmo item substitui a pendente.",
          "**Conflito resolvido por item.** Cada resposta leva o horário em que foi feita no aparelho, e o servidor só aceita a versão mais nova (last-write-wins).",
        ],
      },
      {
        type: "paragraph",
        text:
          "No servidor, o last-write-wins cabe numa cláusula `WHERE` do upsert. Um reenvio atrasado com horário mais antigo simplesmente não atualiza nada:",
      },
      {
        type: "code",
        language: "sql",
        code: "INSERT INTO audit_items (audit_id, checklist_item_id, result, observation, updated_at)\nVALUES (%s, %s, %s, %s, %s)\nON CONFLICT (audit_id, checklist_item_id) DO UPDATE SET\n    result = EXCLUDED.result, observation = EXCLUDED.observation,\n    updated_at = EXCLUDED.updated_at\nWHERE audit_items.updated_at <= EXCLUDED.updated_at",
      },
      {
        type: "paragraph",
        text:
          "A fila roda ao abrir o app, ao reconectar, quando a aba volta a ficar visível e a cada 30 segundos. Ela separa dois tipos de erro. Falha temporária (rede, erro 5xx, 408, 429, 401) para a fila ali mesmo e tenta depois, sem perder a ordem. Erro definitivo, como uma validação recusada, tira só aquela operação da fila ativa para não travar o resto, e o app mostra um aviso com \"Tentar novamente\".",
      },
      { type: "heading", level: 3, text: "Fotos e dados da versão antiga" },
      {
        type: "paragraph",
        text:
          "Foto é o que mais pesa no IndexedDB e no plano de dados. Antes de guardar, o app reduz cada foto para no máximo 1600 px no lado maior, em JPEG com qualidade 80%, e só usa a versão reduzida se ela ficou menor que o original. Depois do upload, o arquivo sai do aparelho e fica só a URL.",
      },
      {
        type: "paragraph",
        text:
          "Quem tinha auditorias presas na fila da versão 1.x não perdeu nada: na primeira abertura, `src/lib/legacy.ts` move esses dados para a fila nova e apaga os bancos antigos.",
      },
      { type: "heading", level: 2, text: "5. A API própria" },
      {
        type: "paragraph",
        text:
          "A API tem poucas rotas: login, checklist, auditorias, respostas em lote, finalização e fotos. Alguns pontos:",
      },
      {
        type: "list",
        items: [
          "**Senhas em bcrypt**, compatíveis com os hashes `$2a$` do Supabase. Isso permitiu trazer as contas com a mesma senha.",
          "**Token JWT de 60 dias**, renovado a cada abertura online. Quem audita offline por dias não pode ser deslogado no meio do trabalho.",
          "**Finalização validada no servidor:** se faltar item, a API responde 409 com quantos itens foram respondidos e quantos existem.",
          "**Fotos privadas:** o storage não é público. Cada foto é servida por uma URL assinada com HMAC, válida por 7 dias.",
          "**Upload restrito** a JPEG, PNG e WebP, até 15 MB. SVG é recusado.",
          "**Limite de login:** 10 tentativas erradas para o mesmo e-mail em 15 minutos bloqueiam o login com 429.",
          "O schema fica em `api/schema.sql` e é aplicado de forma idempotente quando a API sobe.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Os testes da API usam um PostgreSQL embutido via `pgserver`, então rodam com `pytest` sem Docker. São 7 testes, cobrindo cadastro e login, um fluxo completo no estilo offline, permissões, o limite de tentativas, a recusa de SVG e a migração no primeiro login.",
      },
      { type: "heading", level: 3, text: "Migração do Supabase sem senha do banco" },
      {
        type: "paragraph",
        text:
          "Trocar de backend com usuários ativos tem um problema: não dá para pedir a todo mundo que crie conta de novo. A saída foi migrar no primeiro login. Quando alguém entra e ainda não existe na base nova, a API confere a senha no próprio Supabase. Se bater, cria a conta com **o mesmo id e a mesma senha** e, com o token dessa sessão, copia as auditorias, respostas, locais e fotos que aquela pessoa enxerga. O admin traz os dados de todos. Se a cópia falhar no meio, a conta fica marcada e a cópia é refeita no próximo login.",
      },
      {
        type: "paragraph",
        text:
          "Assim não precisei da senha do banco do Supabase. Um script manual, que usa essa senha, ficou no repositório como alternativa.",
      },
      { type: "heading", level: 2, text: "6. O assistente no n8n" },
      {
        type: "paragraph",
        text:
          "O botão de interrogação abre um chat. A mensagem vai para uma função do Netlify, que repassa para o webhook de um workflow no n8n. O workflow tem 15 nós e segue o caminho:",
      },
      {
        type: "code",
        language: "text",
        code: "Chat Trigger -> Orquestrador -> Parsear Rota -> Roteador -> Agente Especialista",
      },
      {
        type: "paragraph",
        text:
          "O **orquestrador** não responde nada. Ele só classifica a intenção e devolve um JSON de roteamento. Um nó de código extrai a rota desse JSON, com uma rota padrão de uso do app se o parse falhar, e um switch manda a mensagem para um dos **8 agentes**: uso do app, RDC geral, estrutura (seção 4.1), higiene, manipuladores, pragas e resíduos (4.2, 4.5 e 4.6), alimentos (4.7 a 4.10), documentação (4.11 e 4.12), sobre a autora e o TCC, e fora de escopo. Todos compartilham a mesma memória de janela, então a conversa mantém o contexto mesmo quando muda de agente.",
      },
      {
        type: "image",
        src: "/blog/bpf-check/agente-n8n.webp",
        alt: "Workflow do n8n com o gatilho de chat, o orquestrador, o roteador e oito agentes especialistas ligados a um modelo e a uma memória compartilhada",
        caption: "O fluxo do agente no editor do n8n. Nesta imagem os modelos ainda eram do Gemini; hoje os dois nós de modelo usam o OpenRouter.",
      },
      {
        type: "paragraph",
        text:
          "Separar por especialista deixa cada prompt curto e focado num pedaço da norma. O modelo hoje é o **NVIDIA Nemotron** no plano gratuito do **OpenRouter**, com temperatura 0.2, tanto no orquestrador quanto nos especialistas.",
      },
      { type: "heading", level: 2, text: "Limites" },
      {
        type: "list",
        items: [
          "**É preciso abrir o app online uma vez** antes de usar offline. O checklist é baixado a cada abertura com internet.",
          "**Conflito decidido pelo relógio do aparelho.** O last-write-wins é por item e confia no horário de quem respondeu.",
          "**Não há recuperação de senha por e-mail.** Quem esquece a senha precisa que o admin redefina.",
          "**O limite de tentativas de login fica na memória da API** e zera quando ela reinicia.",
          "**O chat depende de um plano gratuito.** O limite diário do OpenRouter é por conta, e essa conta é dividida com outro chat meu. Quando o limite acaba, o assistente para até o dia seguinte.",
          "**A migração automática depende do Supabase antigo continuar ativo**, para conferir a senha de quem ainda não entrou na versão nova.",
        ],
      },
      { type: "heading", level: 2, text: "Conclusão" },
      {
        type: "paragraph",
        text:
          "O que eu levo desse projeto é que offline-first não se adiciona no fim. Na primeira tentativa coloquei uma fila em cima de um app pensado para estar online, e veio o remapeamento de IDs. Na segunda, o banco do aparelho virou o centro, os IDs passaram a nascer no celular e a API aceita a mesma operação duas vezes. O código ficou menor e mais confiável.",
      },
      {
        type: "paragraph",
        text:
          "A outra lição é a mesma de sempre: as regras da RDC 216 e a rotina de uma auditoria vieram da Rafaela, não de mim. O código está no [GitHub](https://github.com/brunokobi/bpfcheck) e o app pode ser aberto em [bpfcheck.netlify.app](https://bpfcheck.netlify.app). Checklists de Boas Práticas com foto também aparecem no módulo de UAN da [Rafanutri](https://rafanutri.brunokobi.tech), que contei no post [Rafanutri: plataforma para nutricionistas](https://brunokobi.tech/blog/rafanutri-plataforma-nutricionista).",
      },
    ],
  },
  {
    slug: "frota-onibus-tempo-real",
    title: "Frota Realtime: os ônibus do Rio em tempo real num mapa WebGL",
    date: "2026-12-04",
    tags: ["MapLibre", "Mapbox", "WebGL", "Netlify Functions", "Dados Abertos", "JavaScript"],
    excerpt:
      "Um mapa com a frota de ônibus do Rio de Janeiro ao vivo, a partir da API pública de GPS da prefeitura: proxy que corta a resposta em 7 segundos, animação entre atualizações e MapLibre contra Mapbox lado a lado.",
    blocks: [
      {
        type: "paragraph",
        text:
          "**Frota Realtime** é um mapa que eu fiz para ver os ônibus do Rio de Janeiro andando pela cidade. Os dados vêm da API pública de GPS da Mobilidade Rio, passam por uma Netlify Function e são desenhados em WebGL sobre imagem de satélite. O código está no [GitHub](https://github.com/brunokobi/frotarealtime) e a demo em [frotarealtime.netlify.app](https://frotarealtime.netlify.app/). Foram 24 commits entre 21 de junho e 2 de julho de 2026. Este post conta como ele funciona, o que deu trabalho e o que ainda não está bom.",
      },
      {
        type: "image",
        src: "/blog/frota-tempo-real/mapa-rio.webp",
        alt: "Mapa de satélite do Rio de Janeiro com milhares de ícones de ônibus coloridos por velocidade, da Zona Oeste até a Baía de Guanabara",
        caption: "Print do README: a aba Mapbox com a frota sobre o satélite. Verde em movimento, amarelo lento, vermelho parado.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "Fonte: o endpoint `dados.mobilidade.rio/gps/sppo`, a API pública de GPS dos ônibus da Mobilidade Rio.",
          "Uma **Netlify Function** faz o proxy (a API não libera CORS para o navegador), corta a resposta em **7 segundos** ou **4 MB** e devolve o que chegou.",
          "O payload sai compacto: um array `[id, linha, velocidade, lng, lat]` por ônibus em vez de GeoJSON.",
          "O navegador busca de novo a cada **30 segundos** e anima cada ônibus da posição antiga para a nova em **4 segundos**.",
          "Duas engines lado a lado: **MapLibre GL** (sem token) e **Mapbox GL** (carregado só quando a aba abre), com um painel que mede FPS das duas.",
          "Hoje (4/12/2026) o endpoint da API responde 404, então a demo está sem dados. Detalhes em Limites.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. De onde vêm os dados" },
      {
        type: "paragraph",
        text:
          "A Prefeitura do Rio publica a posição dos ônibus do sistema municipal num endpoint aberto, sem chave: `https://dados.mobilidade.rio/gps/sppo`. Cada registro traz o número do ônibus (`ordem`), a `linha`, a `velocidade` e as coordenadas. Um detalhe que pega quem chega agora: latitude e longitude vêm como texto com **vírgula** decimal, no padrão brasileiro. Então a primeira coisa que o código faz é trocar a vírgula por ponto antes do `parseFloat`.",
      },
      {
        type: "paragraph",
        text:
          "Antes de escrever o mapa, fiz um script solto, o `teste.js`, só para medir a API: status HTTP, se a resposta vinha comprimida, tamanho em MB e tempo de download. Foi ele que mostrou o problema central do projeto: a resposta é grande e às vezes lenta, e às vezes nem é JSON, e sim uma página de erro.",
      },
      { type: "heading", level: 2, text: "2. O proxy: cortar a resposta em vez de esperar" },
      {
        type: "paragraph",
        text:
          "O navegador não consegue chamar a API direto por causa de CORS. A saída foi uma Netlify Function, `get-rio.js`, que faz a requisição em Node com `Accept-Encoding: gzip, deflate`, descomprime com `zlib` e devolve JSON com `Access-Control-Allow-Origin: *`.",
      },
      {
        type: "paragraph",
        text:
          "A primeira versão esperava a resposta inteira. Não funcionou bem: quando a API demorava, a função estourava o tempo e o mapa ficava vazio. No dia seguinte ao primeiro commit vieram três correções seguidas: cache no `localStorage`, um limite de 4 MB na resposta \"para evitar crash 502 da Netlify\" e o que chamei de **streaming parcial de 7s**. A ideia é simples: se em 7 segundos a resposta não terminou, eu corto a conexão e uso o que já chegou.",
      },
      {
        type: "code",
        language: "js",
        code: "const MAX_BYTES = 4 * 1024 * 1024; // 4MB\nconst DEADLINE_MS = 7000;          // corta em 7s e usa o que chegou\n\n// ...\nif (motivo === 'parcial') {\n  const ultimoFechamento = rawData.lastIndexOf('}');\n  // ...\n  jsonParaParsear = rawData.slice(0, ultimoFechamento + 1) + ']';\n}",
      },
      {
        type: "paragraph",
        text:
          "Como a resposta é um array de objetos, cortar no meio deixa um JSON quebrado. O reparo procura o último `}` recebido, descarta o resto e fecha o array com `]`. O resultado é um JSON válido com os ônibus que chegaram até ali. A resposta leva um campo `parcial: true` para o front saber que a lista pode estar incompleta. Se em 7 segundos não chegou nem um objeto inteiro, a função devolve 504. Se o que chegou não começa com `[`, devolve 502 com os primeiros 200 caracteres da resposta, o que ajuda muito a descobrir o que a API mandou de fato.",
      },
      { type: "heading", level: 2, text: "3. Um payload menor" },
      {
        type: "paragraph",
        text:
          "Na mesma função, cada registro vira um array de cinco posições. Registros sem coordenada ou com coordenada zero são descartados ali mesmo:",
      },
      {
        type: "code",
        language: "js",
        code: "const lat = parseFloat(onibus.latitude.replace(',', '.'));\nconst lng = parseFloat(onibus.longitude.replace(',', '.'));\nif (isNaN(lng) || isNaN(lat) || lng === 0 || lat === 0) return null;\nreturn [onibus.ordem, onibus.linha, parseFloat(onibus.velocidade) || 0, lng, lat];",
      },
      {
        type: "paragraph",
        text:
          "No README anotei a diferença: cerca de 600 KB contra cerca de 3 MB, uns 70% menor do que mandar GeoJSON completo. O GeoJSON só é montado no navegador, na hora de entregar para o mapa.",
      },
      { type: "heading", level: 2, text: "4. O mapa" },
      { type: "heading", level: 3, text: "Duas camadas e um cluster" },
      {
        type: "paragraph",
        text:
          "O mapa base é o satélite da Esri (World Imagery) no MapLibre e o estilo `satellite-streets-v12` no Mapbox. Os ônibus ficam numa source GeoJSON com cluster ligado até o zoom 10. Afastando o mapa, os pontos viram bolhas com a contagem, que mudam de cor a partir de 100 e de 500 ônibus. Clicar numa bolha dá zoom até ela se abrir. Do zoom 10 para dentro aparecem os ícones com o número da linha embaixo.",
      },
      {
        type: "paragraph",
        text:
          "O ícone é um SVG de ônibus gerado em três cores, e quem escolhe a cor é uma expressão do próprio estilo, sem JavaScript por ônibus: velocidade 0 é vermelho, abaixo de 20 km/h é amarelo, o resto é verde.",
      },
      {
        type: "code",
        language: "js",
        code: "'icon-image': ['case',\n  ['==', ['to-number', ['get', 'velocidade']], 0], 'bus-red',\n  ['<', ['to-number', ['get', 'velocidade']], 20], 'bus-yellow',\n  'bus-green']",
      },
      {
        type: "paragraph",
        text:
          "Também tem uma camada de **heatmap** que liga por botão, um **filtro por linha** (digito `606` e só sobram os ônibus dessa linha, com a contagem) e um **rastro**: o navegador guarda as últimas 10 posições de cada ônibus e, ao clicar num deles, desenha esse histórico como uma linha pontilhada.",
      },
      { type: "heading", level: 3, text: "O que deixei de fora para ganhar desempenho" },
      {
        type: "list",
        items: [
          "`antialias: false` na criação do mapa.",
          "`maxBounds` travando a câmera no Rio, de -44.5/-23.5 a -42.5/-22.0. Fora disso nenhum tile é baixado.",
          "`text-ignore-placement: true` nos rótulos das linhas, para a engine não recalcular colisão de texto a cada atualização.",
          "`tolerance: 0` na source, porque simplificação de geometria não faz sentido para pontos.",
        ],
      },
      { type: "heading", level: 2, text: "5. Fazer os ônibus andarem" },
      {
        type: "paragraph",
        text:
          "Com uma atualização a cada 30 segundos, os ônibus pulariam de um lugar para outro. Para não pular, guardo a posição anterior de cada um e, quando chegam dados novos, interpolo entre a posição velha e a nova durante 4 segundos, com easing, usando `requestAnimationFrame`. Ônibus que não existiam antes aparecem direto na posição nova.",
      },
      {
        type: "code",
        language: "js",
        code: "const DURATION = 4000;\nfunction frame(now) {\n  const t = easeInOut(Math.min((now - startTime) / DURATION, 1));\n  renderData({ parcial: data.parcial, buses: data.buses.map(([id, linha, vel, lng, lat]) => {\n    const o = oldPos.get(id);\n    return o ? [id, linha, vel, lerp(o[0], lng, t), lerp(o[1], lat, t)] : [id, linha, vel, lng, lat];\n  }) });\n  if (t < 1) animFrameId = requestAnimationFrame(frame); else animFrameId = null;\n}",
      },
      {
        type: "paragraph",
        text:
          "O polling para quando a aba fica escondida (`visibilitychange`) e volta com uma busca imediata quando ela reaparece. Uma busca nova cancela a anterior com `AbortController`, e uma flag impede duas buscas ao mesmo tempo. Essas foram as correções de race condition de 25 de junho.",
      },
      {
        type: "paragraph",
        text:
          "Quando a API falha, o mapa não fica em branco: o último resultado bom fica salvo no `localStorage` e é exibido com um aviso de \"API indisponível\" e a idade do dado.",
      },
      { type: "heading", level: 2, text: "6. MapLibre contra Mapbox" },
      {
        type: "paragraph",
        text:
          "No dia 27 de junho coloquei duas abas: MapLibre GL 3.6.2 e Mapbox GL 3.6.0. As duas recebem exatamente os mesmos dados, com cluster, heatmap, rastro, cores e filtro iguais. O Mapbox só é baixado quando alguém clica na aba dele, e o token vem de uma segunda function, `get-mapbox-token`, que lê uma variável de ambiente do Netlify.",
      },
      {
        type: "paragraph",
        text:
          "Na aba do Mapbox entrei com o que ele tem e o MapLibre não tem pronto: prédios 3D a partir do zoom 14 com cor pela altura, câmera inclinada a 50 graus e névoa (`setFog`). O botão **Análise** abre um painel que mede FPS, tempo de frame e o tempo até o primeiro frame depois de cada atualização, para as duas engines.",
      },
      {
        type: "image",
        src: "/blog/frota-tempo-real/paineis.webp",
        alt: "Recorte do mapa com o painel de estatísticas da frota no topo e o painel de análise de renderização embaixo, comparando MapLibre e Mapbox",
        caption: "Recorte do mesmo print: estatísticas da frota em cima e o painel de análise embaixo. Nessa medição o Mapbox ficou em 60 FPS e o MapLibre em 35.",
      },
      {
        type: "paragraph",
        text:
          "No momento daquele print, o painel de estatísticas mostrava 33% dos ônibus parados, velocidade média de 16 km/h e a linha 606 como a de mais ônibus na rua, com 252. O painel de análise mostrava 60 FPS no Mapbox e 35 no MapLibre. É uma medição só, numa máquina, com as duas abas carregadas. Serve para comparar as engines naquele momento, não como benchmark.",
      },
      { type: "heading", level: 2, text: "Limites" },
      {
        type: "list",
        items: [
          "**A demo está sem dados agora.** Em 4/12/2026, `dados.mobilidade.rio/gps/sppo` responde 404 com `no Route matched with those values`, e a minha function devolve 502. Ou o endpoint mudou de endereço, ou saiu do ar. Quem abre o site pela primeira vez vê o erro, porque não tem cache.",
          "**\"Frota Ativa\" conta registros, não ônibus.** O código não deduplica por número do ônibus. O print mostra 21.956, enquanto o README fala em mais de 4.000 pontos. Se a API manda mais de um registro por veículo, o número infla, e o percentual de parados e a velocidade média também ficam distorcidos.",
          "**Resposta parcial é resposta incompleta.** Quando o corte de 7 segundos entra, parte da frota simplesmente não aparece naquela atualização.",
          "**A function aceita certificado inválido** (`rejectUnauthorized: false`). Foi o que destravou a conexão, mas não deveria ficar assim.",
          "**A animação reconstrói tudo a cada frame.** Durante os 4 segundos, cada frame gera o GeoJSON inteiro e chama `setData` de novo. Funciona, mas é o ponto mais caro do front.",
          "**O fallback de cache só atualiza o MapLibre.** Na aba do Mapbox, se a API falhar, os dados em cache não são redesenhados.",
          "**O token do Mapbox é entregue ao navegador.** É um token público, mas precisa estar restrito por URL no painel do Mapbox para não consumirem a cota.",
          "O projeto é um `index.html` com o JavaScript inline. Não tem testes.",
        ],
      },
      { type: "heading", level: 2, text: "Conclusão" },
      {
        type: "paragraph",
        text:
          "O mais útil que tirei daqui foi a decisão de não esperar a API. Com uma fonte lenta e grande, cortar em 7 segundos, consertar o JSON e mostrar o que chegou deu um mapa que quase sempre tem alguma coisa na tela, junto com o cache local para quando nada chega. O resto (payload compacto, cor pela expressão do estilo, câmera travada no Rio) é tirar trabalho da CPU e da rede para sobrar para a GPU.",
      },
      {
        type: "paragraph",
        text:
          "O próximo passo é óbvio: descobrir o que aconteceu com o endpoint e voltar a ter dados. Depois disso, deduplicar por número do ônibus para os números do painel serem confiáveis. Se você gosta de mapa com dado ao vivo, o post sobre o [globo 3D em tempo real](/blog/globo-tempo-real) segue a mesma linha, só que com o planeta inteiro.",
      },
    ],
  },
  {
    slug: "fullstack-invasion-3d",
    title: "Fullstack Invasion 3D: meu portfólio virou um jogo de disco voador em React Three Fiber",
    date: "2026-12-04",
    tags: ["React", "Three.js", "React Three Fiber", "Game Dev", "Performance", "Supabase"],
    excerpt:
      "Uma versão jogável do meu portfólio: você pilota um disco voador, abduz vacas com nomes de tecnologias e disputa um placar global. Como foi feito e o que deu trabalho para rodar liso no navegador.",
    blocks: [
      {
        type: "paragraph",
        text:
          "**Fullstack Invasion 3D** é uma versão jogável do meu portfólio. Em vez de rolar uma página, você pilota um disco voador sobre uma fazenda à noite, abduz vacas que carregam o nome das tecnologias que eu uso e abre meus projetos voando até objetos espalhados pelo mapa. Quem termina rápido entra num placar global que aparece num telão dentro da própria cena. Está no ar em [brunokobi3d.netlify.app](https://brunokobi3d.netlify.app) e o código está no [GitHub](https://github.com/brunokobi/brunokobigame). Este post conta como ele funciona e o que deu trabalho.",
      },
      {
        type: "image",
        src: "/blog/fullstack-invasion-3d/fazenda.webp",
        alt: "Visão geral da fazenda: disco voador sobre a estrada, vacas com nomes de tecnologias, milharal, trator, celeiro, antena, objetos de projetos e o telão do placar",
        caption: "A fazenda numa versão anterior ao visual noturno: vacas à esquerda, celeiro (Sobre mim), antena (Contato), pasta e globo (Projetos e Mapas) e o telão do Top 10.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "React + TypeScript com **React Three Fiber** para o 3D e **Rapier** para a física, tudo rodando no navegador.",
          "O objetivo é abduzir **8 vacas**, cada uma com uma tecnologia (React, TypeScript, Node.js, Python, AWS, Docker, PHP e PostgreSQL), no menor tempo possível.",
          "O placar fica no **Supabase**: Top 10 por tempo, atualizado em tempo real por WebSocket e mostrado num telão 3D.",
          "Teclado (WASD + Espaço) no computador, joystick virtual e botão de abdução no celular.",
          "A maior parte do trabalho depois da primeira versão foi **desempenho**: tirar re-renders do React do loop de 60 quadros por segundo, cortar luzes e sombras e só baixar o pacote 3D quando o jogador clica para começar.",
          "51 commits, de fevereiro a novembro de 2026.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. A ideia e como se joga" },
      {
        type: "paragraph",
        text:
          "Portfólio costuma ser uma lista de cards. Eu queria que a pessoa explorasse o conteúdo. A cena é uma fazenda sob o luar: estrada no meio, milharal e trator de um lado, celeiro e antena do outro, colinas e montanhas no horizonte, lua cheia, estrelas e vagalumes. Cada parte do portfólio virou um lugar:",
      },
      {
        type: "list",
        items: [
          "**Celeiro**: abre o \"Sobre mim\".",
          "**Antena parabólica**: abre o formulário de contato.",
          "**Pasta \"Confidential\"**: abre a lista de projetos (Rafanutri, Tabela ACFDV, o mestrado com o grafo de empresas, Presence Now e o Sistema de Mapas).",
          "**Globo**: abre um mapa interativo com marcos do mundo e leitura em voz alta.",
          "**Vacas**: cada uma leva o nome de uma tecnologia flutuando sobre a cabeça.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Os controles são poucos. **W A S D** movem o disco, **Espaço** ou **Enter** liga o raio abdutor enquanto a tecla estiver pressionada, e arrastar o mouse gira a câmera. Para abrir um projeto, basta encostar o disco no objeto ou clicar nele. Na primeira abdução começa a corrida: o cronômetro roda desde que a cena aparece e para quando a oitava vaca é coletada.",
      },
      { type: "heading", level: 2, text: "2. A pilha" },
      {
        type: "list",
        items: [
          "**React 18 + TypeScript + Vite**, com Tailwind e Framer Motion na interface por cima do canvas.",
          "**@react-three/fiber** para declarar a cena 3D como componentes React, e **@react-three/drei** para estrelas, nuvens, texto 3D, instancing e controles de câmera.",
          "**@react-three/rapier** para física: o disco, as vacas e as zonas de colisão dos objetos são corpos rígidos.",
          "**@react-three/postprocessing** para bloom, vinheta e tone mapping ACES.",
          "**Zustand** para o estado do jogo (vacas coletadas, cronômetro, qual janela está aberta).",
          "**Supabase** para o placar e o formulário de contato. Deploy no **Netlify**, com um redirect que manda toda rota para o `index.html`.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Quase tudo na cena é geometria feita em código: o disco é um cilindro com uma cúpula de vidro, as vacas são caixas, o milharal são 600 cilindros e 600 cápsulas desenhados com instancing, e a antena é montada a partir de blocos repetidos. Os únicos arquivos externos de cena são a textura da grama e os sons.",
      },
      { type: "heading", level: 2, text: "3. As mecânicas" },
      { type: "heading", level: 3, text: "O disco" },
      {
        type: "paragraph",
        text:
          "O disco é um corpo dinâmico do Rapier com gravidade zero e rotação travada. A cada quadro eu leio as teclas (e o joystick, no celular), normalizo o vetor para a diagonal não ser mais rápida e aplico a velocidade direto no corpo. A inclinação é só visual: o grupo da nave pende para o lado do movimento e balança de leve.",
      },
      {
        type: "code",
        language: "tsx",
        code: "const velocityX = x * MOVE_SPEED;\nconst velocityZ = z * MOVE_SPEED;\n\n// Aplica a velocidade linear\nrigidBodyRef.current.setLinvel({ x: velocityX, y: 0, z: velocityZ }, true);\n\n// Atualiza posição via ref mutável (sem re-renders Zustand)\nconst currentPos = rigidBodyRef.current.translation();\nufoPositionRef.x = currentPos.x;\nufoPositionRef.y = currentPos.y;\nufoPositionRef.z = currentPos.z;",
      },
      { type: "heading", level: 3, text: "A abdução" },
      {
        type: "paragraph",
        text:
          "Cada vaca mede a distância horizontal até o disco. Se estiver a menos de 3 unidades com o raio ligado, ela começa a subir: ganha velocidade vertical, é puxada para o centro do raio, gira, encolhe até 70% do tamanho e passa a brilhar em verde. Se o jogador solta o raio, o progresso volta mais rápido do que subiu e a vaca cai.",
      },
      {
        type: "paragraph",
        text:
          "A coleta acontece quando o topo da vaca encosta na parte de baixo do disco, ou quando o Rapier registra contato físico entre os dois com o raio ligado. Antes, a vaca só sumia depois de passar de uma altura fixa, já acima da cúpula, o que parecia errado. Um `ref` impede que as duas checagens contem a mesma vaca duas vezes.",
      },
      { type: "heading", level: 3, text: "O placar" },
      {
        type: "paragraph",
        text:
          "Ao coletar a oitava vaca, o jogo para o cronômetro e consulta os 10 melhores tempos no Supabase. Se ainda há menos de 10 registros, ou se o tempo é menor que o pior do Top 10, aparece um formulário com nome de até 5 letras e país. O país vem pré-selecionado por geolocalização do IP e pode ser trocado. O telão 3D assina as mudanças da tabela `leaderboard` e recarrega o Top 10 quando alguém grava um recorde.",
      },
      {
        type: "paragraph",
        text:
          "Sem as variáveis do Supabase o jogo continua funcionando: o cliente fica `null` e só o placar e o contato ficam desligados. Isso facilita rodar localmente sem configurar nada.",
      },
      { type: "heading", level: 2, text: "4. Desempenho: o React não pode estar no loop de 60 fps" },
      {
        type: "paragraph",
        text:
          "A primeira versão rodava, mas pesava. Em maio de 2026 fiz uma rodada de otimização em três commits, e quase todos os problemas tinham a mesma causa: estado do React sendo atualizado a cada quadro.",
      },
      {
        type: "paragraph",
        text:
          "O exemplo mais claro era a posição do disco. Ela ficava no Zustand e as 8 vacas a assinavam para calcular a distância. Cada quadro, cada vaca re-renderizava. A mensagem do commit estima cerca de 480 re-renders por segundo. A solução foi tirar a posição do estado e colocá-la num objeto comum:",
      },
      {
        type: "code",
        language: "ts",
        code: "// Posição do OVNI compartilhada entre componentes como objeto mutável.\n// Atualizado todo frame em UFO.tsx, lido em TechCows.tsx.\n// Usar um objeto simples evita chamadas ao Zustand (e re-renders) a 60fps.\nexport const ufoPositionRef = {\n  x: 0,\n  y: 0,\n  z: 0,\n};",
      },
      {
        type: "paragraph",
        text:
          "A mesma regra virou padrão no resto do jogo:",
      },
      {
        type: "list",
        items: [
          "O progresso da abdução de cada vaca saiu do `useState` para `useRef`, e escala, brilho e opacidade são alterados direto nas malhas. O estado só muda nas bordas, quando a vaca começa ou para de brilhar.",
          "O joystick do celular usa `useMotionValue` do Framer Motion, que mexe no DOM sem re-renderizar.",
          "O cronômetro do HUD passou de 10 ms para 50 ms por atualização, e o HUD assina cada campo do store separadamente.",
          "O personagem que atravessa o céu em dois momentos da partida só é montado durante essas janelas de voo. Fora delas, não existe na cena.",
          "A câmera só chama `controls.update()` quando ainda está se movendo para o alvo.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Do lado da GPU, os cortes foram: 8 luzes pontuais do anel do disco viraram uma só; a resolução de renderização ficou limitada a 1,5x e passou a cair sozinha com `AdaptiveDpr`; as rochas do horizonte viraram instâncias de uma única malha; o HDRI de ambiente saiu; a névoa exponencial virou linear; as vacas deixaram de usar detecção contínua de colisão, desnecessária para objetos lentos; e o mapa de sombra caiu de 2048 para 512 pixels.",
      },
      { type: "heading", level: 2, text: "5. Carregar só quando precisa" },
      {
        type: "paragraph",
        text:
          "A tela inicial era um timer falso de 5 segundos. Depois dele o jogo navegava para outra rota e só então montava a cena, então havia um segundo carregamento escondido logo depois da barra chegar a 100%.",
      },
      {
        type: "image",
        src: "/blog/fullstack-invasion-3d/loading.webp",
        alt: "Tela inicial escura com estrelas e o botão Inicializar Sistema",
        caption: "A tela inicial. O pacote 3D só é baixado depois do clique.",
      },
      {
        type: "paragraph",
        text:
          "Em julho juntei as duas coisas. A cena 3D virou um `import()` dinâmico disparado só no clique em \"Inicializar Sistema\". A barra de progresso anda suavemente até 92% e só chega a 100% quando a cena avisa que está pronta: física carregada, textura carregada e 3 quadros já renderizados, para não marcar pronto num quadro que ainda está compilando shaders. Só então o loading some, a música começa e o cronômetro dispara.",
      },
      {
        type: "paragraph",
        text:
          "Tinha uma pegadinha no Vite. Eu tinha colocado `three` e o Rapier em chunks nomeados no `manualChunks`, achando que ajudaria o cache. Isso fazia o Vite pré-carregar esse pacote já no `index.html`, antes do clique, e anulava a divisão. Tirei os dois de lá e deixei o Rollup decidir; ficaram só `framer` e `vendor`.",
      },
      { type: "heading", level: 2, text: "6. O visual noturno e um bug de tela preta" },
      {
        type: "paragraph",
        text:
          "Em novembro refiz a iluminação. O céu é um domo com um shader simples: degradê de quase preto no alto para roxo-azulado no horizonte, com um brilho em volta da lua. A luz principal vem da direção da lua e projeta sombra, há uma luz frontal sem sombra para tirar os objetos da silhueta e duas contraluzes, uma quente do lado do celeiro e uma roxa do lado do milharal. Por cima, bloom nas luzes neon, vinheta e tone mapping ACES. Para o pós-processamento funcionar com a versão do `three` do projeto, a biblioteca `postprocessing` ficou fixada em 6.36.x via `overrides` no `package.json`.",
      },
      {
        type: "paragraph",
        text:
          "Esse visual trouxe um bug curioso: a tela inteira ficava preta enquanto o raio estava ligado. A luz do raio, com intensidade 200 e colada no motor, gerava um brilho especular tão forte que estourava o buffer HDR. O bloom espalhava esse valor inválido pela imagem toda. A correção foi descer a luz para baixo do motor e reduzir a intensidade para 40.",
      },
      { type: "heading", level: 2, text: "Limites" },
      {
        type: "list",
        items: [
          "**Testes quase não existem.** O único arquivo de teste do repositório é um exemplo que verifica `true`. A física e o placar foram testados jogando.",
          "**Algumas decisões de desempenho voltaram atrás** com o visual noturno: o mapa de sombra subiu de 512 para 1024 e as estrelas voltaram a 2500. Não medi o impacto disso em celulares mais fracos.",
          "**O celular joga, mas o mouse ainda manda.** Joystick e botão de abdução existem, mas a câmera é pensada para arrastar com o mouse.",
          "**A lista de países do formulário tem 13 opções.** Se a geolocalização devolver um país fora dela, fica o Brasil como padrão.",
        ],
      },
      { type: "heading", level: 2, text: "Conclusão" },
      {
        type: "paragraph",
        text:
          "O que mais aprendi aqui foi separar dois mundos. O React é ótimo para dizer *o que* existe na cena e para a interface em volta dela. O que muda a cada quadro (posição, escala, brilho, progresso) precisa ficar fora dele, em refs e objetos mutáveis. Quando essa regra entrou, o jogo ficou leve o bastante para o celular.",
      },
      {
        type: "paragraph",
        text:
          "O próximo passo natural é mover a validação do recorde para o servidor e escrever testes para a lógica de abdução e do placar. Enquanto isso, o disco está estacionado na fazenda esperando piloto em [brunokobi3d.netlify.app](https://brunokobi3d.netlify.app).",
      },
    ],
  },
  {
    slug: "rafanutri-plataforma-nutricionista",
    title: "Rafanutri: uma plataforma para nutricionistas, do consultório à cozinha industrial",
    date: "2026-12-04",
    tags: ["Next.js", "Directus", "PostgreSQL", "Saúde", "Produto", "Full-stack"],
    excerpt:
      "Como foi construir a Rafanutri, a plataforma criada pela nutricionista Rafaela Soares Souza Kobi: consultório, app do paciente, UAN, saúde pública e IA num só lugar, com Next.js, Directus e Postgres numa VPS própria, isolamento entre consultórios e centenas de testes automatizados.",
    blocks: [
      {
        type: "paragraph",
        text:
          "A [Rafanutri](https://rafanutri.brunokobi.tech/) é uma plataforma de trabalho para nutricionistas, criada pela nutricionista **Rafaela Soares Souza Kobi**, que tem pós-graduação na área. A ideia, as regras do dia a dia do consultório e da cozinha e o que cada tela precisa mostrar vieram dela; eu fiz o desenvolvimento. Este post conta o que a plataforma faz, como ela foi construída e o que ainda falta.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "**O problema:** o nutricionista usa uma ferramenta para calcular a dieta, outra para a agenda, o WhatsApp para falar com o paciente e uma planilha para o financeiro. A Rafanutri junta tudo isso num lugar só.",
          "**O que tem:** consultório clínico e esportivo, materno-infantil, saúde pública, UAN (cozinhas industriais, hospitais e escolas) com gestão de qualidade, gestão do consultório, assistente de IA e uma área para o paciente acompanhar o plano no celular.",
          "**Stack:** Next.js 16 e React 19 no front, Directus 12 sobre Postgres 16 no back, tudo na minha VPS da Oracle Cloud (ARM64) com Coolify.",
          "**Números:** 305 commits entre 09/11 e 29/11/2026, 91 migrações de banco e 761 testes unitários, além de testes do banco e de ponta a ponta.",
          "**Dá para testar sem cadastro:** há demonstrações ao vivo do [consultório](https://rafanutri.brunokobi.tech/demo/clinico) e da [UAN](https://rafanutri.brunokobi.tech/demo/uan), com dados fictícios que voltam ao original toda madrugada.",
        ],
      },
      { type: "heading", level: 2, text: "1. De onde veio a ideia" },
      {
        type: "paragraph",
        text:
          "Quem conhece a rotina de um nutricionista sabe quanto tempo vai embora fora da consulta: montar o plano alimentar, refazer cálculos, mandar PDF, lembrar paciente de consulta, cobrar. Na nutrição de produção (restaurantes, hospitais, escolas), o problema é outro: checklists de Boas Práticas em papel, temperatura anotada à mão, ficha técnica numa planilha e documentação montada às pressas quando a fiscalização aparece.",
      },
      {
        type: "paragraph",
        text:
          "A Rafaela trouxe as duas realidades. O objetivo que ficou escrito no produto foi reduzir o tempo de montar um plano alimentar para menos de 10 minutos e trocar papel e planilha da cozinha por registros digitais prontos para a fiscalização (RDC 216/2004).",
      },
      { type: "heading", level: 2, text: "2. O que a plataforma faz" },
      { type: "heading", level: 3, text: "Consultório" },
      {
        type: "paragraph",
        text:
          "Pacientes, agenda, anamnese respondida pelo próprio paciente por link, avaliações antropométricas, plano alimentar com cálculo em tempo real e substituições, PDF com a marca do consultório, prontuário com evoluções assinadas, exames com valores de referência e recordatório alimentar. A base de alimentos tem cerca de 17.000 itens de quatro fontes: TACO (597), IBGE POF 2008-2009 (1.923), Open Food Facts (8.406) e USDA SR Legacy (6.132).",
      },
      {
        type: "image",
        src: "/blog/rafanutri/clinico-ficha.webp",
        alt: "Ficha de uma paciente fictícia na Rafanutri com alergias em destaque, cartões de consultas, peso, plano alimentar e gráfico de evolução do peso",
        caption: "Ficha da paciente na demonstração do consultório: alergias no topo, resumo e evolução do peso. Dados fictícios.",
      },
      { type: "heading", level: 3, text: "Área do paciente" },
      {
        type: "paragraph",
        text:
          "O paciente vê o plano no celular, com as refeições do dia, receitas, recomendações e PDFs. Também registra peso, água e refeições do diário alimentar com foto, e conversa com o nutricionista por mensagens. Os lembretes saem pelo Telegram. Em caso de transtorno alimentar, o app esconde peso e IMC e a plataforma nunca sugere plano de emagrecimento.",
      },
      {
        type: "image",
        src: "/blog/rafanutri/app-plano.webp",
        alt: "Tela do app do paciente com o plano alimentar de demonstração: energia, proteínas, carboidratos e gorduras do dia e o café da manhã",
        caption: "Plano alimentar no celular do paciente, na demonstração. Dados fictícios.",
      },
      { type: "heading", level: 3, text: "UAN e Qualidade" },
      {
        type: "paragraph",
        text:
          "É o módulo mais extenso. Tem checklists de Boas Práticas no celular (com foto e assinatura), temperaturas com alerta, não conformidades, fichas técnicas com custo e nutrientes, cardápio cíclico que se preenche sozinho seguindo as regras do contrato, compras, estoque por lote, APPCC, rótulo nutricional da IN 75/2020 e dietas hospitalares por leito. Cada pessoa entra na tela do seu papel: o cozinheiro vê o seu turno, a responsável técnica vê o painel da unidade.",
      },
      {
        type: "paragraph",
        text:
          "Algumas regras saíram direto das normas da profissão. O painel confere se a unidade tem o número mínimo de nutricionistas pela Resolução CFN 600/2018, e o cardápio escolar é conferido pela Resolução CD/FNDE nº 6/2020 do PNAE, incluindo o mínimo de 45% de compras da agricultura familiar.",
      },
      {
        type: "image",
        src: "/blog/rafanutri/uan-painel.webp",
        alt: "Painel de uma cozinha hospitalar de demonstração com atalhos por área, checklists do dia, equipamentos, quadro de nutricionistas pela Resolução CFN 600/2018 e um alerta de temperatura",
        caption: "Painel da unidade na demonstração da UAN: o quadro de nutricionistas é conferido pela Resolução CFN 600/2018. Dados fictícios.",
      },
      { type: "heading", level: 3, text: "Saúde pública, gestão e IA" },
      {
        type: "list",
        items: [
          "**Saúde pública:** triagens NRS-2002, MUST e ASG, grupos educativos e exportação dos marcadores de consumo alimentar para o e-SUS APS, no formato binário que o sistema do SUS importa.",
          "**Gestão do consultório:** financeiro, recibos, pacotes, CRM, avaliação privada depois da consulta e uma página pública com agendamento on-line.",
          "**Assistente de IA:** ideias de receitas, resumo da anamnese e sugestão de cardápio, sempre revisados pelo profissional.",
        ],
      },
      { type: "heading", level: 2, text: "3. Como foi construída" },
      {
        type: "paragraph",
        text:
          "O front é um app Next.js 16 com React 19, TypeScript estrito, Tailwind CSS 4 e shadcn/ui. O back é o Directus 12 sobre Postgres 16: ele entrega login, permissões, API e arquivos prontos, e as regras de negócio ficam em extensões próprias. Escolher o Directus foi o que permitiu entregar tanta coisa em pouco tempo, sem escrever a parte repetitiva de um back-end do zero.",
      },
      {
        type: "code",
        language: "text",
        code: " Nutricionista ─▶ Web (Next.js) ─┐                       ┌─▶ Telegram (bot) / e-mail\n                                 ├─▶ Directus + extensão ┤\n Paciente ──────▶ Web /p ────────┘    (Postgres 16)      └─▶ OpenRouter (IA)",
      },
      {
        type: "paragraph",
        text:
          "Três decisões foram as mais importantes:",
      },
      {
        type: "list",
        items: [
          "**Isolamento entre consultórios em três camadas.** Toda tabela de negócio tem o consultório dono do registro. As permissões do Directus filtram por ele, ganchos conferem a gravação e gatilhos no banco garantem as regras que não podem ser quebradas. Um teste automático tenta ler e gravar dados de outro consultório pela API e fez 99 verificações na última rodada em produção.",
          "**A IA nunca calcula nutriente.** Os cálculos ficam num pacote separado (`nutrition-core`), com funções puras testadas contra a literatura. A IA só ajuda com texto, e o que vai para ela não leva dado que identifique o paciente nem fica gravado.",
          "**Avisos sem serviço extra.** A fila de avisos roda dentro da própria extensão do Directus, a cada minuto, e manda pelo Telegram (tudo) e por e-mail (só o importante).",
        ],
      },
      { type: "heading", level: 2, text: "4. Qualidade" },
      {
        type: "paragraph",
        text:
          "Com muita coisa sendo entregue rápido, os testes foram o que segurou a plataforma de pé. Na contagem de 29/11/2026:",
      },
      {
        type: "list",
        items: [
          "514 testes do app web (Vitest e Testing Library) e 94 do pacote de cálculos nutricionais;",
          "149 testes das regras da extensão do Directus e 80 arquivos de testes em SQL puro sobre as 91 migrações;",
          "24 specs de ponta a ponta no Playwright, no computador e no celular, incluindo uma consulta completa: paciente, agenda, anamnese pelo link, avaliação, plano, PDF e evolução assinada;",
          "Lighthouse no celular: acessibilidade 100 e desempenho 84 nas páginas de módulo.",
        ],
      },
      { type: "heading", level: 2, text: "5. Infraestrutura" },
      {
        type: "paragraph",
        text:
          "Tudo roda na mesma VPS ARM64 da Oracle Cloud que hospeda os meus outros projetos, com o Coolify e o Traefik na frente. O banco tem backup diário na própria máquina (14 dias) e uma cópia no Google Drive (30 dias). A plataforma aparece no meu [painel de status](https://status.brunokobi.tech), então eu sei quando ela cai antes de alguém reclamar.",
      },
      { type: "heading", level: 2, text: "6. Limites e próximos passos" },
      {
        type: "paragraph",
        text:
          "A Rafanutri é um MVP no ar, e tem coisas que ainda não estão como deveriam:",
      },
      {
        type: "list",
        items: [
          "A adequação completa à LGPD ficou para depois do MVP. Já valem o isolamento por consultório, a auditoria de quem abre e altera dados clínicos e o aceite registrado dos termos, mas faltam a revisão jurídica dos textos e os dados hospedados no Brasil.",
          "Não existe ambiente de testes separado: o deploy vai direto para produção, sempre depois do CI passar.",
          "O teste periódico de restauração do backup ainda não está automatizado.",
          "Alguns critérios e textos-base estão marcados como \"a validar\" e esperam a revisão de uma responsável técnica, e a triagem MNA depende de licença.",
        ],
      },
      { type: "heading", level: 2, text: "Conclusão" },
      {
        type: "paragraph",
        text:
          "O que mais aprendi nesse projeto foi a diferença que faz construir junto com quem conhece o trabalho por dentro. As regras da CFN, do PNAE e da RDC 216 não sairiam de uma pesquisa rápida; vieram da experiência da Rafaela na nutrição. Se você é nutricionista ou trabalha numa cozinha, as demonstrações do [consultório](https://rafanutri.brunokobi.tech/demo/clinico) e da [UAN](https://rafanutri.brunokobi.tech/demo/uan) não pedem cadastro.",
      },
    ],
  },
  {
    slug: "seo-react-spa-sem-ssr",
    title: "SEO num portfólio em React sem servidor: HTML por rota no build, sitemap automático e IndexNow",
    date: "2026-12-04",
    tags: ["SEO", "React", "Vite", "Netlify", "Search Console", "Front-end"],
    excerpt:
      "Meu portfólio é uma SPA em React: para o Google, todas as páginas eram a mesma div vazia, com o mesmo título, num endereço duplicado e às vezes em inglês. Como resolvi sem migrar para Next.js nem ligar um servidor: HTML de cada rota gerado no build, prévias de link, um endereço oficial, sitemap e IndexNow automáticos.",
    blocks: [
      {
        type: "paragraph",
        text:
          "Este portfólio é uma SPA em React com Vite, hospedada na Netlify. Para quem visita, ele tem várias páginas: sobre, projetos, currículo, blog, o JARVIS. Para um robô de busca, até a metade de novembro, ele tinha uma só: um HTML quase vazio, com o mesmo título em todas as rotas e uma `div` esperando o JavaScript montar a tela. Este post conta como mudei isso sem trocar de framework e sem colocar um servidor no caminho.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "Um plugin do Vite roda **depois do bundle** e gera um HTML por rota e por post, com título, descrição, endereço canônico, Open Graph, JSON-LD e **o texto da página** dentro do `#root`.",
          "O `_redirects` da Netlify serve esse HTML em cada rota com status 200; quando o React carrega, ele assume a página normalmente.",
          "**Um endereço só**: o `brunokobi.netlify.app` responde com 301 para `brunokobi.tech`, e toda página declara o seu canônico.",
          "Robôs de busca não passam pela troca automática de idioma por IP, que fazia o Google indexar o site em inglês.",
          "Sitemap gerado no build e **IndexNow** avisado a cada deploy de produção.",
          "Páginas que só agregam conteúdo de terceiros ficam fora do índice com `noindex`.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. O que o robô via" },
      {
        type: "paragraph",
        text:
          "Uma SPA entrega o mesmo `index.html` para qualquer endereço. O conteúdo de verdade só aparece depois que o JavaScript baixa, roda e monta a tela. O Google até executa JavaScript, mas em uma segunda fila, com atraso, e nem todo robô faz isso: as prévias de link do WhatsApp, do LinkedIn e do Telegram não executam nada. Era isto que chegava a eles em qualquer rota:",
      },
      {
        type: "code",
        language: "html",
        code:
          "<meta name=\"description\" content=\"Personal website of Bruno Kobi Valadares de Amorim\" />\n<title>Bruno Kobi Valadares de Amorim</title>\n...\n<div id=\"root\"></div>",
      },
      {
        type: "paragraph",
        text:
          "Somavam-se a isso três problemas menores. O site respondia em dois endereços (o `.netlify.app` e o domínio próprio), o que divide a relevância entre duas cópias. O título e a descrição eram iguais em todas as páginas, e a descrição ainda estava em inglês. E o site escolhia o idioma pelo país de quem acessa: como o robô do Google acessa de servidores nos Estados Unidos, o que ele indexava era a versão em inglês.",
      },
      { type: "heading", level: 2, text: "2. HTML de cada rota, gerado no build" },
      {
        type: "paragraph",
        text:
          "A solução clássica seria SSR (Next.js, Remix) ou pré-renderizar com um navegador headless. As duas me pareceram pesadas demais para o problema: a primeira obriga a reescrever o app, e a segunda depende de um Chromium no build, que neste projeto nem consegue desenhar o globo 3D do ArcGIS. Optei por algo mais simples: um plugin do Vite que roda no fim do build e escreve, para cada rota, uma cópia do `index.html` com o cabeçalho e o conteúdo daquela página.",
      },
      {
        type: "list",
        items: [
          "O cabeçalho ganha `<title>`, `description`, `canonical`, as tags de Open Graph e Twitter Card e um bloco de JSON-LD (`Person` na página inicial, `BlogPosting` nos posts).",
          "O `<div id=\"root\">` deixa de estar vazio: recebe o texto real da página, gerado das **mesmas fontes** que o React usa. Os textos vêm dos arquivos de idioma, o currículo vem do mesmo módulo de dados e os posts do mesmo array que o blog renderiza. Não existe uma segunda versão do conteúdo para manter.",
          "A página inicial fica no próprio `dist/index.html`; as outras vão para `dist/seo/<rota>.html`.",
        ],
      },
      {
        type: "paragraph",
        text:
          "O `index.html` de origem tem dois marcadores, `<!--seo:start-->` e `<!--seo:end-->`, e é o trecho entre eles que o build substitui. Se alguém apagar os marcadores, o build falha em vez de publicar páginas sem SEO.",
      },
      {
        type: "code",
        language: "typescript",
        code:
          "export function applySeo(html: string, p: SeoPage): string {\n  if (!SEO_BLOCK.test(html) || !ROOT_DIV.test(html)) throw new Error(\"index.html sem os marcadores de SEO\");\n  return html\n    .replace(SEO_BLOCK, () => `<!--seo:start-->\\n    ${headTags(p)}\\n    <!--seo:end-->`)\n    .replace(ROOT_DIV, () => `<div id=\"root\">${p.body}</div>`);\n}",
      },
      {
        type: "paragraph",
        text:
          "Para servir cada arquivo no endereço certo, o mesmo build escreve o `_redirects` da Netlify. A regra com status 200 é uma reescrita: a pessoa continua vendo `/about` na barra de endereço, mas recebe o HTML de `/seo/about.html`. Quando o JavaScript carrega, o React monta o app por cima do conteúdo e tudo funciona como antes, inclusive a navegação sem recarregar.",
      },
      {
        type: "code",
        language: "text",
        code:
          "# Endereço oficial: brunokobi.tech\nhttps://brunokobi.netlify.app/* https://brunokobi.tech/:splat 301!\n\n# Páginas com o HTML de SEO gerado no build\n/about /seo/about.html 200\n/projects /seo/projects.html 200\n/blog/seo-react-spa-sem-ssr /seo/blog/seo-react-spa-sem-ssr.html 200",
      },
      {
        type: "paragraph",
        text:
          "Dentro do app, ao trocar de rota, uma função pequena (`applyRouteMeta`) atualiza título, descrição e canônico no navegador, a partir da mesma tabela de metadados que o build usa. Assim a aba do navegador e o histórico mostram o nome certo de cada página.",
      },
      { type: "heading", level: 2, text: "3. Prévias de link" },
      {
        type: "paragraph",
        text:
          "Com o Open Graph no HTML, um link do portfólio colado no WhatsApp ou no LinkedIn passou a mostrar título, resumo e imagem da página certa. Cada post pode ter uma imagem própria de 1200×630 em `public/og/<slug>.jpg`; se ela não existe, o build usa uma imagem padrão. Post novo não precisa de nenhuma configuração extra: ele entra no array de posts e ganha HTML, prévia e lugar no sitemap no próximo deploy.",
      },
      { type: "heading", level: 2, text: "4. Um endereço oficial" },
      {
        type: "paragraph",
        text:
          "Toda página declara `https://brunokobi.tech/...` como canônico, e o domínio antigo da Netlify devolve 301 para o mesmo caminho no domínio novo. A exclamação no fim da regra (`301!`) força o redirecionamento mesmo quando existe um arquivo naquele caminho. Com isso, links antigos continuam funcionando e o Google consolida tudo num só endereço.",
      },
      { type: "heading", level: 2, text: "5. O Google estava lendo em inglês" },
      {
        type: "paragraph",
        text:
          "O site detecta o país de quem visita pelo IP e, na primeira visita, troca o idioma da interface. É ótimo para um recrutador em Portugal ou na Alemanha, e péssimo para SEO: o robô do Google acessa dos Estados Unidos, recebia a interface em inglês e indexava essa versão. A correção foi não aplicar a troca quando quem acessa é um robô de busca ou de prévia de link:",
      },
      {
        type: "code",
        language: "typescript",
        code:
          "const CRAWLER_UA =\n  /bot|crawl|spider|slurp|bingpreview|mediapartners|facebookexternalhit|linkedinapp|whatsapp|telegram|discord|embedly|lighthouse|headlesschrome/i;\n\nexport function isCrawler(userAgent = navigator.userAgent): boolean {\n  return CRAWLER_UA.test(userAgent);\n}",
      },
      {
        type: "paragraph",
        text:
          "Como o HTML gerado no build já vem em português, o robô que não executa JavaScript também lê o idioma certo. A mesma função depois serviu para outra coisa: o portfólio me avisa no Telegram a cada visita, e os robôs de busca estavam gerando boa parte dessas mensagens.",
      },
      { type: "heading", level: 2, text: "6. Sitemap e IndexNow automáticos" },
      {
        type: "list",
        items: [
          "O `sitemap.xml` sai do mesmo build, com a data do post mais recente no blog e a de cada post na página dele. O `robots.txt` aponta para ele e bloqueia a pasta `/seo/`, para o robô não indexar os arquivos pelo caminho interno.",
          "A cada deploy de produção, uma função da Netlify (`deploy-succeeded`) lê o sitemap publicado e envia as URLs ao **IndexNow**, o protocolo que Bing, Yandex, Seznam e Naver usam para descobrir páginas novas na hora. A chave do IndexNow é pública por definição e fica num `.txt` na raiz do site.",
          "O Google não usa IndexNow. Para ele, o caminho continua sendo o sitemap no Search Console.",
        ],
      },
      { type: "heading", level: 2, text: "7. O que o Search Console apontou depois" },
      {
        type: "paragraph",
        text:
          "Com as páginas indexadas, o Search Console passou a reclamar de coisas que antes nem apareciam. Dois exemplos:",
      },
      {
        type: "list",
        items: [
          "**\"Nenhum URL de miniatura enviado\"** nos vídeos: o fundo animado e a tela de carregamento são vídeos decorativos, sem imagem de capa. Bastou um `poster` com um quadro do próprio vídeo, em WebP, que ainda melhora a primeira pintura da tela.",
          "**Página que só agrega conteúdo de terceiros**: a página de notícias reúne 54 feeds RSS. Ela é útil para quem visita, mas o conteúdo não é meu. Ela ganhou `noindex` (na meta do HTML, no cabeçalho `X-Robots-Tag` e na navegação dentro do app) e saiu do sitemap.",
        ],
      },
      { type: "heading", level: 2, text: "8. Resultado" },
      {
        type: "paragraph",
        text:
          "A propriedade do Search Console é o domínio inteiro, então os números abaixo incluem os subdomínios, principalmente o painel de empresas da Grande Vitória, que tem de longe a maior quantidade de páginas. Não dá para atribuir tudo ao portfólio, mas a curva mostra a mudança de comportamento do Google com o domínio:",
      },
      {
        type: "list",
        items: [
          "Páginas indexadas: de **907** para **10.158** na atualização de 23/11.",
          "Impressões na busca: de 0 a 5 por dia até 22/11 para **587 a 1.885 por dia** entre 24 e 26/11.",
          "O sitemap do portfólio é lido e processado sem erros, com 14 páginas indexáveis.",
        ],
      },
      { type: "heading", level: 2, text: "9. Limites desta abordagem" },
      {
        type: "list",
        items: [
          "**Não é SSR.** O HTML é gerado no build, então ele só tem o que existe no build. Conteúdo que muda a cada minuto (as notícias, o clima, o globo) continua sendo montado no navegador.",
          "**Dados externos entram no deploy.** Os números do dataset que aparecem nos textos são lidos da API no build; se a API falhar, o build usa os últimos valores guardados no código em vez de quebrar.",
          "**SEO técnico não substitui conteúdo.** Ele faz o Google ler o que existe. Se o site tem pouco texto próprio, o Google vai indexar pouco texto próprio.",
        ],
      },
      { type: "heading", level: 2, text: "Conclusão" },
      {
        type: "paragraph",
        text:
          "Foram umas 500 linhas de TypeScript num módulo próprio (`src/seo/`), com testes, e nenhuma mudança na forma como o app funciona para quem visita. Para um site que é quase todo estático e escrito pela mesma pessoa que faz o deploy, gerar o HTML de cada rota no build resolveu o essencial do SEO sem trazer a complexidade de um servidor. Se um dia o site precisar de conteúdo que muda a cada pedido, aí sim vale pensar em SSR.",
      },
    ],
  },
  {
    slug: "status-uptime-kuma",
    title: "status.brunokobi.tech: o painel do meu ambiente de desenvolvimento, com 2 VPS e 33 monitores",
    date: "2026-11-29",
    tags: ["DevOps", "Monitoramento", "Uptime Kuma", "Docker", "Traefik", "Infra"],
    excerpt:
      "Coloquei no ar um painel público das minhas duas VPS na Oracle Cloud: status de sites, APIs, containers e rotinas, recursos da máquina com 7 dias de histórico, alertas no Telegram e por e-mail e quanto tudo custaria sem o Always Free. Por baixo, o Uptime Kuma, um coletor em Python e uma página estática.",
    blocks: [
      {
        type: "paragraph",
        text:
          "A minha VPS na Oracle Cloud já roda bastante coisa: o painel de empresas da Grande Vitória, o n8n do JARVIS, o Whisper e o Piper, o BPMN Assistant, a Rafanutri, o Arkon, o Copa Aspirador e mais alguns. Até hoje eu só descobria que algo tinha caído quando ia usar. Agora existe [status.brunokobi.tech](https://status.brunokobi.tech), um painel público que mostra o que está de pé, como a máquina está aguentando e o que aconteceu nos últimos dias.",
      },
      {
        type: "image",
        src: "/blog/status/painel-vpsrafa.webp",
        alt: "Painel Ambiente de desenvolvimento com a vpsrafa: configuração da máquina, contadores de serviços online e barras de CPU, RAM, disco e swap",
        caption: "A aba da vpsrafa: configuração da máquina, serviços online e recursos agora.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "**Uptime Kuma 2** num container faz as checagens: **33 monitores** entre 9 sites, 6 APIs, 12 containers, 4 rotinas agendadas e 2 alertas de infraestrutura.",
          "Na frente, uma **página estática própria** (nginx de 32 MB) com o visual do portfólio, que lê a API pública do Kuma e um JSON gerado a cada 5 minutos por um **coletor em Python**.",
          "O coletor junta o histórico de **CPU, RAM, swap, load e rede** dos últimos 7 dias (sysstat), o uptime diário e a latência de cada serviço e as tentativas de religar a minha outra VPS.",
          "**Alertas no Telegram e por e-mail** quando um serviço cai ou volta, quando disco, RAM ou swap passam do limite e quando um backup não avisa no prazo.",
          "Uma aba de **custo simulado** mostra quanto as duas máquinas custariam sem o Always Free: cerca de R$ 218 por mês.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. Por que o Uptime Kuma" },
      {
        type: "paragraph",
        text:
          "Eu queria algo self-hosted, leve o bastante para dividir a VPS gratuita (2 OCPU e 12 GB) com tudo o que já roda nela. O Uptime Kuma é um container só, guarda tudo num SQLite e já sabe checar HTTP, containers Docker e rotinas por push. O portfólio já tinha um card de status na página de projetos, mas ele testa só dois serviços e roda no navegador de quem visita. O Kuma checa do servidor, o tempo todo, e guarda o histórico.",
      },
      { type: "heading", level: 2, text: "2. Dois containers atrás do Traefik" },
      {
        type: "code",
        language: "yaml",
        code:
          "services:\n  uptime-kuma:\n    image: louislam/uptime-kuma:2\n    volumes:\n      - uptime-kuma-data:/app/data\n      - /var/run/docker.sock:/var/run/docker.sock:ro\n    mem_limit: 512m\n    cpus: 0.5\n    labels:\n      - traefik.http.routers.uptime-kuma.rule=Host(`status.brunokobi.tech`)\n\n  status-pagina:\n    image: nginx:1.27-alpine\n    volumes:\n      - ./pagina:/usr/share/nginx/html:ro\n    mem_limit: 32m\n    cpus: 0.1\n    labels:\n      - traefik.http.routers.status-pagina.rule=Host(`status.brunokobi.tech`) && (Path(`/`) || PathPrefix(`/dados/`))",
      },
      {
        type: "list",
        items: [
          "Os dois respondem no mesmo domínio. O nginx fica com `/` e `/dados/`; todo o resto (a API pública e o painel de administração) segue para o Kuma. Não fixei prioridade: o Traefik dá preferência à regra mais longa sozinho. Já perdi uma tarde com duas rotas usando a mesma prioridade fixa, que deixa a requisição pendurada sem nenhum erro no log.",
          "O **socket do Docker** entra só como leitura (`:ro`): o Kuma precisa saber se um container está rodando, não mandar nada para o Docker.",
          "Os limites de memória e CPU garantem que o monitoramento nunca dispute recurso com o que ele está monitorando.",
        ],
      },
      { type: "heading", level: 2, text: "3. 33 monitores sem clicar 33 vezes" },
      {
        type: "paragraph",
        text:
          "Cadastrar tudo pelo painel seria lento e impossível de repetir se eu precisasse recriar a VPS. Então escrevi scripts em Python que, com o container parado, abrem o `kuma.db` e inserem monitores, grupos e notificações. Eles são **idempotentes**: o que já existe com o mesmo nome não é criado de novo.",
      },
      {
        type: "code",
        language: "bash",
        code:
          "docker stop uptime-kuma\nsudo python3 -I seed_monitores.py <volume>/kuma.db status-page-gv.css\ndocker start uptime-kuma",
      },
      {
        type: "list",
        items: [
          "**Sites (9)** e **APIs (6)**: checados por HTTP a cada 60 segundos, com 2 novas tentativas antes de marcar queda. Sempre que o serviço tem uma rota de saúde (`/healthz`, `/server/ping`, `/health`), é ela que o monitor chama, e o painel mostra quantos dias faltam para o certificado vencer.",
          "**Containers (12)**: os bancos Postgres, o Neo4j, as APIs internas, o container de geocodificação do dataset e o proxy e o banco do Coolify.",
          "**Rotinas (4)**: backup diário da VPS no Google Drive, backup diário da Rafanutri, publicação do dataset a cada 2 horas e a tentativa automática de religar a minha outra VPS.",
          "**Infraestrutura (2)**: recursos da vpsrafa acima do limite e a vpsbruno de volta ao ar, alimentados pelo coletor.",
        ],
      },
      { type: "heading", level: 2, text: "4. Monitorar o que não tem URL: os crons" },
      {
        type: "paragraph",
        text:
          "Um backup que parou de rodar não derruba nenhum site, e é justamente o tipo de falha que só se descobre no dia em que precisa dele. Para isso o Kuma tem o monitor do tipo **push**: em vez de ele perguntar, é o cron que avisa. No fim de cada rotina, se tudo deu certo, o script chama uma URL com um token próprio.",
      },
      {
        type: "code",
        language: "bash",
        code:
          "# no fim do script de backup, só se o log confirmar o envio ao Drive\ngrep -q \"ok .* drive ok\" \"$LOG\" && curl -fsS \"https://status.brunokobi.tech/api/push/<token>\" > /dev/null",
      },
      {
        type: "paragraph",
        text:
          "Cada monitor tem um prazo: 26 horas para os backups diários (um dia mais uma folga), 3 horas para a publicação de 2 em 2 horas e 20 minutos para a rotina que roda a cada 5. Se o aviso não chega dentro do prazo, o monitor fica vermelho. O detalhe importante é avisar **só no sucesso**: um backup que roda mas falha no upload não pode contar como feito.",
      },
      { type: "heading", level: 2, text: "5. O coletor e o histórico da máquina" },
      {
        type: "paragraph",
        text:
          "O Kuma diz se um serviço responde, mas não quanto a máquina está sofrendo. Para isso um script em Python roda a cada 5 minutos no cron e grava um `painel.json` que a página lê. Ele junta o histórico do **sysstat** (média por hora de CPU, RAM, swap, load e rede nos últimos 7 dias), o retrato atual (disco, uptime, containers rodando), o uptime diário e a latência por hora de cada serviço direto das tabelas de estatística do Kuma e os últimos eventos de queda e volta.",
      },
      {
        type: "image",
        src: "/blog/status/painel-historico.webp",
        alt: "Gráficos de CPU, RAM e swap, load e rede dos últimos 7 dias, seguidos da lista de sites com latência e 100% de disponibilidade",
        caption: "Sete dias de CPU, memória, load e rede, e embaixo cada site com latência e uptime.",
      },
      { type: "heading", level: 2, text: "6. A outra VPS, que a Oracle recolheu" },
      {
        type: "paragraph",
        text:
          "Eu tinha uma segunda máquina, em Ashburn, que a Oracle recolheu por ociosidade em setembro. O disco de 200 GB ficou preservado, mas relançar esbarra em \"sem capacidade\": não há máquina ARM livre na região. Um robô na vpsrafa tenta de 5 em 5 minutos, e a aba da vpsbruno mostra quantas tentativas já foram, a resposta da Oracle em cada uma e quando será a próxima.",
      },
      {
        type: "image",
        src: "/blog/status/painel-vpsbruno.webp",
        alt: "Aba da vpsbruno fora do ar, com radar animado, 348 tentativas de relançar a máquina e 70 dias fora do ar",
        caption: "A vpsbruno fora do ar, e o robô tentando religar.",
      },
      { type: "heading", level: 2, text: "7. Alertas sem virar spam" },
      {
        type: "paragraph",
        text:
          "Os avisos vão pelo Telegram e por e-mail, pelas notificações do próprio Kuma: um serviço que cai ou volta, disco acima de 85%, RAM acima de 90%, load alto, um backup sem aviso no prazo e o certificado perto de vencer. Duas escolhas evitam o excesso: só a mudança de estado gera aviso, sem repetição enquanto o problema continua, e a vpsbruno avisa **só quando voltar**, já que avisar a cada tentativa frustrada seria uma mensagem a cada 5 minutos.",
      },
      {
        type: "paragraph",
        text:
          "Uma pegadinha: os avisos do coletor não chegavam ao Kuma, sem erro nenhum. O Cloudflare, que fica na frente do domínio, recusa o user-agent padrão do `urllib` do Python com o erro 1010, enquanto o `curl` dos crons passava. O script engolia a exceção. Bastou mandar um user-agent próprio.",
      },
      { type: "heading", level: 2, text: "8. Quanto isso custaria" },
      {
        type: "paragraph",
        text:
          "A última aba responde uma curiosidade: quanto as duas máquinas custariam sem o Always Free, com os preços de lista da Oracle (OCPU-hora, GB de RAM-hora e GB de disco por mês) e a cotação do dólar ajustável. Dá cerca de **R$ 218 por mês**, ou R$ 2.600 por ano, e o que eu pago hoje é zero. Os controles deslizantes deixam simular outra configuração.",
      },
      {
        type: "image",
        src: "/blog/status/painel-custo.webp",
        alt: "Aba de custo simulado: R$ 218,65 por mês para as duas VPS, R$ 2.623,75 de economia por ano e R$ 0,00 pagos hoje",
        caption: "O custo simulado das duas máquinas sem o Always Free.",
      },
      { type: "heading", level: 2, text: "9. O que ele não cobre" },
      {
        type: "list",
        items: [
          "**A própria VPS caindo**: se a máquina inteira sair do ar, o painel cai junto. Para isso continua o UptimeRobot, de fora, chamando o painel de empresas a cada 5 minutos (o que de quebra gera uso real e ajuda a Oracle a não considerar a máquina ociosa).",
          "**Recursos por container**: o histórico é da máquina toda. Para saber qual serviço está consumindo, continua o `docker stats`.",
        ],
      },
      { type: "heading", level: 2, text: "Conclusão" },
      {
        type: "paragraph",
        text:
          "Começou como uma página de status e virou o painel do meu ambiente de desenvolvimento: um container de monitoramento, um coletor em Python e uma página estática. Agora, quando alguém me pergunta se o painel de empresas ou o JARVIS estão funcionando, a resposta é um link: [status.brunokobi.tech](https://status.brunokobi.tech). E as rotinas que antes falhavam em silêncio mandam mensagem no meu celular.",
      },
    ],
  },
  {
    slug: "jarvis-whisper-piper",
    title: "Dando voz ao JARVIS: Whisper e Piper rodando na minha VPS",
    date: "2026-11-14",
    tags: ["IA", "Voz", "Whisper", "Piper", "n8n", "React"],
    excerpt:
      "O assistente do portfólio agora ouve e fala com modelos de voz self-hosted: Whisper transcreve o microfone, Piper gera a fala e o n8n responde. Como montei, o que deu errado e os ajustes de pronúncia, cache e CORS.",
    blocks: [
      {
        type: "paragraph",
        text:
          "O JARVIS é o assistente do meu portfólio: você pergunta sobre a minha carreira, projetos ou como falar comigo, e ele responde. Até pouco tempo ele usava a voz e o reconhecimento de fala do navegador, que mudam muito de um aparelho para outro (no Firefox o microfone nem existia). Decidi trazer as duas pontas para a minha VPS: o **Whisper** para transformar fala em texto e o **Piper** para transformar texto em fala. Este post conta como ficou e o que aprendi no caminho.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "Microfone → **Whisper** (whisper.cpp, modelo base) → texto → agente no **n8n** → resposta → **Piper** (voz `pt_BR-faber-medium`) → áudio.",
          "Tudo roda numa VPS ARM gratuita da Oracle, atrás da Cloudflare e do Traefik, cada serviço num container.",
          "Um **prompt de vocabulário** no Whisper fez \"Bruno Cove trabalha na Vênix\" virar \"Bruno Kobi trabalha na Vennx\".",
          "Um **dicionário de pronúncia** no front faz o Piper falar \"Cóbi\" e \"Vénix\" do jeito certo.",
          "O áudio do Piper fica em **cache na Cloudflare por 30 dias**, então uma frase já falada antes sai na hora.",
          "Se algo falhar, o site volta para a voz e o reconhecimento do navegador sem o visitante perceber.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. A arquitetura" },
      {
        type: "code",
        language: "text",
        code:
          "Microfone (MediaRecorder)\n   → POST whisper.brunokobi.tech/inference   (whisper.cpp + gateway FastAPI)\n   ← { text }\n   → n8n (agente JARVIS, memória por sessão)\n   ← resposta em texto\n   → GET tts.brunokobi.tech/tts.mp3?text=...&lang=pt   (Piper + FastAPI)\n   ← MP3 (cacheado na Cloudflare)\n   → <audio> + AnalyserNode (animação do núcleo do JARVIS)",
      },
      {
        type: "paragraph",
        text:
          "O front é React com TypeScript, hospedado na Netlify. A Netlify não faz proxy de áudio: o navegador fala direto com os dois serviços da VPS, cada um num subdomínio próprio, com HTTPS na Cloudflare e roteamento pelo Traefik.",
      },
      { type: "heading", level: 2, text: "2. Ouvindo: Whisper self-hosted" },
      {
        type: "paragraph",
        text:
          "Usei o **whisper.cpp**, que roda bem em CPU ARM sem GPU. Com o modelo base, uma pergunta curta leva de 2 a 5 segundos para ser transcrita. Na frente dele coloquei um gateway pequeno em FastAPI, que libera CORS só para o meu site e repassa os campos para o servidor do whisper.cpp.",
      },
      { type: "heading", level: 3, text: "Gravar e saber quando parar" },
      {
        type: "paragraph",
        text:
          "No navegador, o hook `useWhisperRecorder` grava com `MediaRecorder` e mede o volume com um `AnalyserNode` da Web Audio API. Assim ele sabe quando a pessoa parou de falar, sem precisar de botão de parar:",
      },
      {
        type: "list",
        items: [
          "Para depois de **1,5s de silêncio** quando já houve fala.",
          "Desiste depois de **8s sem fala nenhuma**.",
          "Corta em **30s** no máximo.",
        ],
      },
      {
        type: "paragraph",
        text:
          "O áudio vai como `multipart/form-data` com `language=pt`. Na volta, removo marcas que o Whisper inventa em trechos sem fala, como `[BLANK_AUDIO]` e `(música)`.",
      },
      { type: "heading", level: 3, text: "O truque do prompt de vocabulário" },
      {
        type: "paragraph",
        text:
          "O primeiro teste foi engraçado: eu dizia \"Bruno Kobi trabalha na Vennx\" e o Whisper escrevia \"Bruno Cove trabalha na Vênix\". Nomes próprios e marcas não estão no vocabulário comum do modelo. O whisper.cpp aceita um campo `prompt`, que funciona como um texto anterior à fala e puxa o modelo para essas palavras:",
      },
      {
        type: "code",
        language: "ts",
        code:
          "export const WHISPER_PROMPT =\n  'Conversa com o JARVIS sobre Bruno Kobi, da Vennx: React, TypeScript, Node.js, n8n, Supabase, LangChain, GitHub, LinkedIn.';\n\nform.append('language', 'pt');\nform.append('prompt', WHISPER_PROMPT);",
      },
      {
        type: "paragraph",
        text:
          "Com isso, a mesma frase passou a sair certa. Foi a melhoria com melhor custo-benefício do projeto inteiro: uma linha de código.",
      },
      { type: "heading", level: 2, text: "3. Falando: Piper TTS" },
      {
        type: "paragraph",
        text:
          "O **Piper** é um sintetizador de voz neural leve, feito para rodar em CPU. Em português uso a voz `pt_BR-faber-medium`, e há vozes para inglês, espanhol, francês, alemão, russo e árabe, acompanhando os idiomas do site.",
      },
      {
        type: "paragraph",
        text:
          "Embrulhei o Piper numa API FastAPI com um único endpoint, `GET /tts.mp3?text=...&lang=...&speed=...`, que devolve MP3. Ser **GET** foi uma escolha de propósito: a mesma frase gera sempre a mesma URL, e a Cloudflare guarda a resposta por 30 dias. O serviço também limita 1.200 caracteres por pedido e 30 sínteses por minuto por IP.",
      },
      { type: "heading", level: 3, text: "Começar a falar rápido" },
      {
        type: "paragraph",
        text:
          "Respostas longas demoram para sintetizar inteiras. Por isso o front tira o markdown, quebra o texto em trechos (o primeiro com até 120 caracteres, os outros com até 400) e toca um `<audio>` por trecho. Enquanto um trecho toca, o próximo já está sendo baixado. Assim o JARVIS começa a falar logo depois do primeiro trecho, sem esperar a resposta inteira.",
      },
      { type: "heading", level: 3, text: "Ensinando a pronunciar" },
      {
        type: "paragraph",
        text:
          "O Piper lê o que recebe ao pé da letra. \"Kobi\" saía errado, \"JARVIS\" virava sigla, e um link como `github.com/brunokobi` era soletrado inteiro. A solução foi um dicionário de pronúncia aplicado só no texto que vai para a voz (o texto na tela continua igual):",
      },
      {
        type: "code",
        language: "ts",
        code:
          "const PRONUNCIATION = {\n  pt: [\n    [/\\bJARVIS\\b/gi, 'Járvis'],\n    [/\\bGithub\\b/gi, 'Git Hub'],\n    [/\\bKobi\\b/gi, 'Cóbi'],\n    [/\\bVennx\\b/gi, 'Vénix'],\n  ],\n};",
      },
      {
        type: "paragraph",
        text:
          "Links com caminho são lidos só pelo último pedaço (\"bruno cóbi\"), e-mails viram \"usuário arroba domínio ponto com\". Além disso, ajustei o prompt do agente no n8n para, ao falar de contato, indicar os caminhos (LinkedIn, formulário do site, GitHub) em vez de ditar endereços.",
      },
      {
        type: "paragraph",
        text:
          "Para conferir a pronúncia sem ficar ouvindo dezenas de áudios, usei os dois serviços juntos: gerava o áudio no Piper e mandava para o Whisper transcrever. Se o Whisper entendia a palavra certa, uma pessoa também entenderia.",
      },
      { type: "heading", level: 2, text: "4. O núcleo que pulsa com a voz" },
      {
        type: "paragraph",
        text:
          "O JARVIS tem um núcleo animado com barras. Antes elas se mexiam de forma aleatória; agora mostram o espectro real da voz. O `<audio>` do Piper é ligado a um `AnalyserNode` com `createMediaElementSource`, e a cada quadro o componente lê `getByteFrequencyData` e espelha as frequências nas barras.",
      },
      {
        type: "paragraph",
        text:
          "Aqui apareceram duas pegadinhas. A primeira: para ler o espectro de um áudio de outro domínio, o `<audio>` precisa de `crossOrigin=\"anonymous\"` e o servidor precisa mandar o cabeçalho de CORS. A segunda é de cache: se o servidor devolve CORS só para a origem que pediu, com `Vary: Origin`, a Cloudflare pode servir para o navegador uma cópia guardada sem o cabeçalho, e o áudio toca **mudo**. Como o áudio é público, a solução foi o Piper responder sempre `Access-Control-Allow-Origin: *`, sem `Vary`, e acrescentar um parâmetro de versão na URL (`v=2`) para descartar as cópias antigas do cache.",
      },
      {
        type: "paragraph",
        text:
          "Também só ligo o analisador quando o `AudioContext` está em estado `running`. Se o navegador ainda não liberou áudio (antes de o visitante clicar em algo), o elemento ligado ao contexto suspenso também ficaria mudo.",
      },
      { type: "heading", level: 2, text: "5. Conversa por voz" },
      {
        type: "paragraph",
        text:
          "Com as duas pontas funcionando, ficou natural fechar o ciclo: quando a pergunta veio pelo microfone, o JARVIS volta a ouvir sozinho assim que termina de responder. Se ninguém falar em 6 segundos, o microfone fecha em silêncio. Digitar uma pergunta, clicar numa sugestão ou parar a fala encerra o modo de conversa.",
      },
      { type: "heading", level: 2, text: "6. Plano B sempre ligado" },
      {
        type: "paragraph",
        text:
          "Serviço self-hosted numa VPS gratuita pode cair, então nada depende só dele. Se o Piper falhar antes de tocar (erro, limite por IP, rede), o texto é lido pela voz do navegador (Web Speech API). Se o navegador não grava áudio, o microfone usa o reconhecimento de fala do próprio navegador. O visitante continua conversando, só com outra voz.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "Principais lições" },
      {
        type: "list",
        ordered: true,
        items: [
          "**Modelos pequenos dão conta**: whisper.cpp no modelo base e Piper em CPU ARM respondem rápido o bastante para uma conversa.",
          "**O prompt do Whisper resolve nomes próprios** com uma linha, sem treinar nada.",
          "**TTS por GET + CDN** transforma frases repetidas em arquivos estáticos.",
          "**CORS e cache precisam combinar**: cabeçalho que varia por origem, atrás de CDN, pode deixar o áudio mudo.",
          "**Teste a voz com o próprio Whisper**: Piper → Whisper é um verificador automático de pronúncia.",
          "**Tenha sempre um plano B** quando a infraestrutura é sua e gratuita.",
        ],
      },
    ],
  },
  {
    slug: "grande-vitoria-empresas",
    title: "Dataset de Empresas da Grande Vitória: de 344 mil para 367 mil CNPJs, com processos, sócios e riscos",
    date: "2026-11-11",
    tags: ["Dados Abertos", "Python", "ETL", "SQLite", "Due Diligence", "Mapas"],
    excerpt: "Como a base aberta de empresas da Grande Vitória cresceu para 366.995 empresas e mais de 25 fontes oficiais: o que foi adicionado, o que funciona hoje, quanto tempo cada atualização leva e as dificuldades, do bloqueio do CNJ a um cron que passou meses sem baixar nada.",
    blocks: [
      {
        type: "paragraph",
        text: "O **Dataset de Empresas da Grande Vitória** é o maior projeto de dados que mantenho: uma base aberta com todas as empresas ativas dos 7 municípios da região metropolitana do Espírito Santo, cruzadas com dezenas de fontes públicas oficiais. Começou em julho com o cadastro da Receita; hoje tem sócios, processos judiciais, dívida ativa, sanções, contratos públicos, riscos ambientais, due diligence dos sócios e uma nota de integridade por empresa. Este post conta o que mudou, o que funciona hoje, quanto tempo cada atualização leva e o que deu trabalho.",
      },
      {
        type: "list",
        items: [
          "**Painel:** empresas.brunokobi.tech",
          "**API REST:** empresas.brunokobi.tech/docs",
          "**Código e dataset:** github.com/brunokobi/projeto_grande_vitoria_empresas",
        ],
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "De **344.130** empresas em julho para **366.995** hoje (base de outubro/2026 da Receita), com **242.897 sócios**.",
          "**100% das empresas no mapa**: no começo eram menos de 3 mil com coordenadas.",
          "**4,61 milhões** de registros de processos judiciais, com todas as empresas e sócios já consultados.",
          "Mais de 25 fontes oficiais cruzadas: Receita, PGFN, CGU, TCEES, IBAMA, MTE, TSE, PNCP, INPI, Banco Central, CVM, OFAC, ONU, Offshore Leaks e outras.",
          "O dataset publicado atualiza **a cada 2 horas**; o cadastro e as fontes mensais rodam **todo dia 1º**; os processos rodam à parte, por dias, numa máquina de casa.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. O crescimento da base" },
      {
        type: "image",
        src: "/blog/grande-vitoria/dashboard-jul-2026.webp",
        alt: "Painel nos primeiros meses, com 344.130 empresas e 2.951 geolocalizadas",
        caption: "Nos primeiros meses: 344.130 empresas, mas só 2.951 com coordenadas no mapa.",
      },
      {
        type: "image",
        src: "/blog/grande-vitoria/dashboard-nov-2026.webp",
        alt: "Painel em novembro de 2026, com 366.995 empresas, todas geolocalizadas, e as abas de camadas do mapa",
        caption: "Hoje: 366.995 empresas, todas no mapa, e as camadas de crime, bairros, unidades de conservação, ambiental e risco geológico.",
      },
      {
        type: "paragraph",
        text: "A contagem de empresas acompanha a base que a Receita Federal publica uma vez por mês:",
      },
      {
        type: "list",
        items: [
          "**Julho/2026:** 344.130 empresas ativas na primeira carga.",
          "**Setembro/2026:** 351.824, já pela atualização mensal automática.",
          "**Novembro/2026:** 366.995, com a base de outubro.",
        ],
      },
      {
        type: "paragraph",
        text: "O salto de setembro para novembro esconde um bug. A atualização mensal rodava todo dia 1º sem erro nenhum, mas os arquivos baixados tinham nome fixo, e o script achava que já tinha o download do mês. Na prática, ele reaproveitava os arquivos de julho todo mês. Quando percebi, em 7 de novembro, corrigi o script para apagar o cache e os checkpoints antes de cada execução e recarreguei todas as fontes do zero entre 6 e 7 de novembro. Foi aí que a base chegou a 366.995 empresas e a dívida ativa passou a ser a do 3º trimestre de 2026.",
      },
      {
        type: "paragraph",
        text: "Lição: um job que \"roda sem erro\" não é o mesmo que um job que \"traz dado novo\". Hoje o README mostra a data da base da Receita ao lado do total.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "2. O que foi adicionado" },
      { type: "heading", level: 3, text: "Mapa com todas as empresas" },
      {
        type: "paragraph",
        text: "Cada endereço foi geocodificado pelo **OpenStreetMap (Nominatim)**, que permite cerca de 1 consulta por segundo. Para mais de 360 mil empresas isso levou dias, rodando direto na VPS até esvaziar a fila. Hoje está em 100%, e as empresas novas de cada mês entram no cron mensal. Se uma empresa ainda não tem coordenada, o mapa a localiza na hora pelo endereço.",
      },
      {
        type: "paragraph",
        text: "Em cima dos pontos entraram camadas geográficas, todas cruzadas por localização (ponto dentro do polígono ou distância):",
      },
      {
        type: "list",
        items: [
          "**Unidades de conservação e zonas de amortecimento** (MMA e IEMA-ES): 10.771 empresas dentro delas.",
          "**Proximidade ambiental** (fiscalização, barragens e outorgas de água): 86.572 empresas a até 500 m de um ponto.",
          "**Risco geológico e de inundação** (Defesa Civil-ES, CPRM e prefeituras): 18.277 empresas dentro de um setor de risco.",
        ],
      },
      { type: "heading", level: 3, text: "Situação jurídico-fiscal" },
      {
        type: "list",
        items: [
          "**Dívida ativa da União (PGFN):** 201.098 inscrições em 39.586 empresas, somando R$ 41,7 bilhões.",
          "**Sanções** federais (CEIS, CNEP, CEPIM, acordos de leniência) e estaduais (TCEES).",
          "**Infrações ambientais** do IBAMA e a **Lista Suja do trabalho escravo** do MTE.",
          "**Contratos públicos** pelo PNCP (municipais, estaduais e federais) e pelo Portal da Transparência.",
          "**Benefícios fiscais** federais e o incentivo de ICMS estadual (COMPETE-ES), **marcas** no INPI e **vínculo político** dos sócios pelo TSE.",
        ],
      },
      { type: "heading", level: 3, text: "Processos judiciais" },
      {
        type: "paragraph",
        text: "Foram **4,61 milhões** de registros, com todas as empresas e sócios consultados; 96.403 empresas aparecem como ré em processo próprio. Ao abrir um processo no painel, o sistema busca na hora o assunto, as instâncias, as movimentações e as publicações, e confere se a empresa consta mesmo entre os destinatários oficiais.",
      },
      { type: "heading", level: 3, text: "Due diligence dos sócios" },
      {
        type: "paragraph",
        text: "A novidade de novembro: cada sócio é cruzado com dívida ativa em nome próprio, servidores federais, expulsões do serviço público, Bolsa Família, embargos do IBAMA, inabilitados do Banco Central, processos da CVM, sanções da OFAC, da ONU e do Reino Unido e o **Offshore Leaks** do ICIJ. A dívida ativa da União do próprio sócio, por exemplo, aparece em mais de 24 mil empresas.",
      },
      {
        type: "paragraph",
        text: "Como a Receita publica o CPF mascarado, o cruzamento usa os **6 dígitos do meio do CPF mais o nome completo**, e o resultado é sempre mostrado como *possível correspondência*, com o critério usado.",
      },
      { type: "heading", level: 3, text: "Grupo econômico, risco-país e nota de integridade" },
      {
        type: "list",
        items: [
          "**Grupo econômico:** a partir da base nacional de sócios da Receita, o painel mostra em que outras empresas do Brasil os mesmos sócios aparecem.",
          "**Risco-país:** sócios estrangeiros cruzados com as listas do GAFI e o Índice de Percepção da Corrupção.",
          "**Nota de integridade:** Baixo, Moderado, Alto ou Crítico, com fatores, pesos e tetos documentados. É pré-calculada para todas as empresas antes de cada publicação e vira filtro no painel.",
          "**Menções na mídia:** Google Notícias e GDELT, com destaque para manchetes com termos como fraude ou operação.",
        ],
      },
      { type: "heading", level: 3, text: "Dossiê com IA e pesquisa acadêmica" },
      {
        type: "paragraph",
        text: "Um botão gera um dossiê de due diligence: um score de risco de um modelo XGBoost treinado no próprio dataset, a rede de sócios e endereços em comum num grafo Neo4j e um parecer escrito por um LLM só em cima dos dados já consultados. O grafo vem da pesquisa que desenvolvo como aluno especial do mestrado na UFES, que compara modelos tabulares e redes neurais de grafo para prever risco a partir das conexões entre empresas. O preprint está publicado no Zenodo (DOI 10.5281/zenodo.21961063).",
      },
      { type: "heading", level: 3, text: "Acesso por API e MCP" },
      {
        type: "paragraph",
        text: "Tudo que o painel mostra também sai pela **API REST** (FastAPI), por exportação em Excel e PDF e por um **servidor MCP**, que deixa assistentes de IA consultarem a base direto: buscar empresas, buscar por raio a partir de um endereço, abrir a visão 360º e o ranking de doações eleitorais.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "3. Quanto tempo leva cada atualização" },
      {
        type: "list",
        items: [
          "**A cada 2 horas:** a VPS tira um snapshot consistente do banco, comprime e publica como Release no GitHub. Meia hora depois, o painel confere se o arquivo mudou e troca o banco de forma atômica, sem derrubar o serviço.",
          "**Todo dia 1º, às 3h:** a atualização mensal roda em sequência cadastro, geocodificação das novas, camadas geográficas, sócios, JUCEES, sanções, TCEES, IBAMA, TSE, PNCP, INPI, COMPETE-ES, PEP e due diligence. Enquanto ela roda, a publicação de 2 em 2 horas fica parada por uma trava, para não publicar um banco pela metade.",
          "**Geocodificação:** cerca de 1 empresa por segundo; a base inteira levou dias. Hoje só as empresas novas do mês passam por ela.",
          "**Processos judiciais:** cerca de 1 consulta por segundo e mais de meio milhão de nomes entre empresas e sócios, o que dá dias de execução contínua. Roda com checkpoint, então pode parar e continuar.",
          "**PEP:** uma consulta por sócio distinto, cerca de 142 mil nomes, horas de execução.",
          "**Dossiê com IA:** de 30 a 90 segundos por empresa, sob demanda.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "4. As dificuldades" },
      { type: "heading", level: 3, text: "O CNJ bloqueou a VPS" },
      {
        type: "paragraph",
        text: "A busca de processos começou como um serviço 24 horas na VPS, até a API do CNJ passar a responder **403** só para ela. Testei a mesma consulta de dois lugares: da VPS dava 403, de uma conexão residencial dava 200. É um bloqueio comum de sistemas de governo contra faixas de IP de provedores de nuvem. A solução foi rodar essa etapa na máquina de casa e mesclar o resultado no banco da VPS antes de publicar, sem sobrescrever o que a VPS já tinha processado.",
      },
      { type: "heading", level: 3, text: "O DataJud não diz quem são as partes" },
      {
        type: "paragraph",
        text: "A API pública do DataJud parecia a fonte óbvia para processos, mas ela **não expõe as partes** (CPF ou CNPJ): é impossível achar os processos de uma empresa por ela. A busca foi feita pelo **DJEN**, o diário de comunicações do CNJ, que permite procurar pelo nome da parte. O DataJud voltou depois, só para detalhar um processo já encontrado, pelo número.",
      },
      { type: "heading", level: 3, text: "Uma regressão no dataset público" },
      {
        type: "paragraph",
        text: "No fim de julho, o dataset público regrediu: uma publicação subiu um banco sem parte do progresso que já estava publicado. Desde então, cada publicação de 2 horas primeiro mescla o que já está publicado e só depois sobe a versão nova.",
      },
      { type: "heading", level: 3, text: "Fontes que mudam, escondem ou mentem em silêncio" },
      {
        type: "list",
        items: [
          "A Receita trocou o servidor de download, e a URL antiga passou a dar 404. O código agora resolve o link a cada execução.",
          "A Lista Suja do trabalho escravo é um **PDF** atrás de um firewall instável, com URL que muda a cada semestre.",
          "A API do PNCP devolve **vazio, sem erro**, quando a janela de datas passa de um ano. O histórico é varrido em fatias de 365 dias.",
          "O TSE publica o CPF do candidato anonimizado, mas o do doador não. O cruzamento útil foi o **sócio como doador**: doação de empresa é proibida desde 2015.",
          "Ler a prestação de contas eleitoral do ES inteira em memória estourou o container com 3 GB, e foi preciso subir para 6 GB.",
          "Arquivos com codificações diferentes: Receita, PGFN e CGU em latin-1, IBAMA em UTF-8.",
        ],
      },
      { type: "heading", level: 3, text: "Fontes que não deram certo" },
      {
        type: "paragraph",
        text: "O repositório de extração mantém uma lista das fontes testadas e descartadas, com o motivo, para ninguém testar de novo:",
      },
      {
        type: "list",
        items: [
          "**Interpol:** bloqueia acesso automatizado. A parte Interpol–ONU vem pela lista da ONU.",
          "**Sanções da União Europeia e lista do Banco Mundial:** exigem cadastro ou chave.",
          "**BNDES, RAIS e CAGED:** sem CNPJ nos dados abertos.",
          "**Conselhos de classe** (CREA, CRM, OAB): só consulta individual, inviável para 360 mil empresas.",
          "**Querido Diário:** não respondeu para as 7 cidades no teste.",
          "**TCU (inabilitados):** o serviço estava fora do ar na implantação.",
        ],
      },
      { type: "heading", level: 3, text: "Banco que é lido e escrito ao mesmo tempo" },
      {
        type: "paragraph",
        text: "O SQLite é lido pelo painel enquanto as etapas escrevem. O banco usa WAL e espera de bloqueio, cada etapa grava em lotes com checkpoint e a publicação usa o backup nativo do SQLite, que tira uma cópia consistente mesmo com o pipeline rodando.",
      },
      { type: "heading", level: 3, text: "LGPD" },
      {
        type: "paragraph",
        text: "Os dados são públicos, mas o dataset junta dados de pessoas: nomes de sócios, CPF mascarado e endereços. Os cruzamentos por pessoa sempre aparecem como possível correspondência, e o projeto pede uso responsável conforme a LGPD.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "Principais lições" },
      {
        type: "list",
        ordered: true,
        items: [
          "**Confira o dado, não só o status do job.** O cron mensal passou meses \"funcionando\" sem baixar nada novo.",
          "**Fontes públicas falham em silêncio:** resposta vazia, URL que muda, PDF no lugar de CSV.",
          "**IP de nuvem pode ser bloqueado** por sistemas de governo. Tenha um plano para rodar a etapa em outro lugar.",
          "**Checkpoint em tudo que demora dias.** Geocodificação e processos sobreviveram a quedas e reinícios sem perder trabalho.",
          "**Publicação também precisa de proteção:** mesclar antes de subir e usar trava contra execuções simultâneas.",
          "**Documente o que não funcionou.** A lista de fontes descartadas economiza semanas.",
        ],
      },
      {
        type: "paragraph",
        text: "Para explorar a base, acesse **empresas.brunokobi.tech**. Se o projeto for útil, uma estrela no GitHub ajuda a dar visibilidade.",
      },
    ],
  },
  {
    slug: "copa-aspirador",
    title: "Copa Aspirador: um jogo de futebol de robôs aspiradores feito em Python que roda no navegador",
    date: "2026-11-07",
    tags: ["Python", "pygame", "WebAssembly", "Game Dev", "Pixel Art"],
    excerpt: "Futebol arcade de robôs aspiradores com campanha, carreira, torcida e narrador, 100% em Python e rodando no navegador com pygbag. O que o jogo faz hoje e os desafios de desempenho, áudio, deploy, balanceamento e saves.",
    blocks: [
      {
        type: "paragraph",
        text: "**Copa Aspirador** é um jogo que eu fiz: futebol arcade 5 contra 5 em que os jogadores são robôs aspiradores. Ele é escrito **100% em Python** com pygame e roda direto no navegador, sem instalar nada, em **copaaspirador.brunokobi.tech**. Começou como um futebol simples e virou um RPG de robôs com campanha, carreira de clubes, torcida que canta e narrador. Este post mostra o que o jogo faz hoje e os desafios para chegar até aqui.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/menu.webp",
        alt: "Menu principal do Copa Aspirador com os seis modos de jogo",
        caption: "O menu: amistosos, carreira, Modo Robôs e a campanha. O slogan resume o jogo.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "Python + pygame compilado para **WebAssembly** com o **pygbag**: o mesmo código roda no desktop e no navegador.",
          "Seis modos: amistoso contra a CPU ou a dois no mesmo teclado, carreira de clubes, Modo Robôs e uma campanha com história em três atos.",
          "**Nenhuma imagem externa**: robôs, torcida, 128 escudos, personagens e cenários em pixel art são desenhados por código.",
          "Cerca de **32 mil linhas de jogo e 22 mil de testes**, em pouco mais de um mês.",
          "Os maiores desafios: desempenho no navegador, áudio, cache do deploy, balanceamento e saves que não podem se perder.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. O jogo hoje" },
      { type: "heading", level: 3, text: "Partidas de robôs" },
      {
        type: "paragraph",
        text: "Cada robô tem um de 6 chassis (Disco, Tanque, Velocista, Goleiro, Orbital e Titã) e 8 atributos: velocidade, aceleração, chute, controle (sucção), defesa, visão, bateria e QI. Eles mudam de verdade o comportamento em campo: a bateria gasta ao correr e chutar e recarrega parado, e robô com bateria baixa solta faísca e fumaça. Há 5 formações, de RETRANCA a PRESSÃO, que mudam onde cada robô fica e para onde volta.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/partida-estadio-gol.webp",
        alt: "Partida na câmera de estádio, com a torcida comemorando o gol e o narrador na faixa de TV",
        caption: "Câmera de estádio: torcida nas cores dos times, faixas na grade, \"GOOOOL!\" e o narrador Tonho na faixa de TV.",
      },
      {
        type: "paragraph",
        text: "Em volta do campo fica uma **torcida** de até cerca de 520 pessoas, cada uma com pele, cabelo, chapéu, camisa e cachecol sorteados. Ela reage a gol, chance, defesa e trave, faz ola e mosaico e puxa cânticos nas pausas. O piso muda a cada partida: arena neon ou um piso de casa, como cozinha em xadrez ou taco de madeira, afinal são aspiradores jogando dentro de casa. O narrador **Tonho** e a comentarista **Cleide** comentam lance a lance com o nome dos robôs.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/partida-perto.webp",
        alt: "Robôs personalizados em campo na câmera aproximada",
        caption: "Câmera PERTO: robôs com peças visíveis, anel de LED, barra de bateria e cosméticos.",
      },
      { type: "heading", level: 3, text: "A campanha: A Garagem do Vô" },
      {
        type: "paragraph",
        text: "O modo história segue o **Téo**, que acha na garagem do avô o **Zé Poeira**: um Aspiradex Turbo 74 remendado com fita crepe, com uma rodinha que cai sozinha e um chinelo preso (\"o chinelo é estrutural\"). Com ele, Téo tenta salvar o clube de robótica da escola e acaba enfrentando a corporação **Limpex** e seu dono alérgico a pó, da Copa Interclasses ao Mundial de Aspiradores em Neo-Tóquio.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/campanha-dialogo.webp",
        alt: "Diálogo da campanha com personagens em pixel art",
        caption: "Diálogos com personagens em pixel art que piscam, mexem a boca e mudam de expressão.",
      },
      {
        type: "paragraph",
        text: "São 3 atos e 13 capítulos, com torneios de copa, liga e série de duelos, 14 missões secundárias, escolhas que mudam aliados e adversários e **3 finais**, um deles secreto. Depois do final abrem a **Turnê Lendária** (novo jogo+) e a **Torre do Pó**, com 40 andares e modificadores de arena como goleiro gigante e bola pesada.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/campanha-mapa.webp",
        alt: "Mapa da campanha com os capítulos da escola ao Mundial",
        caption: "O mapa do Ato 1, da escola ao Mundial, com o escudo do chefe de cada capítulo.",
      },
      { type: "heading", level: 3, text: "Garagem, peças e habilidades" },
      {
        type: "paragraph",
        text: "No Modo Robôs e na campanha você monta e evolui a equipe: 8 slots de peças por robô, sets, relíquias, peças Míticas, 16 habilidades numa árvore de Ataque, Controle e Defesa, itens de partida e cosméticos como antena, adesivo e rastro. Cada peça mostra o antes e o depois nos atributos.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/garagem-bancada.webp",
        alt: "Garagem com a bancada de oito slots de peças",
        caption: "A garagem: 8 slots, sets e relíquias, com o efeito de cada peça.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/habilidades.webp",
        alt: "Árvore de habilidades dos robôs",
        caption: "A árvore de habilidades e a tática do time.",
      },
      { type: "heading", level: 3, text: "Carreira de clubes" },
      {
        type: "paragraph",
        text: "Na carreira, no estilo Elifoot, você é o técnico: 24 clubes em 3 divisões, mercado de transferências, finanças, promoção e rebaixamento. Os jogadores são robôs com nome de robô (\"Zumbido\", \"Faísca\", \"Turbo Mk2\"...), tirados de um catálogo de cerca de 4,7 mil nomes. No lugar da idade, eles têm **horas de uso**: amaciando, auge, desgaste e fim de vida, quando vão para a reciclagem. Dá para mandar um robô para a revisão e ganhar mais uma temporada dele.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/carreira-elenco.webp",
        alt: "Elenco da carreira com robôs, horas de uso e revisão",
        caption: "O elenco: horas de uso coloridas pela fase e o botão de REVISÃO.",
      },
      { type: "heading", level: 3, text: "128 escudos sem nenhuma imagem" },
      {
        type: "paragraph",
        text: "Todos os 128 times têm escudo em pixel art, gerado por código a partir do nome: formato, padrão nas cores do time, um símbolo de 15×15 pixels (tubarão, dragão, coroa, aspirador-robô, pão, vassoura...) e as iniciais. O mesmo nome gera sempre o mesmo escudo, e os chefes da campanha ganham coroa, estrelas e louros.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/escudos.webp",
        alt: "Grade com os 128 escudos dos times",
        caption: "Os 128 escudos, todos desenhados por código.",
      },
      {
        type: "image",
        src: "/blog/copa-aspirador/melhor-do-jogo.webp",
        alt: "Cartão de melhor do jogo com as estatísticas da partida",
        caption: "Fim de partida: estatísticas, nota de cada robô e o MELHOR DO JOGO.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "2. Os desafios da implementação" },
      { type: "heading", level: 3, text: "Python no navegador" },
      {
        type: "paragraph",
        text: "O **pygbag** empacota o código e os recursos num arquivo `game.apk` e roda o Python compilado para WebAssembly dentro da página. Funciona muito bem, mas tem regras próprias:",
      },
      {
        type: "list",
        items: [
          "O loop principal precisa ser **assíncrono**, devolvendo o controle ao navegador a cada quadro.",
          "O pygbag só descobre as dependências lendo o `main.py`, então o `import pygame` precisa estar explícito ali.",
          "O navegador só libera áudio depois de um clique. A tela de carregamento, feita com um template próprio, pede esse clique antes de iniciar o jogo.",
          "Não existe disco: os saves vão para o `localStorage` no navegador e para um arquivo na pasta do usuário no desktop, pelo mesmo módulo `store.py`.",
          "A tela ficava espremida em algumas janelas; o template passou a guardar a proporção de 1100×700.",
        ],
      },
      { type: "heading", level: 3, text: "Desempenho: zero Surface por quadro" },
      {
        type: "paragraph",
        text: "No WebAssembly o pygame é bem mais lento que no desktop, e uma torcida de centenas de pessoas animadas a cada quadro derrubaria o jogo. A regra do projeto virou lei e tem teste: **nenhuma `pygame.Surface` nova é criada durante o desenho de um quadro**. Tudo é pré-renderizado: torcedores num atlas, escudos e robôs em cache, e o desenho só copia pedaços prontos. A torcida tem 3 níveis de detalhe automáticos e some na velocidade MAX.",
      },
      {
        type: "paragraph",
        text: "O orçamento é de até 1,5 ms de desenho por quadro no desktop (cerca de 3 ms estimados no navegador). Uma ferramenta de medição roda o desenho em modo sem tela e compara com a medida anterior a cada mudança grande.",
      },
      { type: "heading", level: 3, text: "Áudio: síntese, gravações e um bug de taxa" },
      {
        type: "paragraph",
        text: "O som começou **100% sintetizado por código**: efeitos e músicas chiptune gerados com `math` e `array`. Depois entraram gravações reais de torcida, apito, \"acabou!\" e até uma caixa registradora, e a síntese virou o plano B se algum arquivo faltar. Para não travar o menu, a geração é feita aos poucos: no navegador leva cerca de 1,2 s de CPU, espalhados em quase 2 s, com o menu respondendo.",
      },
      {
        type: "list",
        items: [
          "Cada reação da torcida tem de 3 a 9 variações, sorteadas em **saco embaralhado**: toca todas antes de repetir. Parte das variações é derivada em tempo de execução (outro tom, outro trecho) para o pacote não crescer.",
          "Os áudios passam por um script com ffmpeg que corta silêncio e nivela o volume em LUFS. As fontes caíram de 14,4 MB para 7,5 MB, e o `game.apk` de 10,3 MB para 7,2 MB.",
          "Um bug curioso: com o mixer a 22.050 Hz, o pygame no desktop carregava algumas gravações de 44,1 kHz **vazias**, sem erro. A solução foi abrir o mixer a 44,1 kHz, a mesma taxa do navegador.",
          "A torcida de fundo é um loop de 24 s feito com as 3 gravações misturadas e uma emenda sem corte audível.",
        ],
      },
      { type: "heading", level: 3, text: "Deploy sem cache velho" },
      {
        type: "paragraph",
        text: "Depois de publicar uma versão nova, alguns navegadores continuavam abrindo o pacote antigo. Um script agora acrescenta ao `index.html` do build um parâmetro com o hash do pacote:",
      },
      {
        type: "code",
        language: "text",
        code: "game.apk?v=<sha256 curto do game.apk>",
      },
      {
        type: "paragraph",
        text: "Cada deploy muda a URL do pacote, e nenhum cache serve a versão anterior. Outro detalhe: o pygbag converte os áudios e só refaz a conversão quando a cópia não existe, então trocar um `.ogg` exige apagar a cópia antiga, senão o som velho vai para o pacote.",
      },
      { type: "heading", level: 3, text: "Balanceamento medido, não chutado" },
      {
        type: "paragraph",
        text: "Partidas que você assiste rodam no motor real; as que você manda **SIMULAR** usam um modelo estatístico, muito mais rápido. Os dois precisam dar resultados parecidos, senão simular vira trapaça. Para isso há scripts que jogam centenas de partidas no motor real e ajustam o simulador. A campanha inteira é jogada por simulação centenas de vezes para conferir a chance de vencer cada treino, jogo, semifinal e chefe.",
      },
      {
        type: "paragraph",
        text: "E para mudanças no motor não alterarem partidas sem querer, existem os **goldens**: 80 placares gravados que precisam sair idênticos depois de qualquer mudança. Todo recurso novo do motor fica atrás de uma opção desligada por padrão, para os 80 placares continuarem iguais.",
      },
      { type: "heading", level: 3, text: "Saves que nunca se perdem" },
      {
        type: "paragraph",
        text: "O jogo cresceu muito depois de publicado, então os saves mudaram de formato várias vezes: da campanha de um ato para três, de jogadores com nome de pessoa e idade para robôs com horas de uso. Cada save tem versão e uma migração que só acrescenta. Um save inválido nunca é sobrescrito sem confirmação, e um build antigo que encontra um save novo o trata como desconhecido em vez de apagar. Os testes usam 4 saves reais do capítulo 5 para garantir a migração.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "3. Em números" },
      {
        type: "list",
        items: [
          "6 modos de jogo, 6 chassis, 8 atributos, 5 formações e 16 habilidades.",
          "3 atos, 13 capítulos, 14 missões secundárias, 3 finais e uma torre de 40 andares.",
          "128 times com escudo e cerca de 4,7 mil nomes de robôs.",
          "Cerca de 32 mil linhas de jogo e 22 mil de testes, com mais de 30 arquivos de teste.",
          "Pouco mais de 100 commits entre o começo de outubro e o começo de novembro de 2026.",
        ],
      },
      { type: "heading", level: 2, text: "4. O que vem por aí" },
      {
        type: "list",
        items: [
          "**Editor de firmware**: programar a IA dos robôs com regras em blocos.",
          "**Publicação no CrazyGames**: em estudo, com tradução para inglês, o SDK do portal e a revisão dos direitos dos áudios.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "Principais lições" },
      {
        type: "list",
        ordered: true,
        items: [
          "**Python roda no navegador de verdade.** O pygbag torna isso viável, desde que o loop seja assíncrono e você respeite o navegador.",
          "**Uma regra de desempenho com teste vale mais que otimizar no fim.** \"Zero Surface por quadro\" segurou o desempenho enquanto torcida, efeitos e telas novas entravam.",
          "**Gerar arte por código escala.** 128 escudos e dezenas de personagens sem desenhar uma imagem sequer.",
          "**Balanceamento é medição.** Simulação em massa e placares de referência evitam que o jogo fique fácil ou impossível sem você perceber.",
          "**Respeite o save do jogador.** Versão, migração e nunca apagar.",
        ],
      },
      {
        type: "paragraph",
        text: "Quer ver tudo isso funcionando? Jogue em **copaaspirador.brunokobi.tech**. O código está no GitHub em **github.com/brunokobi/soccerrobo**.",
      },
    ],
  },
  {
    slug: "globo-tempo-real",
    title: "O globo do meu portfólio: todas as fontes de dados em tempo real (e as que não deram certo)",
    date: "2026-10-31",
    tags: ["ArcGIS", "Dados Abertos", "NASA", "APIs", "React", "3D"],
    excerpt: "Satélites, ISS, terremotos, incêndios, furacões, vento e alertas: cada camada do globo 3D da home, de onde vem o dado, o que dá para ver, e as APIs que ficaram pelo caminho (aviões, Starlink, nuvens, correntes marítimas, aurora).",
    blocks: [
      {
        type: "paragraph",
        text: "O fundo da home do meu portfólio é um globo 3D que mostra o planeta agora: satélites, a Estação Espacial, terremotos, incêndios, furacões, vento, alertas de emergência e mais. Nada ali é simulado: cada ponto vem de uma fonte pública consultada pelo navegador. Este post detalha cada camada, de onde vem o dado, o que dá para ver, e também as APIs e ideias que não deram certo no caminho, que foram muitas.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "O globo é um **SceneView do ArcGIS Maps SDK for JavaScript**, com imagem de satélite de dia e luzes noturnas da NASA à noite.",
          "Por cima dele, um **canvas 2D** desenha os pontos a cada quadro, projetando latitude e longitude na tela com `view.toScreen`.",
          "Fontes ativas: **CelesTrak**, **wheretheiss.at**, **USGS**, **Smithsonian (vulcões)**, **ArcGIS Living Atlas** (incêndios VIIRS, alertas CAP, furacões, qualidade do ar), **Open-Meteo** e uma **grade de vento GFS**.",
          "Ficaram pelo caminho: aviões (OpenSky bloqueia CORS), Starlink (403), nuvens ao vivo (pedem autenticação), correntes marítimas (limite de requisições), aurora boreal e uma base histórica de ciclones sem dados reais.",
          "Regra do projeto: **nenhum dado falso**. Quando uma fonte real não funcionou, a camada saiu do globo em vez de ganhar dado inventado.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. A base: o globo em si" },
      {
        type: "paragraph",
        text: "O globo usa o **ArcGIS Maps SDK for JavaScript** (`SceneView`). Ele já resolve câmera, zoom, rotação e relevo, e me deixa focar nas camadas de dados. A base tem quatro peças:",
      },
      {
        type: "list",
        items: [
          "**De dia:** `World_Imagery` da Esri, imagem de satélite do planeta inteiro.",
          "**Relevo:** `WorldElevation3D/TopoBathy3D`, com montanhas e o fundo do oceano.",
          "**À noite:** **NASA Black Marble** (VIIRS), servido pelo NASA GIBS. As cidades acesas são as manchas de luz que você vê no modo noturno.",
          "**Nuvens:** uma esfera um pouco maior que a Terra com uma textura de nuvens da NASA. É uma imagem fixa, não nuvem ao vivo (mais sobre isso na seção do que não deu certo).",
        ],
      },
      { type: "heading", level: 3, text: "Colorindo as luzes da noite" },
      {
        type: "paragraph",
        text: "Os tiles do Black Marble vêm em tons de cinza azulado, e o oceano ficava marrom-escuro com o brilho residual. Criei uma camada própria (`BaseTileLayer`) que baixa cada tile, passa pixel por pixel num canvas e aplica uma paleta: abaixo de um limiar vira preto puro; acima, uma curva leva o brilho para amarelo e laranja, como lâmpadas de sódio.",
      },
      {
        type: "code",
        language: "ts",
        code: "const b = d[i] / 255;\nif (b < 0.11) {\n  d[i] = d[i + 1] = d[i + 2] = 0; // oceano preto\n} else {\n  const e = Math.pow((b - 0.11) / 0.89, 0.5);\n  d[i] = e * 255;                    // vermelho\n  d[i + 1] = Math.pow(e, 1.8) * 210; // verde\n  d[i + 2] = Math.pow(e, 5.5) * 80;  // azul\n}",
      },
      {
        type: "paragraph",
        text: "Antes de chegar nisso, testei duas alternativas no mesmo dia e voltei atrás: uma textura 8K estática das luzes da Terra e a camada oficial *Earth at Night* do ArcGIS. Nas duas voltei atrás e fiquei com o Black Marble e a paleta ajustada.",
      },
      { type: "heading", level: 3, text: "Pontos que acompanham o globo" },
      {
        type: "paragraph",
        text: "Os ícones não são gráficos do ArcGIS: um `<canvas>` transparente fica por cima do globo e é redesenhado a cada quadro. Para cada ponto, o código confere se ele está no lado da Terra virado para a câmera (produto escalar entre a posição da câmera e a do ponto) e projeta a coordenada na tela com `view.toScreen`. Os ícones diminuem quando a câmera se afasta, e as linhas de vento fazem o contrário, engrossando de perto.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "2. As camadas ativas" },
      { type: "heading", level: 3, text: "🛰️ Satélites: CelesTrak + SGP4" },
      {
        type: "paragraph",
        text: "O **CelesTrak** publica os elementos orbitais (TLE) de grupos de satélites. Uso três: GPS, Galileo e meteorológicos, cerca de 137 satélites. O navegador calcula a posição de cada um com o modelo **SGP4** (biblioteca `satellite.js`) e recalcula a cada 10 segundos, então você vê os satélites andando.",
      },
      {
        type: "paragraph",
        text: "O CelesTrak pede para não ser consultado mais de uma vez a cada duas horas por grupo, então o TLE fica em cache por 2h. Às vezes ele responde 200 com uma mensagem de texto no lugar do TLE; nesse caso o globo mantém o cache anterior. No hover aparecem o nome e a altitude.",
      },
      { type: "heading", level: 3, text: "🛰 Estação Espacial Internacional: wheretheiss.at" },
      {
        type: "paragraph",
        text: "A ISS tem um anel azul próprio, atualizado a cada 8 segundos pela API pública **wheretheiss.at**. O hover mostra altitude (cerca de 400 km) e velocidade (cerca de 27.600 km/h).",
      },
      { type: "heading", level: 3, text: "🌍 Terremotos: USGS" },
      {
        type: "paragraph",
        text: "O feed GeoJSON do **USGS** traz os terremotos de magnitude 4.5 ou mais das últimas 24 horas. Cada um vira um anel pulsante com tamanho e cor pela magnitude (amarelo, laranja, vermelho), com a magnitude escrita ao lado. O hover mostra o local e há quanto tempo aconteceu.",
      },
      { type: "heading", level: 3, text: "🌋 Vulcões: Smithsonian" },
      {
        type: "paragraph",
        text: "São 425 vulcões do catálogo do **Smithsonian Global Volcanism Program**, num JSON público. Triângulos coloridos pelo tipo (escudo, estratovulcão, caldeira...) e com tamanho pela altitude. Esse dado não é ao vivo: é o catálogo de vulcões, não as erupções do dia.",
      },
      { type: "heading", level: 3, text: "🔥 Incêndios: NASA VIIRS" },
      {
        type: "paragraph",
        text: "Os focos de calor vêm dos satélites **VIIRS da NASA**, pelo **ArcGIS Living Atlas**. Sem filtro são mais de 100 mil focos por dia no mundo, impossível de desenhar. Filtro as últimas 6 horas, confiança alta e potência do fogo (FRP) de pelo menos 10 MW, até 500 focos.",
      },
      {
        type: "code",
        language: "sql",
        code: "hours_old <= 6 AND confidence = 'high' AND frp >= 10",
      },
      { type: "heading", level: 3, text: "⚠️ Alertas de emergência: CAP" },
      {
        type: "paragraph",
        text: "O **CAP Alerts Feed** do Living Atlas junta avisos oficiais de agências de vários países no formato CAP (Common Alerting Protocol): tempestades, enchentes, calor extremo. A área de cada alerta é um polígono; peço ao serviço o centroide (`returnCentroid`) e desenho um ⚠️ ali. O hover mostra evento, severidade, área e órgão emissor.",
      },
      { type: "heading", level: 3, text: "🌀 Furacões, ciclones e tufões" },
      {
        type: "paragraph",
        text: "A camada **Active Hurricanes** do Living Atlas junta o **NHC** (Atlântico e Pacífico Leste) e o **JTWC** (demais bacias), então cobre o planeta inteiro. Cada tempestade vira uma espiral colorida pela categoria Saffir-Simpson, com vento em km/h e pressão em mb no hover. Foi a terceira fonte que testei para isso (veja mais abaixo).",
      },
      { type: "heading", level: 3, text: "💨 Vento: modelo GFS" },
      {
        type: "paragraph",
        text: "O vento vem de uma grade do modelo **GFS** (NOAA) com resolução de 1°: duas matrizes de 360×181 com os componentes leste-oeste e norte-sul do vento na superfície, no mesmo formato usado pelo *earth.nullschool*. O arquivo é gerado na minha VPS a partir dos dados oficiais da NOAA (até dezembro de 2026 vinha de um repositório público que parou de ser atualizado; [contei essa história aqui](https://brunokobi.tech/blog/globo-vento-parado-foguetes-placas)).",
      },
      {
        type: "paragraph",
        text: "Em cima dessa grade, 700 partículas andam pelo campo de vento, com a velocidade interpolada entre os pontos da grade, e deixam um rastro que desbota, colorido pela velocidade. É o efeito de \"rios de vento\" que aparece quando você liga a camada 💨.",
      },
      { type: "heading", level: 3, text: "🏙️ Cidades, clima e qualidade do ar" },
      {
        type: "paragraph",
        text: "Os anéis verdes são polos de tecnologia pelo mundo, de San Francisco a Joanesburgo. Ao passar o mouse, o card busca na hora:",
      },
      {
        type: "list",
        items: [
          "**Hora local, temperatura e clima** pelo **Open-Meteo** (com `timezone=auto`), em cache de 2 horas.",
          "**Qualidade do ar (AQI)** pela estação **OpenAQ** de PM2.5 mais próxima, até 50 km, também pelo Living Atlas. Sem estação perto, ou com a última medição de mais de 24 horas, o card fica sem AQI em vez de mostrar um número inventado ou velho.",
        ],
      },
      {
        type: "paragraph",
        text: "Clicar num pin desenha um arco laranja animado até Vitória-ES, onde moro, seguindo o grande círculo da Terra (interpolação esférica).",
      },
      { type: "heading", level: 3, text: "📍 Você no mapa" },
      {
        type: "paragraph",
        text: "Se você permitir a localização, aparece um pin amarelo onde você está, com o nome da cidade vindo do **Nominatim** (OpenStreetMap). Se negar, a barra de cima usa a localização aproximada pelo IP (`ipapi.co`) só para mostrar a temperatura.",
      },
      { type: "heading", level: 3, text: "A barra de camadas" },
      {
        type: "paragraph",
        text: "Cada camada tem um botão ON/OFF na barra do topo. O botão dispara um `CustomEvent` que o globo escuta, e a escolha fica salva no navegador. Cada fonte tem seu próprio arquivo, usa `AbortSignal.timeout` e devolve lista vazia se falhar: uma API fora do ar apaga só a sua camada, nunca o globo inteiro.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "3. O que não deu certo" },
      {
        type: "paragraph",
        text: "Essa é a parte que mais ensina. Cada item abaixo chegou a ter código, e alguns ficaram dias no ar antes de sair.",
      },
      { type: "heading", level: 3, text: "✈️ Aviões em tempo real (OpenSky)" },
      {
        type: "paragraph",
        text: "A ideia era mostrar os aviões no ar pela **OpenSky Network**. A API funciona, mas não libera CORS para o navegador. Contornar exigiria um proxy no servidor só para isso, e a camada saiu.",
      },
      { type: "heading", level: 3, text: "🛰️ Starlink" },
      {
        type: "paragraph",
        text: "O grupo `starlink` do CelesTrak tem milhares de satélites e seria lindo no globo, mas passou a responder **403**. Ficaram só GPS, Galileo e meteorológicos.",
      },
      { type: "heading", level: 3, text: "☁️ Nuvens ao vivo (NOAA GOES)" },
      {
        type: "paragraph",
        text: "Tentei trocar a textura fixa de nuvens por imagens recentes dos satélites **GOES** da NOAA. O serviço que eu encontrei pedia autenticação, e o primeiro ID de camada que usei nem existia. Voltei para a textura estática, que continua lá como enfeite, não como dado.",
      },
      { type: "heading", level: 3, text: "🌊 Correntes marítimas (Open-Meteo Marine)" },
      {
        type: "paragraph",
        text: "Cheguei a ter correntes oceânicas reais, tracejadas para diferenciar do vento, vindas do **Open-Meteo Marine**. Para cobrir o planeta eram muitas consultas, e o limite gratuito de requisições estourava. Aumentar o cache para 24 horas não resolveu, e a camada saiu.",
      },
      { type: "heading", level: 3, text: "🌀 Furacões: três tentativas" },
      {
        type: "list",
        items: [
          "**OpenWeatherMap:** a primeira versão, que não ficou.",
          "**RSS da NOAA:** funcionava, mas só cobre Atlântico e Pacífico, não libera CORS (precisou de uma função de proxy na Netlify) e alguns feeds retornavam 404.",
          "**IBTrACS:** tentei servir essa base histórica de ciclones pela minha VPS, mas sem um feed atual de verdade o que chegava ao globo eram dados de exemplo. Removi por completo.",
          "**ArcGIS Living Atlas (Active Hurricanes):** a versão atual, global e com CORS liberado.",
        ],
      },
      { type: "heading", level: 3, text: "🌌 Aurora boreal" },
      {
        type: "paragraph",
        text: "Fiz a aurora com o **índice Kp** real da NOAA (atividade geomagnética). O problema é que, na maior parte do tempo, o Kp é baixo e não há nada para mostrar. Para demonstrar, cheguei a forçar um Kp alto, mas isso é dado falso e reverti no mesmo dia. Depois decidi tirar a camada do globo.",
      },
      { type: "heading", level: 3, text: "🧪 Dados de exemplo que viraram dados reais" },
      {
        type: "paragraph",
        text: "Nas primeiras versões, qualidade do ar, incêndios, satélites e até raios eram amostras fixas no código. Uma a uma foram trocadas por fonte real (OpenAQ, VIIRS, CelesTrak + SGP4) e os raios simulados saíram do globo. Hoje vale a regra: se não existe dado real, a camada não existe.",
      },
      { type: "heading", level: 3, text: "🐛 O bug que desligou terremotos e vulcões" },
      {
        type: "paragraph",
        text: "Esse foi o mais chato. Em produção, o hover dos terremotos e dos vulcões quebrava com `Cannot access X before initialization`, e em desenvolvimento funcionava. Passei um dia desligando partes, renomeando propriedades e comentando código, e cheguei a remover as duas camadas.",
      },
      {
        type: "paragraph",
        text: "A causa estava no build: o minificador renomeava variáveis, e nomes curtos colidiam dentro dos event handlers que liam objetos guardados em `useRef`. A solução foi manter a minificação, mas sem renomear identificadores:",
      },
      {
        type: "code",
        language: "ts",
        code: "// vite.config.ts\nbuild: { minify: \"esbuild\" },\nesbuild: { minifyIdentifiers: false },",
      },
      {
        type: "paragraph",
        text: "O bundle fica um pouco maior, e terremotos e vulcões voltaram. Detalhe importante para testar: o Chromium headless (usado em testes automatizados) renderiza sem GPU e o ArcGIS não desenha o globo nele, então esse tipo de bug só aparece num navegador de verdade.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "Principais lições" },
      {
        type: "list",
        ordered: true,
        items: [
          "**CORS decide o que dá para fazer no navegador.** Muitas APIs públicas não liberam, e um proxy traz custo e regras de uso. O Living Atlas da Esri, com CORS liberado, virou a fonte de quatro camadas.",
          "**Respeite os limites das fontes gratuitas.** Cache de 2 horas no CelesTrak e no clima, filtros fortes nos incêndios.",
          "**Calcular no cliente economiza API:** com SGP4, uma consulta a cada 2 horas move os satélites o tempo todo.",
          "**Cada camada falha sozinha.** Timeout e lista vazia em cada loader mantêm o globo de pé quando uma fonte cai.",
          "**Prefira tirar uma camada a mostrar dado falso.** O globo ficou com menos camadas do que planejei, mas tudo o que aparece é real.",
          "**Teste o build de produção num navegador com GPU.** Minificação pode quebrar o que funciona em desenvolvimento.",
        ],
      },
    ],
  },
  {
    slug: "oracle-vps-free-tier",
    title: "Como a Oracle \"comeu\" minha VPS de graça",
    date: "2026-09-20",
    tags: ["Oracle Cloud", "DevOps", "Infra", "LLM"],
    excerpt:
      "Uma mensagem simples — \"a vps caiu\" — virou uma investigação de várias horas: escassez global de capacidade ARM, migração pra outra região, reconstrução de um pipeline do zero e troca de um LLM local por uma API gratuita.",
    blocks: [
      {
        type: "paragraph",
        text:
          "Esse é o relato técnico (mas sem enrolação) de um incidente que começou com \"a vps caiu\" e virou uma tarde inteira de detetive de infraestrutura: escassez global de capacidade em nuvem, migração cross-region, um pipeline de dados reconstruído do zero e a troca de um LLM local por uma API externa gratuita. Se você roda algo em produção no Always Free tier da Oracle Cloud (ARM Ampere A1), guarda esse post.",
      },
      { type: "heading", level: 2, text: "TL;DR" },
      {
        type: "list",
        items: [
          "Uma VM Always Free (ARM Ampere A1) na Oracle Cloud foi **reclamada automaticamente por ociosidade** — o compute sumiu da conta, mas o **boot volume sobreviveu**.",
          "Tentar recriar a instância no mesmo lugar esbarrou em **\"Out of host capacity\"** — um problema crônico e bem documentado pela comunidade pra ARM free tier em regiões populares (`us-ashburn-1`).",
          "A saída dentro do free tier foi **criar uma segunda conta em outra região** (Frankfurt) — lá a capacidade ARM estava livre na hora.",
          "Como os dados \"presos\" na conta antiga dependiam de artefatos publicados externamente (GitHub Releases), foi possível **reconstruir o stack inteiro do zero** na conta nova — inclusive uma feature de IA que antes dependia de um LLM local (Ollama), trocado por uma API externa gratuita (OpenRouter).",
          "Pra evitar que a *nova* instância sofra o mesmo destino, configurei um **monitor de uptime externo** batendo no serviço a cada 5 minutos — gera carga real, não é só ping vazio.",
        ],
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "1. O incidente: \"a vps caiu\"" },
      {
        type: "paragraph",
        text:
          "Tudo começou com uma VPS Oracle Cloud (ARM Ampere A1, Ubuntu 24.04) rodando havia meses: Coolify gerenciando um n8n, Directus, Chatwoot, Evolution API, Typebot, Open WebUI e um Neo4j — a pilha inteira de uma automação pessoal. De repente, SSH parou de responder. Nem ping.",
      },
      {
        type: "paragraph",
        text:
          "A primeira suspeita nunca deveria ser \"a nuvem caiu\" — geralmente é configuração, IP errado ou firewall. Então o primeiro passo foi diagnóstico, não pânico:",
      },
      {
        type: "code",
        language: "bash",
        code:
          "ping -c 4 <ip-da-vps>          # timeout total\nnc -zv -w 5 <ip-da-vps> 22      # timeout\nnc -zv -w 5 <ip-da-vps> 443     # timeout",
      },
      {
        type: "paragraph",
        text:
          "Timeout em **todas** as portas, incluindo ICMP, é um sinal forte de que o problema não é um serviço específico — é a máquina inteira, ou a rede em volta dela.",
      },
      { type: "heading", level: 2, text: "2. Diagnosticando sem acesso à VM: a OCI CLI" },
      {
        type: "paragraph",
        text:
          "Sem SSH, a única forma de investigar é pela API da nuvem. Instalei a OCI CLI localmente e configurei uma API Key (gerada em *User Settings → API Keys* no console — nunca a senha da conta):",
      },
      {
        type: "code",
        language: "bash",
        code:
          'bash -c "$(curl -L https://raw.githubusercontent.com/oracle/oci-cli/master/scripts/install/install.sh)" -- --accept-all-defaults\noci setup config   # ou configurar ~/.oci/config manualmente com o "Configuration File Preview" do console',
      },
      {
        type: "paragraph",
        text:
          "**Gotcha #1**: logo após gerar uma API Key nova, `oci iam region list` pode devolver `401 NotAuthenticated` mesmo com tudo certo — é propagação, não erro de configuração. Esperar ~1 minuto resolve.",
      },
      {
        type: "paragraph",
        text: "Com a CLI funcionando, o primeiro comando que importa depois de uma instância sumir:",
      },
      {
        type: "code",
        language: "bash",
        code: "oci compute instance list --compartment-id <tenancy-ocid> --all",
      },
      {
        type: "paragraph",
        text:
          "Resultado: **vazio**. Nem em estado `RUNNING`, nem `STOPPED`, nem sequer `TERMINATED`. A instância não existia mais — de verdade, não estava só desligada.",
      },
      { type: "heading", level: 2, text: "3. A causa: reclamação por ociosidade" },
      {
        type: "paragraph",
        text:
          "Esse é o comportamento documentado (mas pouco divulgado) da Oracle para o Always Free tier: instâncias ARM Ampere A1 com uso de CPU/rede/memória consistentemente baixo por um período (a Oracle avisa por e-mail antes) podem ser **recuperadas automaticamente** — o compute é apagado, liberando a vaga pra outro cliente.",
      },
      {
        type: "paragraph",
        text:
          "A boa notícia: block storage (boot volumes) segue uma política separada e mais generosa. Confirmei rodando:",
      },
      {
        type: "code",
        language: "bash",
        code: "oci bv boot-volume list --compartment-id <tenancy-ocid> --availability-domain <ad>",
      },
      {
        type: "paragraph",
        text:
          'E lá estava: um boot volume de 200GB, `AVAILABLE`, com a tag de sistema `"free-tier-retained": "true"`. **Todos os dados sobreviveram** — Docker volumes, configs, tudo — só a VM em si tinha sumido.',
      },
      { type: "heading", level: 2, text: "4. Tentativa 1: recriar a instância no boot volume original" },
      {
        type: "paragraph",
        text:
          "O caminho óbvio: lançar uma instância nova usando o boot volume existente como origem (não uma imagem nova):",
      },
      {
        type: "code",
        language: "bash",
        code:
          'oci compute instance launch \\\n  --compartment-id <tenancy-ocid> \\\n  --availability-domain <ad> \\\n  --shape "VM.Standard.A1.Flex" \\\n  --shape-config \'{"ocpus": 2, "memoryInGBs": 12}\' \\\n  --source-details \'{"sourceType": "bootVolume", "bootVolumeId": "<boot-vol-ocid>"}\' \\\n  --subnet-id <subnet-ocid> \\\n  --assign-public-ip true',
      },
      { type: "paragraph", text: "Resultado: `InternalError: Out of host capacity.`" },
      {
        type: "paragraph",
        text:
          "**Gotcha #2** (importante pra quem for automatizar isso): por padrão, o SDK da Oracle faz *retry automático* internamente quando recebe certos erros — isso faz cada chamada de `launch` (mesmo falhando) levar **~108 segundos**, inviabilizando qualquer script de retry rápido. A flag que resolve:",
      },
      { type: "code", language: "bash", code: "oci compute instance launch ... --no-retry" },
      {
        type: "paragraph",
        text: "Com isso, cada tentativa cai pra ~2 segundos, permitindo um loop de retry de verdade.",
      },
      { type: "heading", level: 2, text: "5. \"Out of host capacity\": o problema não é seu" },
      {
        type: "paragraph",
        text: "Esse erro é um clássico da comunidade Oracle Cloud. Pesquisando, alguns fatos relevantes:",
      },
      {
        type: "list",
        items: [
          "Regiões populares como `us-ashburn-1` (Leste dos EUA) ficam sem capacidade ARM Ampere livre por **horas a semanas** — é a região mais disputada do free tier.",
          "Regiões menos populares (Frankfurt, Singapura, Tóquio) costumam ter capacidade disponível **na hora**.",
          "Scripts de retry automático da comunidade (existem vários projetos open-source só pra isso) relatam que conseguir uma vaga pode levar **de 1 a 3 meses** de tentativas contínuas, dependendo da região.",
          "Uma região com 3 Availability Domains multiplica as chances se você rotacionar entre eles — mas isso exige ter o boot volume disponível em cada um, e o limite de armazenamento do free tier (**200GB no total**) não permite ter cópias em dois ao mesmo tempo.",
        ],
      },
      {
        type: "paragraph",
        text:
          "Montei um retry automático (usando backup/restore do boot volume pra rotacionar entre availability domains) que rodou por muitas horas, sem sucesso — confirmando a escala do problema na prática, não só na teoria.",
      },
      { type: "heading", level: 3, text: "O que eu tentei e não deu certo (documentando pra economizar seu tempo)" },
      {
        type: "list",
        items: [
          "**Extrair os dados via uma instância x86 temporária** (o shape `VM.Standard.E2.1.Micro` sempre tem capacidade livre): esbarra no limite de 200GB — o volume restaurado já ocupa a cota inteira, não sobra espaço nem pro disco mínimo da instância auxiliar.",
          '**Virar conta "Pay As You Go"** (relatos de comunidade sugerem que isso libera um pool de capacidade separado, sem custo se você ficar dentro do Always Free): o cartão foi recusado pelo banco no meio do processo. E mesmo se tivesse sido aprovado, isso não é garantia documentada oficialmente pela Oracle — é só relato de comunidade.',
        ],
      },
      { type: "heading", level: 2, text: "6. A virada: uma conta nova, em outra região" },
      {
        type: "paragraph",
        text:
          "Com o negócio parado, a decisão pragmática foi criar uma segunda conta Oracle Cloud (Always Free permite, mas atenção: a Oracle proíbe múltiplas contas Always Free pela mesma pessoa/cartão/telefone — é risco real de suspensão, avalie com cuidado) escolhendo **Frankfurt** (`eu-frankfurt-1`) como home region.",
      },
      {
        type: "paragraph",
        text:
          "Resultado: a instância ARM subiu **na primeira tentativa**, sem nenhum erro de capacidade. Confirma o padrão relatado pela comunidade sobre distribuição desigual de capacidade entre regiões.",
      },
      { type: "heading", level: 2, text: "7. Reconstruindo do zero — mas nem tudo precisava do disco antigo" },
      {
        type: "paragraph",
        text:
          "Aqui está o ponto mais importante do post: **nem todo dado \"perdido\" está realmente preso**. Alguns dos serviços que rodavam na VPS antiga restauravam o próprio estado a partir de **artefatos publicados externamente** (GitHub Releases), não do disco local:",
      },
      {
        type: "code",
        language: "python",
        code:
          '# padrão usado: checkpoint/dataset publicado como GitHub Release,\n# baixado e restaurado em qualquer máquina nova\nr = requests.get(f"{API}/repos/{REPO}/releases/tags/{TAG}", headers=_headers())\n# ...\ncom tarfile.open(tar_path) as tar:\n    tar.extractall(...)',
      },
      {
        type: "paragraph",
        text:
          "Isso significou que um pipeline de ETL inteiro (rodando 24/7, cron jobs incluídos) e um dashboard público com **351 mil registros** puderam ser recriados do zero na conta nova em minutos, sem depender da Oracle liberar capacidade na conta antiga.",
      },
      {
        type: "paragraph",
        text:
          "**Lição de arquitetura**: se seu sistema tem estado importante, pergunte-se — esse estado sobrevive se a VM inteira sumir amanhã? Publicar checkpoints/datasets como artefatos versionados (Release do GitHub, objeto em bucket, etc.) é muito mais resiliente do que confiar só no disco de uma única VM.",
      },
      { type: "heading", level: 2, text: "8. Trocando um LLM local por uma API gratuita externa" },
      {
        type: "paragraph",
        text:
          "Um dos serviços mais divertidos de recriar foi um gerador de **dossiê de due diligence via IA** — cruza dados de Postgres + grafo Neo4j + um modelo preditivo (score de risco), e usa um LLM pra redigir o parecer final. Na VPS antiga isso rodava via **n8n orquestrando uma chamada pro Ollama local** (`llama3.1:8b`).",
      },
      {
        type: "paragraph",
        text:
          "Como n8n e Ollama também estavam presos na conta antiga, a solução foi **cortar a orquestração via n8n e chamar um LLM externo direto do backend**:",
      },
      {
        type: "code",
        language: "python",
        code:
          'resp = requests.post(\n    "https://openrouter.ai/api/v1/chat/completions",\n    headers={"Authorization": f"Bearer {OPENROUTER_API_KEY}"},\n    json={"model": OPENROUTER_MODEL, "messages": [...], "stream": False},\n    timeout=120,\n)',
      },
      {
        type: "paragraph",
        text:
          "**Gotcha #3**: modelos `:free` do OpenRouter têm um pool compartilhado que também sofre de \"capacidade cheia\" — o mesmo problema da Oracle, só que em escala de minutos, não meses. Um modelo pode devolver `429 rate-limited upstream` mesmo com a key correta. A saída: ter uma lista de 2-3 modelos free alternativos e trocar quando um estiver saturado (a lista muda com o tempo — sempre confira `GET /api/v1/models` antes de fixar um nome de modelo no código).",
      },
      {
        type: "paragraph",
        text:
          "**Gotcha #4**: modelos de \"raciocínio\" (reasoning models) devolvem um campo `reasoning` gigante além do `content` final — não é erro, é o chain-of-thought interno. Extraia só `choices[0].message.content`.",
      },
      { type: "heading", level: 2, text: "9. Cloudflare + servidor sem certificado válido = erro 521" },
      {
        type: "paragraph",
        text:
          "Ao reapontar o DNS pro novo servidor, o site voltava com `521 - Web server is down` mesmo com o Nginx respondendo normalmente na porta 80. Causa: o modo de proxy do Cloudflare (nuvem laranja) tenta alcançar a origem também via **HTTPS na porta 443** dependendo do modo de SSL/TLS configurado na zona — e o servidor novo só tinha HTTP.",
      },
      {
        type: "paragraph",
        text:
          'Fix rápido (suficiente pro modo "Full", que não valida a cadeia do certificado, só exige que a porta responda TLS):',
      },
      {
        type: "code",
        language: "bash",
        code:
          'sudo openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \\\n  -keyout /etc/ssl/private/selfsigned.key \\\n  -out /etc/ssl/certs/selfsigned.crt \\\n  -subj "/CN=seu-dominio.com"\n# + bloco server { listen 443 ssl; ... } no Nginx',
      },
      { type: "heading", level: 2, text: "10. Prevenindo que a história se repita" },
      {
        type: "paragraph",
        text:
          "Como tudo começou com uma instância marcada como \"ociosa\", a última peça foi garantir que a VPS **nova** não caia na mesma armadilha. A tática (a mesma lógica de scripts de \"keepalive\" que muita gente já usa pra evitar auto-pause de bancos free tier, tipo Supabase):",
      },
      {
        type: "paragraph",
        text:
          "Configurar um **monitor de uptime externo** (UptimeRobot, cron-job.org, etc.) batendo num endpoint real da API a cada 5 minutos. A diferença pra um \"ping vazio\": isso força o processo a acordar, consultar banco, responder — **carga real de CPU e rede**, exatamente as métricas que a Oracle audita pra decidir o que é \"ocioso\". E de brinde, você ganha alerta de verdade se o serviço cair.",
      },
      { type: "hr" },
      { type: "heading", level: 2, text: "Principais lições" },
      {
        type: "list",
        ordered: true,
        items: [
          "**Diagnostique pela API antes de assumir o pior** — `ping`/`SSH` falhando não significa dado perdido; confira o estado real dos recursos (volumes, backups) antes de entrar em pânico.",
          "**Free tier tem letras miúdas** — reclamação por ociosidade é real e a Oracle avisa por e-mail antes; não ignore esses avisos.",
          '**"Out of host capacity" não é bug seu** — é escassez real, documentada pela comunidade, e a distribuição entre regiões é bem desigual.',
          "**Arquitete pra sobreviver à perda da VM** — se dados críticos só existem no disco de uma única máquina, você está a um evento de distância de um problema como esse. Publicar snapshots/checkpoints externos é barato e salva o dia.",
          '**APIs gratuitas de LLM têm o mesmo problema de "capacidade cheia" que clouds de compute** — tenha sempre um plano B de modelo.',
          "**Cloudflare + origem sem HTTPS = 521** — se for usar proxy laranja, a origem precisa responder TLS na 443 também.",
          '**Monitoramento de uptime não é só sobre alerta** — pode ser, de fato, a diferença entre uma instância free tier considerada "em uso" ou "ociosa".',
        ],
      },
    ],
  },
];
