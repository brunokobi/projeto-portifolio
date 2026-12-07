import { describe, expect, it } from 'vitest';
import { HINT_SEEN_KEY, canShowHint, hintSeen, markHintSeen } from '../hint';

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe('balão "Posso ajudar?"', () => {
  it('só aparece para visitante novo, fora do chat e que não é robô de busca', () => {
    const base = { seen: false, onChatPage: false, chatOpen: false, crawler: false };
    expect(canShowHint(base)).toBe(true);
    expect(canShowHint({ ...base, seen: true })).toBe(false);
    expect(canShowHint({ ...base, onChatPage: true })).toBe(false);
    expect(canShowHint({ ...base, chatOpen: true })).toBe(false);
    expect(canShowHint({ ...base, crawler: true })).toBe(false);
  });

  it('lembra que já mostrou; sem storage, não insiste', () => {
    const s = memory();
    expect(hintSeen(s)).toBe(false);
    markHintSeen(s);
    expect(s.getItem(HINT_SEEN_KEY)).toBe('1');
    expect(hintSeen(s)).toBe(true);
    expect(hintSeen(null)).toBe(true);
    const broken = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('bloqueado'); } };
    expect(hintSeen(broken)).toBe(true);
    expect(() => markHintSeen(broken)).not.toThrow();
  });
});
