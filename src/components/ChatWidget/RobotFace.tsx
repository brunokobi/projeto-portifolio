import { useEffect, useRef } from 'react';
import { getPiperAnalyser } from '../../utils/piperTts';
import { faceFrame, mouthBars, type JarvisState } from './robotFace';

const GREEN = '66, 201, 32';
const BAR_COUNT = 7;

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

// Rosto do JARVIS: visor retangular com dois olhos, boca e antena. Os olhos piscam e seguem o
// ponteiro; a boca vira sorriso, "o" ouvindo, reticências pensando e equalizador falando, com o
// espectro real do Piper (ou animado, com a voz do navegador, que não expõe o sinal).
export function RobotFace({ state, size = 56 }: { state: JarvisState; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  const width = Math.round(size * 1.3);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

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

    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      look.x = (e.clientX - (r.left + r.width / 2)) / 300;
      look.y = (e.clientY - (r.top + r.height / 2)) / 300;
    };
    if (!reduceMotion) window.addEventListener('pointermove', onPointer);

    const headTop = H * 0.16;
    const head = { x: 2, y: headTop, w: W - 4, h: H - headTop - 2 };

    const draw = () => {
      const s = stateRef.current;
      const active = s !== 'idle';
      const t = reduceMotion ? 1 : frame / 60;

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
      smoothLook.x += (f.lookX - smoothLook.x) * 0.15;
      smoothLook.y += (f.lookY - smoothLook.y) * 0.15;

      ctx.clearRect(0, 0, W, H);
      ctx.shadowBlur = 0;

      // Antena
      const ax = W / 2;
      ctx.strokeStyle = `rgba(${GREEN}, 0.7)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ax, headTop);
      ctx.lineTo(ax, H * 0.06);
      ctx.stroke();
      const tip = active ? 0.55 + 0.45 * Math.sin(t * 6) : 0.5;
      ctx.fillStyle = `rgba(${GREEN}, ${tip})`;
      ctx.shadowColor = `rgba(${GREEN}, 0.9)`;
      ctx.shadowBlur = active ? 8 : 3;
      ctx.beginPath();
      ctx.arc(ax, H * 0.06, Math.max(2, H * 0.045), 0, Math.PI * 2);
      ctx.fill();

      // Cabeça e visor
      ctx.shadowBlur = active ? 10 : 4;
      ctx.fillStyle = '#060b06';
      roundRect(ctx, head.x, head.y, head.w, head.h, H * 0.22);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(${GREEN}, ${active ? 0.9 : 0.55})`;
      ctx.lineWidth = 1.5;
      roundRect(ctx, head.x, head.y, head.w, head.h, H * 0.22);
      ctx.stroke();

      // Linhas de varredura do visor
      ctx.fillStyle = `rgba(${GREEN}, 0.05)`;
      for (let y = head.y + 3; y < head.y + head.h - 2; y += 3) ctx.fillRect(head.x + 3, y, head.w - 6, 1);

      // Olhos
      const eyeW = W * 0.13 * f.eyeScale;
      const eyeH = Math.max(1.5, H * 0.24 * f.eyeScale * f.eyeOpen);
      const eyeY = head.y + head.h * 0.4 + smoothLook.y * H * 0.06;
      ctx.fillStyle = `rgba(${GREEN}, 1)`;
      ctx.shadowColor = `rgba(${GREEN}, 0.9)`;
      ctx.shadowBlur = 8;
      for (const cx of [W * 0.34, W * 0.66]) {
        const ex = cx + smoothLook.x * W * 0.05;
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

      // Boca
      const my = head.y + head.h * 0.76;
      const mw = W * 0.24;
      ctx.shadowBlur = 6;
      ctx.strokeStyle = `rgba(${GREEN}, 0.95)`;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      if (f.mouth === 'smile') {
        ctx.beginPath();
        ctx.moveTo(W / 2 - mw / 2, my - 1);
        ctx.quadraticCurveTo(W / 2, my + H * 0.08, W / 2 + mw / 2, my - 1);
        ctx.stroke();
      } else if (f.mouth === 'o') {
        const r = H * 0.05 * (0.7 + f.mouthOpen);
        ctx.beginPath();
        ctx.ellipse(W / 2, my, r, r * 0.9, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (f.mouth === 'dots') {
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
      style={{
        width,
        height: size,
        flexShrink: 0,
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
