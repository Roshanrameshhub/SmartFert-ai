export type CropType = 'Citrus' | 'Corn' | 'Rice' | 'Vegetable' | 'Wheat' | string;

export type SoilType = 'Sandy' | 'Loamy' | 'Clay' | string;

export type GrowthStage = 'Initial' | 'Mid' | 'Late' | string;

export type IrrigationType = 'Drip' | 'Flood' | 'Sprinkler' | string;

export type FertilizerType = 'Urea' | 'NK' | 'NPK' | 'PK' | string;

export type LandUnit = 'm2' | 'acre' | 'hectare' | 'cent';

export interface SensorReading {
  temperature: number;
  humidity: number;
  soilMoisture: number;
  soilPh: number | null;
  phStatus?: 'ok' | 'unavailable';
  isLive: boolean;
  lastUpdatedSeconds: number;
  connected: boolean;
  deviceId?: string;
  soilMoistureLevel?: string;
}

export interface WeatherReading {
  rainfall: number;
  windSpeed: number;
  isLive: boolean;
  source?: string;
}

export interface FarmerInputs {
  cropType: CropType | null;
  soilType: SoilType | null;
  soilPh: number;
  growthStage: GrowthStage | null;
  irrigationType: IrrigationType | null;
  fertilizerType: FertilizerType | null;
  landSize: number | null;
  landUnit: LandUnit;
}

export interface LandFertilizerResult {
  application_rate_kg_ha: number;
  land_size: number;
  land_unit: LandUnit;
  land_area_ha: number;
  total_fertilizer_kg: number;
  total_fertilizer_g: number;
}

export interface Model1Request {
  Crop_Type: CropType;
  Soil_Type: SoilType;
  Soil_pH: number;
  Rainfall: number;
  Temperature: number;
  Humidity: number;
  Wind_Speed: number;
  Soil_Moisture_Level: number | string;
  Growth_Stage: GrowthStage;
  Irrigation_Type: IrrigationType;
}

export interface Model1Response {
  Predicted_N: number;
  Predicted_P: number;
  Predicted_K: number;
}

export interface Model2Request extends Model1Request {
  Predicted_N: number;
  Predicted_P: number;
  Predicted_K: number;
  Fertilizer_Type: FertilizerType;
}

export interface Model2Response {
  Application_Rate: number;
  Unit?: string;
  prediction_id?: string;
  land?: LandFertilizerResult;
}

export interface PredictionRecord {
  id: string;
  date: string;
  inputs: FarmerInputs;
  sensors: SensorReading;
  weather: WeatherReading;
  model1: Model1Response;
  model2: Model2Response;
  status: 'Complete' | 'Failed' | 'Pending';
  sources?: Record<string, string>;
}

export interface HardwareStatus {
  esp32Connected: boolean;
  servoReady: boolean;
  dispenserStandby: boolean;
}

export type Language = 'en' | 'ta' | 'hi';

export interface MetadataOptions {
  crop_types: string[];
  soil_types: string[];
  soil_moisture_levels: string[];
  growth_stages: string[];
  irrigation_types: string[];
  fertilizer_types: string[];
}
