import { describe, expect, it } from 'vitest';
import {
  REACTION_MS,
  blinkOpenness,
  faceFrame,
  mouthBars,
  nextReaction,
  reactionForQuestion,
  ANGRY_HOVER_MS,
  reactionAfterTickle,
  reactionForReply,
  TICKLE_MIN_MS,
  tickleMood,
  tickleShake,
  ufoProgress,
} from '../robotFace';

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

describe('reações do rosto', () => {
  it('elogio vira coração; furacão e disco voador têm olhos próprios', () => {
    expect(reactionForQuestion('Valeu, gostei muito!')).toBe('heart');
    expect(reactionForQuestion('tem algum furacão ativo agora?')).toBe('hurricane');
    expect(reactionForQuestion('o Bruno acredita em disco voador?')).toBe('ufo');
    expect(reactionForQuestion('quem é o Bruno?')).toBeNull();
  });

  it('resposta de erro chora; resposta curta às vezes pisca', () => {
    expect(reactionForReply('Desculpe, ocorreu um erro ao processar sua mensagem.')).toBe('cry');
    expect(reactionForReply('Claro! 😉')).toBe('wink');
    expect(reactionForReply('O Bruno mora em Serra.', () => 0.1)).toBe('wink');
    expect(reactionForReply('O Bruno mora em Serra.', () => 0.9)).toBeNull();
    expect(reactionForReply('x'.repeat(300), () => 0)).toBeNull();
  });

  it('não repete a mesma reação seguida, menos o choro', () => {
    expect(nextReaction('wink', 'wink')).toBeNull();
    expect(nextReaction('heart', 'wink')).toBe('heart');
    expect(nextReaction('cry', 'cry')).toBe('cry');
    expect(nextReaction(null, 'cry')).toBeNull();
  });

  it('o disco voador atravessa o visor do início ao fim', () => {
    expect(ufoProgress(0)).toBe(0);
    expect(ufoProgress(REACTION_MS.ufo / 2)).toBeCloseTo(0.5);
    expect(ufoProgress(REACTION_MS.ufo * 2)).toBe(1);
  });
});

describe('cócegas', () => {
  it('só solta o coração se o mouse ficou um pouco em cima do rosto', () => {
    expect(reactionAfterTickle(100)).toBeNull();
    expect(reactionAfterTickle(TICKLE_MIN_MS)).toBe('heart');
  });

  it('treme rindo, mas fica parado com animações reduzidas', () => {
    const moving = [0.1, 0.2, 0.3].map((t) => tickleShake(t, false));
    expect(moving.some((m) => m.x !== 0)).toBe(true);
    expect(moving.every((m) => Math.abs(m.x) <= 1.2 && Math.abs(m.y) <= 0.8)).toBe(true);
    expect(tickleShake(0.2, true)).toEqual({ x: 0, y: 0 });
  });
});

describe('cócegas demais', () => {
  it('fica bravo com o mouse parado em cima ou com 4 cócegas em 20 s', () => {
    expect(tickleMood([0], 1000, 1000)).toBe('laugh');
    expect(tickleMood([0], ANGRY_HOVER_MS, ANGRY_HOVER_MS)).toBe('angry');
    expect(tickleMood([0, 5000, 9000, 12000], 12000, 0)).toBe('angry');
    expect(tickleMood([0, 5000, 30000, 33000], 33000, 0)).toBe('laugh');
  });

  it('bravo, sai emburrado em vez de soltar coração', () => {
    expect(reactionAfterTickle(5000, 'angry')).toBe('angry');
    expect(reactionAfterTickle(5000, 'laugh')).toBe('heart');
  });
});
