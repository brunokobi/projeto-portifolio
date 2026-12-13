// Gera saudação personalizada com geolocalização, hora local, clima e AQI

import {
  weatherComment,
  weatherKind,
  weatherLabel,
  weatherMood,
  type WeatherKind,
  type WeatherMood,
} from '../components/ChatWidget/weatherMood';

export interface WeatherData {
  city: string | null;
  timezone: string;
  temp: number;
  kind: WeatherKind;
}

export interface Greeting {
  text: string;
  mood: WeatherMood | null;
}

const FALLBACK: Greeting = { text: 'Olá. Eu sou o JARVIS, seu assistente virtual. Como posso ajudá-lo?', mood: null };

async function getWeatherData(lat: number, lon: number): Promise<WeatherData | null> {
  try {
    // Open-Meteo (gratuito, sem chave)
    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!weatherRes.ok) return null;

    const weatherData = (await weatherRes.json()) as {
      timezone: string;
      current: { temperature_2m: number; weather_code: number };
    };
    const { current, timezone } = weatherData;

    // Nominatim reverso para pegar cidade
    const nominatimRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`,
      { signal: AbortSignal.timeout(5000) }
    ).catch(() => null);
    const nominatimData = nominatimRes?.ok
      ? ((await nominatimRes.json()) as { address?: { city?: string; town?: string; village?: string } })
      : null;
    const address = nominatimData?.address;
    const city = address?.city || address?.town || address?.village || null;

    return {
      city,
      timezone,
      temp: Math.round(current.temperature_2m),
      kind: weatherKind(current.weather_code),
    };
  } catch {
    return null;
  }
}

function getTimePeriod(timezone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('pt-BR', {
      timeZone: timezone,
      hour: '2-digit',
      hour12: false,
    });
    const timeStr = formatter.format(new Date());
    const hour = parseInt(timeStr, 10);

    if (hour >= 5 && hour < 12) return 'Bom dia';
    if (hour >= 12 && hour < 18) return 'Boa tarde';
    return 'Boa noite';
  } catch {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Bom dia';
    if (hour >= 12 && hour < 18) return 'Boa tarde';
    return 'Boa noite';
  }
}

export function composeGreeting(weather: WeatherData, rand: () => number = Math.random): Greeting {
  const mood = weatherMood(weather.temp, weather.kind);
  const where = weather.city ? `Em ${weather.city} agora` : 'Aí agora';
  const comment = mood ? ` ${weatherComment(mood, rand)}` : '';
  return {
    text: `${getTimePeriod(weather.timezone)}! Eu sou o JARVIS, seu assistente virtual. ${where} faz ${weather.temp}°C, com ${weatherLabel(weather.kind)}.${comment} Como posso ajudá-lo?`,
    mood,
  };
}

export async function generateGreeting(): Promise<Greeting> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(FALLBACK);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const weather = await getWeatherData(latitude, longitude);
        resolve(weather ? composeGreeting(weather) : FALLBACK);
      },
      () => resolve(FALLBACK)
    );
  });
}
