import { apiRequest, DEMO_MODE } from './api';
import type { WeatherReading } from '../types';

function demoWeather(): WeatherReading {
  return { rainfall: 120, windSpeed: 12, isLive: false, source: 'demo' };
}

interface BackendWeather {
  rainfall?: { value?: number | null; source?: string };
  wind_speed?: { value?: number | null; source?: string };
  windSpeed?: number;
  rainfall_mm?: number;
  is_live?: boolean;
  isLive?: boolean;
}

export async function fetchWeather(): Promise<WeatherReading> {
  if (DEMO_MODE) return demoWeather();
  try {
    const r = await apiRequest<BackendWeather>('/api/weather');
    return {
      rainfall: Number(r.rainfall?.value ?? r.rainfall_mm ?? 0),
      windSpeed: Number(r.wind_speed?.value ?? r.windSpeed ?? 0),
      isLive: Boolean(r.is_live ?? r.isLive),
      source: r.rainfall?.source ?? 'weather_api',
    };
  } catch {
    // Do not invent weather when backend is configured — surface demo only if URL missing.
    throw new Error('Weather API unavailable');
  }
}
