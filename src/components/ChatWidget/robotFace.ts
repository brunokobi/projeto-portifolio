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
