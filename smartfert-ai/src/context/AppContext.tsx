import { createContext, useContext, useState, type ReactNode } from 'react';
import type {
  FarmerInputs, SensorReading, WeatherReading, Model1Response, Model2Response,
} from '../types';

interface AppState {
  inputs: FarmerInputs;
  setInputs: (i: Partial<FarmerInputs>) => void;
  sensors: SensorReading | null;
  setSensors: (s: SensorReading) => void;
  weather: WeatherReading | null;
  setWeather: (w: WeatherReading) => void;
  model1: Model1Response | null;
  model2: Model2Response | null;
  setModel1: (m: Model1Response | null) => void;
  setModel2: (m: Model2Response | null) => void;
  predictionId: string | null;
  setPredictionId: (id: string | null) => void;
  resetWizard: () => void;
}

const defaultInputs: FarmerInputs = {
  cropType: null,
  soilType: null,
  soilPh: 6.5,
  growthStage: null,
  irrigationType: null,
  fertilizerType: null,
  landSize: null,
  landUnit: 'm2',
};

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [inputs, setInputsState] = useState<FarmerInputs>(defaultInputs);
  const [sensors, setSensors] = useState<SensorReading | null>(null);
  const [weather, setWeather] = useState<WeatherReading | null>(null);
  const [model1, setModel1] = useState<Model1Response | null>(null);
  const [model2, setModel2] = useState<Model2Response | null>(null);
  const [predictionId, setPredictionId] = useState<string | null>(null);

  const setInputs = (i: Partial<FarmerInputs>) => setInputsState((prev) => ({ ...prev, ...i }));
  const resetWizard = () => {
    setInputsState(defaultInputs);
    setModel1(null);
    setModel2(null);
    setPredictionId(null);
  };

  return (
    <AppContext.Provider value={{
      inputs, setInputs, sensors, setSensors, weather, setWeather,
      model1, model2, setModel1, setModel2, predictionId, setPredictionId, resetWizard,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppState must be used within AppProvider');
  return ctx;
}
