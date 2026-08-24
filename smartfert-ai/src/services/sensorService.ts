import { apiRequest, DEMO_MODE } from './api';
import type { SensorReading } from '../types';

function demoReading(): SensorReading {
  const t = Date.now() / 1000;
  return {
    temperature: +(28 + Math.sin(t / 20) * 2.4).toFixed(1),
    humidity: Math.round(62 + Math.sin(t / 15) * 8),
    soilMoisture: Math.round(40 + Math.cos(t / 25) * 6),
    soilPh: +(6.7 + Math.sin(t / 30) * 0.4).toFixed(1),
    phStatus: 'ok',
    isLive: false,
    lastUpdatedSeconds: 0,
    connected: true,
  };
}

interface BackendLatest {
  temperature?: number | null;
  humidity?: number | null;
  soil_moisture?: number | null;
  soilMoisture?: number | null;
  soil_moisture_level?: string | null;
  ph?: number | null;
  soilPh?: number | null;
  ph_detail?: { value: number | null; status: 'ok' | 'unavailable' };
  device_id?: string | null;
  is_live?: boolean;
  isLive?: boolean;
  connected?: boolean;
  last_updated_seconds?: number | null;
  lastUpdatedSeconds?: number | null;
}

export async function fetchSensorReading(): Promise<SensorReading> {
  if (DEMO_MODE) return demoReading();
  try {
    const r = await apiRequest<BackendLatest>('/api/sensors/latest');
    const ph = r.ph ?? r.soilPh ?? null;
    const phStatus = r.ph_detail?.status ?? (ph == null ? 'unavailable' : 'ok');
    return {
      temperature: Number(r.temperature ?? 0),
      humidity: Number(r.humidity ?? 0),
      soilMoisture: Number(r.soil_moisture ?? r.soilMoisture ?? 0),
      soilPh: ph,
      phStatus,
      isLive: Boolean(r.is_live ?? r.isLive),
      lastUpdatedSeconds: Number(r.last_updated_seconds ?? r.lastUpdatedSeconds ?? 0),
      connected: Boolean(r.connected),
      deviceId: r.device_id ?? undefined,
      soilMoistureLevel: r.soil_moisture_level ?? undefined,
    };
  } catch {
    return { ...demoReading(), connected: false, isLive: false, soilPh: null, phStatus: 'unavailable' };
  }
}

export interface SensorHistoryPoint {
  time: string;
  temperature: number;
  humidity: number;
  soilMoisture: number;
}

export async function fetchSensorHistory(): Promise<SensorHistoryPoint[]> {
  if (!DEMO_MODE) {
    try {
      return await apiRequest<SensorHistoryPoint[]>('/api/sensors/history');
    } catch {
      /* fall through */
    }
  }
  const points: SensorHistoryPoint[] = [];
  const now = new Date();
  for (let i = 23; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 60 * 60 * 1000);
    points.push({
      time: t.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      temperature: +(27 + Math.sin(i / 3) * 3).toFixed(1),
      humidity: Math.round(60 + Math.cos(i / 4) * 10),
      soilMoisture: Math.round(38 + Math.sin(i / 5) * 8),
    });
  }
  return points;
}
