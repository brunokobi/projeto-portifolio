import { describe, expect, it } from 'vitest';
import { HOT_C, COLD_C, weatherComment, weatherKind, weatherLabel, weatherMood } from '../weatherMood';

describe('tempo local do JARVIS', () => {
  it('traduz o código WMO do Open-Meteo', () => {
    expect(weatherKind(0)).toBe('clear');
    expect(weatherKind(2)).toBe('partly');
    expect(weatherKind(3)).toBe('cloudy');
    expect(weatherKind(45)).toBe('fog');
    expect(weatherKind(53)).toBe('drizzle');
    expect(weatherKind(61)).toBe('rain');
    expect(weatherKind(65)).toBe('heavyRain');
    expect(weatherKind(73)).toBe('snow');
    expect(weatherKind(95)).toBe('storm');
  });

  it('pancada de chuva (80 a 82) é chuva, não neve', () => {
    expect(weatherKind(80)).toBe('rain');
    expect(weatherKind(81)).toBe('rain');
    expect(weatherKind(82)).toBe('heavyRain');
    expect(weatherKind(85)).toBe('snow');
    expect(weatherLabel(weatherKind(81))).toBe('chuva');
  });

  it('o tempo manda mais que a temperatura no rosto', () => {
    expect(weatherMood(35, 'storm')).toBe('storm');
    expect(weatherMood(33, 'drizzle')).toBe('rain');
    expect(weatherMood(-2, 'snow')).toBe('snow');
    expect(weatherMood(HOT_C, 'clear')).toBe('hot');
    expect(weatherMood(COLD_C, 'cloudy')).toBe('cold');
    expect(weatherMood(24, 'partly')).toBeNull();
  });

  it('varia o comentário para não soar repetido', () => {
    const a = weatherComment('hot', () => 0);
    const b = weatherComment('hot', () => 0.99);
    expect(a).not.toBe(b);
    expect(a).toMatch(/calor/i);
  });
});
