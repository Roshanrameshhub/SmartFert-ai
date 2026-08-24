import { apiRequest, DEMO_MODE } from './api';
import type {
  LandUnit,
  MetadataOptions,
  Model1Request,
  Model1Response,
  Model2Request,
  Model2Response,
  PredictionRecord,
} from '../types';

export interface BackendPredictionResponse {
  prediction_id: string;
  model1: { predicted_n: number; predicted_p: number; predicted_k: number };
  model2: { application_rate: number };
  land: {
    application_rate_kg_ha: number;
    land_size: number;
    land_unit: string;
    land_area_ha: number;
    total_fertilizer_kg: number;
    total_fertilizer_g: number;
  };
  inputs: Record<string, unknown>;
  sources: Record<string, string>;
  created_at: string;
  Predicted_N?: number;
  Predicted_P?: number;
  Predicted_K?: number;
  Application_Rate?: number;
  Unit?: string;
  application_rate_kg_ha?: number;
  land_size?: number;
  land_unit?: string;
  land_area_ha?: number;
  total_fertilizer_kg?: number;
  total_fertilizer_g?: number;
}

function demoModel1(input: Model1Request): Model1Response {
  const base = input.Soil_pH * 4 + (typeof input.Soil_Moisture_Level === 'number' ? input.Soil_Moisture_Level * 0.3 : 20);
  return {
    Predicted_N: Math.round(base + 20 + Math.random() * 6),
    Predicted_P: Math.round(base * 0.6 + 10 + Math.random() * 5),
    Predicted_K: Math.round(base * 0.8 + 15 + Math.random() * 5),
  };
}

function demoModel2(input: Model2Request): Model2Response {
  const load = input.Predicted_N + input.Predicted_P + input.Predicted_K;
  return { Application_Rate: Math.round(load * 5.2 + input.Rainfall * 2), Unit: 'kg/ha' };
}

/** Full pipeline — preferred when backend is available. */
export async function runFullPrediction(payload: {
  crop_type: string;
  soil_type: string;
  soil_ph: number;
  growth_stage: string;
  irrigation_type: string;
  fertilizer_type: string;
  land_size: number;
  land_unit: string;
}): Promise<BackendPredictionResponse> {
  return apiRequest<BackendPredictionResponse>('/api/predictions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function runModel1(input: Model1Request): Promise<Model1Response> {
  if (DEMO_MODE) return demoModel1(input);
  // Backend owns the full pipeline; Model1-only is not a separate public contract.
  // Prediction page should call runFullPrediction. Keep this for offline demo.
  return demoModel1(input);
}

export async function runModel2(input: Model2Request): Promise<Model2Response> {
  if (DEMO_MODE) return demoModel2(input);
  return demoModel2(input);
}

export async function fetchMetadata(): Promise<MetadataOptions | null> {
  if (DEMO_MODE) return null;
  try {
    return await apiRequest<MetadataOptions>('/api/metadata');
  } catch {
    return null;
  }
}

export async function fetchPredictionHistory(): Promise<PredictionRecord[]> {
  if (DEMO_MODE) return getHistory();
  try {
    const rows = await apiRequest<Array<{
      id: string;
      created_at: string;
      crop_type: string;
      soil_type: string;
      fertilizer_type: string;
      predicted_n: number;
      predicted_p: number;
      predicted_k: number;
      application_rate: number;
      growth_stage?: string;
      irrigation_type?: string;
      soil_ph?: number;
      soil_moisture_level?: string;
      land_size?: number;
      land_unit?: string;
      land_area_ha?: number;
      total_fertilizer_kg?: number;
      total_fertilizer_g?: number;
    }>>('/api/predictions');
    return rows.map((r) => ({
      id: r.id,
      date: r.created_at,
      inputs: {
        cropType: r.crop_type,
        soilType: r.soil_type,
        soilPh: r.soil_ph ?? 0,
        growthStage: r.growth_stage ?? null,
        irrigationType: r.irrigation_type ?? null,
        fertilizerType: r.fertilizer_type,
        landSize: r.land_size ?? null,
        landUnit: (r.land_unit as LandUnit) || 'm2',
      },
      sensors: {
        temperature: 0,
        humidity: 0,
        soilMoisture: 0,
        soilPh: r.soil_ph ?? null,
        isLive: true,
        lastUpdatedSeconds: 0,
        connected: true,
        soilMoistureLevel: r.soil_moisture_level,
      },
      weather: { rainfall: 0, windSpeed: 0, isLive: true },
      model1: {
        Predicted_N: r.predicted_n,
        Predicted_P: r.predicted_p,
        Predicted_K: r.predicted_k,
      },
      model2: {
        Application_Rate: r.application_rate,
        Unit: 'kg/ha',
        land:
          r.land_size != null && r.land_area_ha != null
            ? {
                application_rate_kg_ha: r.application_rate,
                land_size: r.land_size,
                land_unit: (r.land_unit as LandUnit) || 'm2',
                land_area_ha: r.land_area_ha,
                total_fertilizer_kg: r.total_fertilizer_kg ?? r.application_rate * r.land_area_ha,
                total_fertilizer_g: r.total_fertilizer_g ?? (r.total_fertilizer_kg ?? r.application_rate * r.land_area_ha) * 1000,
              }
            : undefined,
      },
      status: 'Complete' as const,
    }));
  } catch {
    return getHistory();
  }
}

const HISTORY_KEY = 'smartfert_history';

export function saveRecord(record: PredictionRecord) {
  const existing = getLocalHistory();
  localStorage.setItem(HISTORY_KEY, JSON.stringify([record, ...existing]));
}

function getLocalHistory(): PredictionRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as PredictionRecord[]) : [];
  } catch {
    return [];
  }
}

export function getHistory(): PredictionRecord[] {
  const local = getLocalHistory();
  return local.length ? local : seedHistory();
}

function seedHistory(): PredictionRecord[] {
  return [
    {
      id: 'SF-0001',
      date: new Date(Date.now() - 86400000 * 2).toISOString(),
      inputs: {
        cropType: 'Rice', soilType: 'Loamy', soilPh: 6.5,
        growthStage: 'Mid', irrigationType: 'Drip', fertilizerType: 'Urea',
        landSize: 10, landUnit: 'm2',
      },
      sensors: { temperature: 29.4, humidity: 68, soilMoisture: 42, soilPh: 6.5, isLive: false, lastUpdatedSeconds: 0, connected: true },
      weather: { rainfall: 12, windSpeed: 14, isLive: false },
      model1: { Predicted_N: 48, Predicted_P: 32, Predicted_K: 41 },
      model2: {
        Application_Rate: 850,
        Unit: 'kg/ha',
        land: {
          application_rate_kg_ha: 850,
          land_size: 10,
          land_unit: 'm2',
          land_area_ha: 0.001,
          total_fertilizer_kg: 0.85,
          total_fertilizer_g: 850,
        },
      },
      status: 'Complete',
    },
  ];
}
