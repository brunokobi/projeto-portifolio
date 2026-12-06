export type JarvisState = 'idle' | 'thinking' | 'speaking' | 'listening';

export type MouthShape = 'smile' | 'o' | 'dots' | 'bars';

export interface FaceFrame {
  eyeOpen: number; // 0 fechado, 1 aberto
  eyeScale: number;
  lookX: number; // -1 esquerda, 1 direita
  lookY: number; // -1 cima, 1 baixo
  mouth: MouthShape;
  mouthOpen: number; // 0..1
}

const BLINK_PERIOD = 4.2;
const BLINK_LENGTH = 0.16;

/** Abertura dos olhos com uma piscada curta a cada BLINK_PERIOD segundos. */
export function blinkOpenness(t: number): number {
  const phase = t % BLINK_PERIOD;
  if (phase >= BLINK_LENGTH) return 1;
  const half = BLINK_LENGTH / 2;
  return Math.max(0.08, Math.abs(phase - half) / half);
}

export const clampUnit = (v: number) => Math.max(-1, Math.min(1, v));

/** Expressão do rosto em cada estado do JARVIS. `level` é o volume da fala (0..1). */
export function faceFrame(state: JarvisState, t: number, level: number, look: { x: number; y: number }): FaceFrame {
  const blink = blinkOpenness(t);
  switch (state) {
    case 'listening':
      return { eyeOpen: blink, eyeScale: 1.15, lookX: 0, lookY: 0, mouth: 'o', mouthOpen: 0.45 + 0.2 * Math.sin(t * 4) };
    case 'thinking':
      return { eyeOpen: 1, eyeScale: 0.9, lookX: 0.6 * Math.sin(t * 1.5), lookY: -0.7, mouth: 'dots', mouthOpen: 0 };
    case 'speaking':
      return { eyeOpen: blink, eyeScale: 1, lookX: 0, lookY: 0, mouth: 'bars', mouthOpen: Math.max(0, Math.min(1, level)) };
    default:
      return { eyeOpen: blink, eyeScale: 1, lookX: clampUnit(look.x), lookY: clampUnit(look.y), mouth: 'smile', mouthOpen: 0 };
  }
}

/** Altura (0..1) de cada barra da boca a partir do espectro do áudio, mais alta no centro. */
export function mouthBars(spectrum: ArrayLike<number>, count: number): number[] {
  const out: number[] = [];
  const center = (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    const bin = 1 + Math.round(Math.abs(i - center) * 2);
    const v = (spectrum[bin] ?? 0) / 255;
    const shape = 1 - (Math.abs(i - center) / (center + 1)) * 0.5;
    out.push(Math.min(1, v * shape));
  }
  return out;
}

// ── Reações: expressões curtas por cima do estado ──────────────────────────────
export type Reaction = 'wink' | 'heart' | 'cry' | 'hurricane' | 'ufo' | 'angry';

export const REACTION_MS: Record<Reaction, number> = {
  wink: 1400,
  heart: 2600,
  cry: 3400,
  hurricane: 3200,
  ufo: 3600,
  angry: 3000,
};

/** Depois desse tempo sem ninguém mexer, o JARVIS cochila. */
export const SLEEP_AFTER_MS = 2 * 60 * 1000;

const PRAISE = /\b(obrigad[oa]|valeu|gostei|amei|adorei|muito bom|parab[eé]ns|incr[ií]vel|sensacional|show de bola|top demais|mandou bem)\b/i;
const STORM = /(furac[ãa]o|furac[õo]es|ciclone|tuf[ãa]o|tempestade tropical|hurricane|typhoon)/i;
const UFO = /(\bovnis?\b|disco voador|discos voadores|alien[ií]gena|\baliens?\b|\bufos?\b|🛸|👽)/i;
const SORRY = /(^desculpe\b|ocorreu um erro|n[ãa]o consegui (processar|responder|entender)|n[ãa]o sei responder)/i;
const PLAYFUL = /(😉|😄|😁|😂|🤣|😜|\bhaha|\bkkk)/i;

/** Reação ao que o usuário escreveu (mostrada enquanto o JARVIS pensa). */
export function reactionForQuestion(text: string): Reaction | null {
  if (PRAISE.test(text)) return 'heart';
  if (STORM.test(text)) return 'hurricane';
  if (UFO.test(text)) return 'ufo';
  return null;
}

/** Reação à resposta do JARVIS. Sem gatilho, respostas curtas às vezes ganham uma piscadinha. */
export function reactionForReply(text: string, rand: () => number = Math.random): Reaction | null {
  if (SORRY.test(text.trim())) return 'cry';
  if (STORM.test(text)) return 'hurricane';
  if (UFO.test(text)) return 'ufo';
  if (PLAYFUL.test(text)) return 'wink';
  if (text.length < 240 && rand() < 0.2) return 'wink';
  return null;
}

/** Evita a mesma reação duas vezes seguidas (menos o choro, que avisa de erro). */
export function nextReaction(candidate: Reaction | null, last: Reaction | null): Reaction | null {
  if (!candidate) return null;
  if (candidate === last && candidate !== 'cry') return null;
  return candidate;
}

/** Posição (0..1) do disco voador cruzando o visor. */
export function ufoProgress(elapsedMs: number, durationMs = REACTION_MS.ufo): number {
  return Math.max(0, Math.min(1, elapsedMs / durationMs));
}

/** Cócegas: o mouse precisa ficar um pouquinho em cima do rosto para ele soltar o coração ao sair. */
export const TICKLE_MIN_MS = 300;

/** Cócegas demais: mouse parado em cima por mais que isso... */
export const ANGRY_HOVER_MS = 4000;
/** ...ou essa quantidade de cócegas dentro da janela abaixo. */
export const ANGRY_TICKLES = 4;
export const ANGRY_WINDOW_MS = 20_000;

export type TickleMood = 'laugh' | 'angry';

/** Humor durante as cócegas. `starts` são os instantes (ms) em que o mouse entrou no rosto, incluindo o atual. */
export function tickleMood(starts: number[], now: number, hoverMs: number): TickleMood {
  if (hoverMs >= ANGRY_HOVER_MS) return 'angry';
  const recent = starts.filter((t) => now - t <= ANGRY_WINDOW_MS).length;
  return recent >= ANGRY_TICKLES ? 'angry' : 'laugh';
}

/** Ao sair: depois de rir, solta um coração; depois de ficar bravo, fica emburrado. */
export function reactionAfterTickle(hoverMs: number, mood: TickleMood = 'laugh'): Reaction | null {
  if (mood === 'angry') return 'angry';
  return hoverMs >= TICKLE_MIN_MS ? 'heart' : null;
}

/** Tremidinha do rosto rindo, em px (zero com animações reduzidas). */
export function tickleShake(t: number, reduceMotion: boolean): { x: number; y: number } {
  if (reduceMotion) return { x: 0, y: 0 };
  return { x: Math.sin(t * 47) * 1.2, y: Math.cos(t * 31) * 0.8 };
}
