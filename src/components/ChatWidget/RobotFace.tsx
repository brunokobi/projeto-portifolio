import { useEffect, useRef, useState } from 'react';
import { getPiperAnalyser } from '../../utils/piperTts';
import {
  REACTION_MS,
  faceFrame,
  mouthBars,
  reactionAfterTickle,
  tickleMood,
  tickleShake,
  ufoProgress,
  type JarvisState,
  type Reaction,
  type TickleMood,
} from './robotFace';
import type { WeatherMood } from './weatherMood';

const GREEN = '66, 201, 32';
const BAR_COUNT = 7;
// Sem reação nenhuma, o disco voador passa sozinho de vez em quando com o JARVIS parado.
const IDLE_UFO_MIN_MS = 60_000;
const IDLE_UFO_EXTRA_MS = 60_000;
const RAIN_DROPS = 9;
const SNOW_FLAKES = 7;
// Calor: uma gota de suor escorre a cada SWEAT_PERIOD s. Frio: um arrepio a cada SHIVER_PERIOD s.
const SWEAT_PERIOD = 6;
const SHIVER_PERIOD = 7;
const STORM_FLASH_PERIOD = 5.5;

/** Posição (0..1) da partícula `i` caindo, para chuva e neve. */
function fall(t: number, i: number, speed: number): number {
  return (t * speed + i * 0.618) % 1;
}

export interface FaceReaction {
  type: Reaction;
  id: number;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function heart(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.55);
  ctx.bezierCurveTo(cx - s * 1.1, cy - s * 0.1, cx - s * 0.55, cy - s * 0.95, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.55, cy - s * 0.95, cx + s * 1.1, cy - s * 0.1, cx, cy + s * 0.55);
  ctx.fill();
}

function spiral(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rot: number) {
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 5; a += 0.2) {
    const rr = (a / (Math.PI * 5)) * r;
    const x = cx + Math.cos(a + rot) * rr;
    const y = cy + Math.sin(a + rot) * rr;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function ufo(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, beam: boolean) {
  if (beam) {
    ctx.fillStyle = `rgba(${GREEN}, 0.18)`;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.4, y + s * 0.2);
    ctx.lineTo(x + s * 0.4, y + s * 0.2);
    ctx.lineTo(x + s * 0.9, y + s * 2.2);
    ctx.lineTo(x - s * 0.9, y + s * 2.2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(200, 255, 190, 0.9)';
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.18, s * 0.38, s * 0.3, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = `rgba(${GREEN}, 1)`;
  ctx.beginPath();
  ctx.ellipse(x, y, s, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Rosto do JARVIS: visor retangular com dois olhos, boca e antena. Os olhos piscam e seguem o
// ponteiro; a boca vira sorriso, "o" ouvindo, reticências pensando e equalizador falando, com o
// espectro real do Piper (ou animado, com a voz do navegador, que não expõe o sinal).
// Reações curtas (piscadinha, coração, choro, furacão, disco voador) entram por cima do estado,
// e `sleeping` fecha os olhos com "Zz" até alguém mexer. Com o mouse em cima, ri de cócegas e,
// quando o mouse sai, solta um coração.
export function RobotFace({
  state,
  size = 56,
  reaction = null,
  sleeping = false,
  weather = null,
}: {
  state: JarvisState;
  size?: number;
  reaction?: FaceReaction | null;
  sleeping?: boolean;
  weather?: WeatherMood | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  const sleepingRef = useRef(sleeping);
  const weatherRef = useRef(weather);
  const reactionRef = useRef<{ type: Reaction; start: number } | null>(null);
  const tickleRef = useRef<number | null>(null);
  const tickleStartsRef = useRef<number[]>([]);
  const moodRef = useRef<TickleMood | null>(null);
  const [tickled, setTickled] = useState<TickleMood | null>(null);
  const width = Math.round(size * 1.3);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    sleepingRef.current = sleeping;
  }, [sleeping]);

  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);

  useEffect(() => {
    if (reaction) reactionRef.current = { type: reaction.type, start: performance.now() };
  }, [reaction]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const W = width;
    const H = size;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const look = { x: 0, y: 0 };
    const smoothLook = { x: 0, y: 0 };
    const bars = new Array(BAR_COUNT).fill(0);
    let spectrum = new Uint8Array(0);
    let frame = 0;
    let raf = 0;
    let nextIdleUfo = performance.now() + IDLE_UFO_MIN_MS + Math.random() * IDLE_UFO_EXTRA_MS;

    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      look.x = (e.clientX - (r.left + r.width / 2)) / 300;
      look.y = (e.clientY - (r.top + r.height / 2)) / 300;
    };
    if (!reduceMotion) window.addEventListener('pointermove', onPointer);

    const headTop = H * 0.16;
    const head = { x: 2, y: headTop, w: W - 4, h: H - headTop - 2 };
    const eyeXs = [W * 0.34, W * 0.66];

    const draw = () => {
      const now = performance.now();
      const s = stateRef.current;
      const asleep = sleepingRef.current && s === 'idle';
      const active = s !== 'idle';
      const t = reduceMotion ? 1 : frame / 60;

      if (!reduceMotion && s === 'idle' && !asleep && !reactionRef.current && now > nextIdleUfo) {
        reactionRef.current = { type: 'ufo', start: now };
        nextIdleUfo = now + IDLE_UFO_MIN_MS + Math.random() * IDLE_UFO_EXTRA_MS;
      }
      const r = reactionRef.current;
      const elapsed = r ? now - r.start : 0;
      if (r && elapsed > REACTION_MS[r.type]) reactionRef.current = null;
      const rx = asleep ? null : reactionRef.current?.type ?? null;
      const hoverStart = tickleRef.current;
      const mood = hoverStart === null ? null : tickleMood(tickleStartsRef.current, now, now - hoverStart);
      if (mood !== moodRef.current) {
        moodRef.current = mood;
        setTickled(mood);
      }
      const laughing = mood === 'laugh';
      const angry = mood === 'angry' || rx === 'angry';
      const wx = weatherRef.current;

      const analyser = s === 'speaking' ? getPiperAnalyser() : null;
      let level = 0;
      if (analyser) {
        if (spectrum.length !== analyser.frequencyBinCount) spectrum = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(spectrum);
        const target = mouthBars(spectrum, BAR_COUNT);
        for (let i = 0; i < BAR_COUNT; i++) bars[i] += (target[i] - bars[i]) * 0.35;
        level = bars.reduce((a, b) => a + b, 0) / BAR_COUNT;
      } else if (s === 'speaking') {
        for (let i = 0; i < BAR_COUNT; i++) bars[i] += ((reduceMotion ? 0.5 : 0.25 + Math.random() * 0.75) - bars[i]) * 0.3;
        level = 0.6;
      } else {
        for (let i = 0; i < BAR_COUNT; i++) bars[i] *= 0.8;
      }

      const f = faceFrame(s, t, level, look);
      const lookTarget = rx === 'ufo' ? { x: ufoProgress(elapsed) * 2 - 1, y: -0.8 } : { x: f.lookX, y: f.lookY };
      smoothLook.x += (lookTarget.x - smoothLook.x) * 0.15;
      smoothLook.y += (lookTarget.y - smoothLook.y) * 0.15;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (mood) {
        const sh = tickleShake(t, reduceMotion);
        const k = angry ? 1.8 : 1;
        ctx.translate(sh.x * k, sh.y * k);
      } else if (wx === 'cold' && !asleep && !reduceMotion && t % SHIVER_PERIOD < 0.6) {
        ctx.translate(Math.sin(t * 90) * 0.9, 0);
      }
      ctx.shadowBlur = 0;

      // Antena
      const ax = W / 2;
      ctx.strokeStyle = `rgba(${GREEN}, ${asleep ? 0.35 : 0.7})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ax, headTop);
      ctx.lineTo(ax, H * 0.06);
      ctx.stroke();
      const tip = asleep ? 0.25 : active ? 0.55 + 0.45 * Math.sin(t * 6) : 0.5;
      ctx.fillStyle = `rgba(${GREEN}, ${tip})`;
      ctx.shadowColor = `rgba(${GREEN}, 0.9)`;
      ctx.shadowBlur = active ? 8 : 3;
      ctx.beginPath();
      ctx.arc(ax, H * 0.06, Math.max(2, H * 0.045), 0, Math.PI * 2);
      ctx.fill();
      if (angry) {
        // Fumacinha saindo dos dois lados da antena
        ctx.shadowBlur = 0;
        for (let k = 0; k < 2; k++) {
          const p = reduceMotion ? 0.5 : ((t * 1.2 + k * 0.5) % 1);
          ctx.fillStyle = `rgba(220, 220, 220, ${0.6 * (1 - p)})`;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(ax + side * (W * 0.08 + p * W * 0.1), H * 0.1 - p * H * 0.06, H * 0.03 + p * H * 0.03, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Cabeça e visor
      ctx.shadowBlur = active ? 10 : 4;
      ctx.fillStyle = '#060b06';
      roundRect(ctx, head.x, head.y, head.w, head.h, H * 0.22);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(${GREEN}, ${asleep ? 0.35 : active ? 0.9 : 0.55})`;
      ctx.lineWidth = 1.5;
      roundRect(ctx, head.x, head.y, head.w, head.h, H * 0.22);
      ctx.stroke();
      ctx.fillStyle = `rgba(${GREEN}, 0.05)`;
      for (let y = head.y + 3; y < head.y + head.h - 2; y += 3) ctx.fillRect(head.x + 3, y, head.w - 6, 1);

      ctx.save();
      roundRect(ctx, head.x, head.y, head.w, head.h, H * 0.22);
      ctx.clip();

      // Tempo lá fora, ao fundo do visor
      if (wx === 'rain' || wx === 'storm') {
        if (wx === 'storm' && !reduceMotion && t % STORM_FLASH_PERIOD < 0.12) {
          ctx.fillStyle = 'rgba(220, 235, 255, 0.16)';
          ctx.fillRect(head.x, head.y, head.w, head.h);
        }
        ctx.strokeStyle = 'rgba(120, 190, 255, 0.75)';
        ctx.lineWidth = Math.max(1, H * 0.016);
        ctx.lineCap = 'round';
        const drops = wx === 'storm' ? RAIN_DROPS + 4 : RAIN_DROPS;
        for (let i = 0; i < drops; i++) {
          const x = head.x + ((i + 0.5) / drops) * head.w;
          const y = head.y + fall(t, i, 0.9) * (head.h + H * 0.1) - H * 0.05;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - H * 0.025, y + H * 0.1);
          ctx.stroke();
        }
      } else if (wx === 'cold') {
        // Geada nos cantos do visor
        ctx.strokeStyle = 'rgba(200, 230, 255, 0.6)';
        ctx.lineWidth = 1;
        const corners: [number, number, number, number][] = [
          [head.x, head.y, 1, 1],
          [head.x + head.w, head.y, -1, 1],
          [head.x, head.y + head.h, 1, -1],
          [head.x + head.w, head.y + head.h, -1, -1],
        ];
        for (const [cx0, cy0, dx, dy] of corners) {
          for (let k = 0; k < 3; k++) {
            const a = (k + 1) * (Math.PI / 8);
            const len = H * (0.14 - k * 0.025);
            ctx.beginPath();
            ctx.moveTo(cx0 + dx * H * 0.03, cy0 + dy * H * 0.03);
            ctx.lineTo(cx0 + dx * (H * 0.03 + Math.cos(a) * len), cy0 + dy * (H * 0.03 + Math.sin(a) * len));
            ctx.stroke();
          }
        }
      } else if (wx === 'snow') {
        ctx.fillStyle = 'rgba(235, 245, 255, 0.85)';
        for (let i = 0; i < SNOW_FLAKES; i++) {
          const p = fall(t, i, 0.18);
          const x = head.x + ((i + 0.5) / SNOW_FLAKES) * head.w + Math.sin(t * 1.3 + i) * W * 0.02;
          ctx.beginPath();
          ctx.arc(x, head.y + p * head.h, Math.max(1.2, H * 0.026), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Disco voador cruzando o alto do visor
      if (rx === 'ufo') {
        const p = reduceMotion ? 0.5 : ufoProgress(elapsed);
        const ux = head.x - W * 0.1 + p * (head.w + W * 0.2);
        const uy = head.y + head.h * 0.17 + Math.sin(p * Math.PI * 4) * H * 0.02;
        ctx.shadowColor = `rgba(${GREEN}, 0.9)`;
        ctx.shadowBlur = 6;
        ufo(ctx, ux, uy, W * 0.07, p > 0.35 && p < 0.65);
        ctx.shadowBlur = 0;
      }

      // Olhos
      const eyeW = W * 0.13 * f.eyeScale;
      const eyeH = Math.max(1.5, H * 0.24 * f.eyeScale * f.eyeOpen);
      const eyeY = head.y + head.h * 0.4 + smoothLook.y * H * 0.06;
      ctx.fillStyle = `rgba(${GREEN}, 1)`;
      ctx.strokeStyle = `rgba(${GREEN}, 1)`;
      ctx.shadowColor = `rgba(${GREEN}, 0.9)`;
      ctx.shadowBlur = 8;
      ctx.lineCap = 'round';
      eyeXs.forEach((cx, idx) => {
        const ex = cx + smoothLook.x * W * 0.05;
        if (angry) {
          // Bravo: olho vermelho achatado e sobrancelha descendo para o centro
          const inner = idx === 0 ? 1 : -1;
          ctx.fillStyle = 'rgba(255, 70, 50, 1)';
          ctx.strokeStyle = 'rgba(255, 70, 50, 1)';
          ctx.shadowColor = 'rgba(255, 70, 50, 0.9)';
          roundRect(ctx, cx - eyeW * 0.45, eyeY - eyeH * 0.15, eyeW * 0.9, eyeH * 0.5, eyeW * 0.3);
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cx - inner * eyeW * 0.7, eyeY - eyeH * 0.6);
          ctx.lineTo(cx + inner * eyeW * 0.55, eyeY - eyeH * 0.22);
          ctx.stroke();
          ctx.fillStyle = `rgba(${GREEN}, 1)`;
          ctx.strokeStyle = `rgba(${GREEN}, 1)`;
          ctx.shadowColor = `rgba(${GREEN}, 0.9)`;
        } else if (laughing) {
          // Olhos apertados de riso: ">" e "<"
          const dir = idx === 0 ? 1 : -1;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx - dir * eyeW * 0.5, eyeY - H * 0.07);
          ctx.lineTo(cx + dir * eyeW * 0.5, eyeY);
          ctx.lineTo(cx - dir * eyeW * 0.5, eyeY + H * 0.07);
          ctx.stroke();
        } else if (asleep) {
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - eyeW * 0.6, eyeY + 2);
          ctx.quadraticCurveTo(cx, eyeY + H * 0.06, cx + eyeW * 0.6, eyeY + 2);
          ctx.stroke();
        } else if (rx === 'heart') {
          const pulse = reduceMotion ? 1 : 1 + 0.12 * Math.sin(t * 9);
          ctx.fillStyle = 'rgba(255, 90, 120, 1)';
          ctx.shadowColor = 'rgba(255, 90, 120, 0.9)';
          heart(ctx, cx, eyeY, W * 0.11 * pulse);
          ctx.fillStyle = `rgba(${GREEN}, 1)`;
          ctx.shadowColor = `rgba(${GREEN}, 0.9)`;
        } else if (rx === 'wink' && idx === 1) {
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx - eyeW * 0.6, eyeY + 1);
          ctx.quadraticCurveTo(cx, eyeY - H * 0.07, cx + eyeW * 0.6, eyeY + 1);
          ctx.stroke();
        } else if (rx === 'hurricane') {
          ctx.lineWidth = 1.6;
          spiral(ctx, cx, eyeY, W * 0.075, reduceMotion ? 0 : -t * 6);
        } else if (rx === 'cry') {
          // Olho menor com a sobrancelha caída para fora: cara de tristeza
          const outer = idx === 0 ? -1 : 1;
          roundRect(ctx, cx - eyeW * 0.4, eyeY - eyeH * 0.3, eyeW * 0.8, eyeH * 0.7, eyeW * 0.4);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - outer * eyeW * 0.45, eyeY - eyeH * 0.62);
          ctx.lineTo(cx + outer * eyeW * 0.75, eyeY - eyeH * 0.38);
          ctx.stroke();
          if (idx === 0) {
            const fall = reduceMotion ? 0.3 : ((elapsed / 1100) % 1);
            ctx.fillStyle = 'rgba(120, 200, 255, 0.95)';
            ctx.shadowColor = 'rgba(120, 200, 255, 0.9)';
            const tx = cx - eyeW * 0.15;
            const ty = eyeY + eyeH * 0.35 + fall * head.h * 0.35;
            ctx.beginPath();
            ctx.moveTo(tx, ty - H * 0.07);
            ctx.quadraticCurveTo(tx + H * 0.05, ty + H * 0.01, tx, ty + H * 0.045);
            ctx.quadraticCurveTo(tx - H * 0.05, ty + H * 0.01, tx, ty - H * 0.07);
            ctx.fill();
            ctx.fillStyle = `rgba(${GREEN}, 1)`;
            ctx.shadowColor = `rgba(${GREEN}, 0.9)`;
          }
        } else {
          roundRect(ctx, ex - eyeW / 2, eyeY - eyeH / 2, eyeW, eyeH, Math.min(eyeW, eyeH) / 2);
          ctx.fill();
          if (eyeH > eyeW) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'rgba(230, 255, 220, 0.85)';
            ctx.beginPath();
            ctx.arc(ex - eyeW * 0.18, eyeY - eyeH * 0.22, eyeW * 0.16, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(${GREEN}, 1)`;
            ctx.shadowBlur = 8;
          }
        }
      });

      // Boca
      const my = head.y + head.h * 0.76;
      const mw = W * 0.24;
      ctx.shadowBlur = 6;
      ctx.strokeStyle = `rgba(${GREEN}, 0.95)`;
      ctx.lineWidth = 2;
      const mouth = asleep ? 'sleep' : f.mouth === 'bars' ? 'bars' : angry ? 'zigzag' : laughing ? 'laugh' : rx === 'cry' ? 'frown' : rx === 'heart' || rx === 'wink' ? 'smile' : f.mouth;
      if (mouth === 'smile') {
        ctx.beginPath();
        ctx.moveTo(W / 2 - mw / 2, my - 1);
        ctx.quadraticCurveTo(W / 2, my + H * 0.08, W / 2 + mw / 2, my - 1);
        ctx.stroke();
      } else if (mouth === 'zigzag') {
        ctx.strokeStyle = 'rgba(255, 70, 50, 0.95)';
        ctx.shadowColor = 'rgba(255, 70, 50, 0.9)';
        ctx.beginPath();
        const steps = 6;
        for (let k = 0; k <= steps; k++) {
          const x = W / 2 - mw / 2.4 + (k / steps) * (mw / 1.2);
          const y = my + (k % 2 === 0 ? -H * 0.025 : H * 0.025);
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.strokeStyle = `rgba(${GREEN}, 0.95)`;
        ctx.shadowColor = `rgba(${GREEN}, 0.9)`;
      } else if (mouth === 'laugh') {
        ctx.fillStyle = `rgba(${GREEN}, 1)`;
        ctx.beginPath();
        ctx.moveTo(W / 2 - mw / 2, my - H * 0.03);
        ctx.quadraticCurveTo(W / 2, my + H * 0.16, W / 2 + mw / 2, my - H * 0.03);
        ctx.closePath();
        ctx.fill();
      } else if (mouth === 'frown') {
        ctx.beginPath();
        ctx.moveTo(W / 2 - mw / 2.5, my + 2);
        ctx.quadraticCurveTo(W / 2, my - H * 0.06, W / 2 + mw / 2.5, my + 2);
        ctx.stroke();
      } else if (mouth === 'sleep') {
        ctx.beginPath();
        ctx.moveTo(W / 2 - mw / 5, my);
        ctx.lineTo(W / 2 + mw / 5, my);
        ctx.stroke();
      } else if (mouth === 'o') {
        const rr = H * 0.05 * (0.7 + f.mouthOpen);
        ctx.beginPath();
        ctx.ellipse(W / 2, my, rr, rr * 0.9, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (mouth === 'dots') {
        for (let k = 0; k < 3; k++) {
          const on = reduceMotion ? 0.9 : 0.45 + 0.55 * Math.max(0, Math.sin(t * 5 - k * 0.9));
          ctx.fillStyle = `rgba(${GREEN}, ${on})`;
          ctx.beginPath();
          ctx.arc(W / 2 + (k - 1) * W * 0.07, my, Math.max(1.8, H * 0.035), 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const gap = mw / BAR_COUNT;
        ctx.fillStyle = `rgba(${GREEN}, 1)`;
        for (let i = 0; i < BAR_COUNT; i++) {
          const h = Math.max(1.5, bars[i] * H * 0.2);
          ctx.fillRect(W / 2 - mw / 2 + i * gap + gap * 0.2, my - h / 2, gap * 0.6, h);
        }
      }

      // Coração subindo do rosto durante a reação de coração
      if (rx === 'heart') {
        const p = reduceMotion ? 0.5 : Math.min(1, elapsed / REACTION_MS.heart);
        ctx.fillStyle = `rgba(255, 90, 120, ${1 - p * 0.8})`;
        ctx.shadowColor = 'rgba(255, 90, 120, 0.9)';
        ctx.shadowBlur = 6;
        heart(ctx, W / 2 + Math.sin(p * Math.PI * 3) * W * 0.04, my - p * head.h * 0.65, W * 0.05 * (0.8 + p * 0.5));
      }

      // Calor: bochechas coradas e uma gota de suor escorrendo pela lateral do visor
      if (wx === 'hot' && !asleep && !angry) {
        ctx.fillStyle = 'rgba(255, 80, 90, 0.5)';
        ctx.shadowBlur = 0;
        for (const cx of eyeXs) {
          ctx.beginPath();
          ctx.ellipse(cx, head.y + head.h * 0.66, W * 0.06, H * 0.035, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        const p = reduceMotion ? 0.4 : (t % SWEAT_PERIOD) / (SWEAT_PERIOD * 0.45);
        if (p <= 1) {
          const sx = head.x + head.w * 0.86;
          const sy = head.y + head.h * (0.18 + p * 0.4);
          const sr = H * 0.055;
          ctx.fillStyle = `rgba(140, 200, 255, ${0.9 - p * 0.5})`;
          ctx.shadowColor = 'rgba(140, 200, 255, 0.8)';
          ctx.shadowBlur = 4;
          ctx.beginPath();
          ctx.moveTo(sx, sy - sr * 1.8);
          ctx.quadraticCurveTo(sx + sr, sy - sr * 0.2, sx, sy + sr);
          ctx.quadraticCurveTo(sx - sr, sy - sr * 0.2, sx, sy - sr * 1.8);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      // "Zz" subindo no canto do visor
      if (asleep) {
        ctx.shadowBlur = 4;
        ctx.font = `bold ${Math.round(H * 0.16)}px monospace`;
        for (let k = 0; k < 2; k++) {
          const p = reduceMotion ? 0.5 : ((t * 0.5 + k * 0.5) % 1);
          ctx.fillStyle = `rgba(${GREEN}, ${0.9 * (1 - p)})`;
          ctx.fillText('z', head.x + head.w * 0.78 + p * W * 0.05, head.y + head.h * 0.5 - p * head.h * 0.35);
        }
      }
      ctx.restore();
      ctx.shadowBlur = 0;

      frame++;
      raf = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
    };
  }, [size, width]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-state={state}
      data-reaction={reaction?.type ?? ''}
      data-sleeping={sleeping ? 'true' : 'false'}
      data-tickled={tickled ?? 'false'}
      data-weather={weather ?? ''}
      onPointerEnter={() => {
        const now = performance.now();
        tickleRef.current = now;
        tickleStartsRef.current = [...tickleStartsRef.current.filter((x) => now - x <= 60_000), now];
        const mood = tickleMood(tickleStartsRef.current, now, 0);
        moodRef.current = mood;
        setTickled(mood);
      }}
      onPointerLeave={() => {
        const start = tickleRef.current;
        const mood = moodRef.current ?? 'laugh';
        tickleRef.current = null;
        moodRef.current = null;
        setTickled(null);
        const after = start === null ? null : reactionAfterTickle(performance.now() - start, mood);
        if (after) reactionRef.current = { type: after, start: performance.now() };
        if (mood === 'angry') tickleStartsRef.current = [];
      }}
      style={{
        width,
        height: size,
        flexShrink: 0,
        cursor: 'pointer',
        filter: state === 'idle' ? 'none' : `drop-shadow(0 0 6px rgba(${GREEN}, 0.5))`,
      }}
    />
  );
}

/** Versão estática e pequena do rosto, usada como avatar nas mensagens do JARVIS. */
export function RobotAvatar({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label="JARVIS" style={{ flexShrink: 0 }}>
      <line x1="16" y1="3" x2="16" y2="8" stroke="#42c920" strokeWidth="1.5" />
      <circle cx="16" cy="3" r="2" fill="#42c920" />
      <rect x="2.5" y="8" width="27" height="21" rx="7" fill="#060b06" stroke="#42c920" strokeWidth="1.5" />
      <rect x="9" y="13" width="4" height="6" rx="2" fill="#42c920" />
      <rect x="19" y="13" width="4" height="6" rx="2" fill="#42c920" />
      <path d="M11.5 23 Q16 26.5 20.5 23" fill="none" stroke="#42c920" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
