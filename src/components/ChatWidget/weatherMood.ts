export type WeatherKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'heavyRain' | 'snow' | 'storm';
export type WeatherMood = 'rain' | 'storm' | 'snow' | 'hot' | 'cold';

export const HOT_C = 30;
export const COLD_C = 12;

/** Código WMO do Open-Meteo para o tipo de tempo. */
export function weatherKind(code: number): WeatherKind {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code === 65 || code === 67 || code === 82) return 'heavyRain';
  if ((code >= 61 && code <= 66) || code === 80 || code === 81) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95 && code <= 99) return 'storm';
  return 'clear';
}

const LABELS: Record<WeatherKind, string> = {
  clear: 'céu limpo',
  partly: 'algumas nuvens',
  cloudy: 'tempo nublado',
  fog: 'neblina',
  drizzle: 'garoa',
  rain: 'chuva',
  heavyRain: 'chuva forte',
  snow: 'neve',
  storm: 'tempestade',
};

export const weatherLabel = (kind: WeatherKind) => LABELS[kind];

/** O que o rosto mostra: o tempo manda mais que a temperatura. */
export function weatherMood(temp: number, kind: WeatherKind): WeatherMood | null {
  if (kind === 'storm') return 'storm';
  if (kind === 'rain' || kind === 'heavyRain' || kind === 'drizzle') return 'rain';
  if (kind === 'snow') return 'snow';
  if (temp >= HOT_C) return 'hot';
  if (temp <= COLD_C) return 'cold';
  return null;
}

const COMMENTS: Record<WeatherMood, string[]> = {
  rain: [
    'Chuva por aí, hein? Pelo menos aqui dentro está tudo sequinho.',
    'Dia de chuva é bom para ficar lendo uns posts do blog, não acha?',
  ],
  storm: [
    'Tem tempestade por aí. Se a internet piscar, eu entendo.',
    'Trovoada aí fora? Pode ficar tranquilo, aqui dentro eu sigo funcionando.',
  ],
  snow: [
    'Neve aí? Eu só conheço neve pelos dados de satélite.',
    'Está nevando aí? Agasalhe-se, que eu fico de olho nas perguntas.',
  ],
  hot: [
    'Que calor, hein? Até os meus circuitos estão esquentando.',
    'Calorão aí, né? Pega uma água gelada que eu te espero.',
  ],
  cold: [
    'Friozinho por aí, hein? Um café cai bem enquanto a gente conversa.',
    'Está frio aí. Ainda bem que robô não pega resfriado.',
  ],
};

export function weatherComment(mood: WeatherMood, rand: () => number = Math.random): string {
  const pool = COMMENTS[mood];
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}
