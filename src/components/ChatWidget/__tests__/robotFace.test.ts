import { describe, expect, it } from 'vitest';
import { blinkOpenness, faceFrame, mouthBars } from '../robotFace';

describe('robotFace', () => {
  it('pisca rápido no começo de cada ciclo e fica de olho aberto no resto', () => {
    expect(blinkOpenness(0.08)).toBeLessThan(0.2);
    expect(blinkOpenness(1)).toBe(1);
    expect(blinkOpenness(4.2 + 0.08)).toBeLessThan(0.2);
  });

  it('cada estado tem a sua boca', () => {
    const look = { x: 0, y: 0 };
    expect(faceFrame('idle', 1, 0, look).mouth).toBe('smile');
    expect(faceFrame('listening', 1, 0, look).mouth).toBe('o');
    expect(faceFrame('thinking', 1, 0, look).mouth).toBe('dots');
    expect(faceFrame('speaking', 1, 0.7, look)).toMatchObject({ mouth: 'bars', mouthOpen: 0.7 });
  });

  it('em repouso segue o ponteiro, limitado ao visor; pensando olha para cima', () => {
    expect(faceFrame('idle', 1, 0, { x: 3, y: -0.5 })).toMatchObject({ lookX: 1, lookY: -0.5 });
    expect(faceFrame('thinking', 1, 0, { x: 3, y: 3 }).lookY).toBeLessThan(0);
  });

  it('a boca falando segue o espectro, mais alta no centro', () => {
    const flat = new Uint8Array(32).fill(255);
    const bars = mouthBars(flat, 7);
    expect(bars).toHaveLength(7);
    expect(bars[3]).toBe(1);
    expect(bars[0]).toBeLessThan(bars[3]);
    expect(mouthBars(new Uint8Array(32), 7).every((b) => b === 0)).toBe(true);
  });
});
