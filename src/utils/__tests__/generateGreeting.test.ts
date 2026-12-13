import { describe, expect, it } from 'vitest';
import { composeGreeting } from '../generateGreeting';

describe('saudação com o tempo local', () => {
  it('comenta o calor de forma natural no meio da saudação', () => {
    const g = composeGreeting({ city: 'Serra', timezone: 'America/Sao_Paulo', temp: 33, kind: 'clear' }, () => 0);
    expect(g.mood).toBe('hot');
    expect(g.text).toMatch(/^(Bom dia|Boa tarde|Boa noite)! Eu sou o JARVIS/);
    expect(g.text).toContain('Em Serra agora faz 33°C, com céu limpo. Que calor, hein?');
    expect(g.text.endsWith('Como posso ajudá-lo?')).toBe(true);
  });

  it('sem tempo marcante, não força comentário', () => {
    const g = composeGreeting({ city: 'Vitória', timezone: 'America/Sao_Paulo', temp: 24, kind: 'partly' });
    expect(g.mood).toBeNull();
    expect(g.text).toContain('faz 24°C, com algumas nuvens. Como posso ajudá-lo?');
  });

  it('sem cidade, fala "aí" em vez de inventar um lugar', () => {
    const g = composeGreeting({ city: null, timezone: 'America/Sao_Paulo', temp: 20, kind: 'rain' }, () => 0);
    expect(g.text).toContain('Aí agora faz 20°C, com chuva. Chuva por aí');
    expect(g.text).not.toContain('Seu Local');
  });
});
