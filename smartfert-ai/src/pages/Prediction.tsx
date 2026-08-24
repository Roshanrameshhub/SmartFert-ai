import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Loader2, AlertTriangle, ArrowRight } from 'lucide-react';
import ModelPipeline from '../components/ModelPipeline';
import { useAppState } from '../context/AppContext';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { runFullPrediction, runModel1, runModel2, saveRecord } from '../services/predictionService';
import { DEMO_MODE } from '../services/api';
import type { LandFertilizerResult, LandUnit, Model1Request, Model2Request, PredictionRecord } from '../types';
import { formatQuantity, isValidLandSize, landUnitLabel, toHectares, totalFertilizerFromRate } from '../utils/landArea';

const STAGE_KEYS = [
  'collectingInputs', 'readingSensors', 'loadingWeather',
  'runningModel1', 'predictingNpk', 'passingToModel2',
  'runningModel2', 'predictingRate', 'complete',
] as const;

export default function Prediction() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    inputs, sensors, weather, model1, model2,
    setModel1, setModel2, setPredictionId,
  } = useAppState();
  const [stageIndex, setStageIndex] = useState(0);
  const [phase, setPhase] = useState<'processing' | 'done' | 'error'>('processing');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const missingInputs =
    !inputs.cropType ||
    !inputs.soilType ||
    !inputs.growthStage ||
    !inputs.irrigationType ||
    !inputs.fertilizerType ||
    !isValidLandSize(inputs.landSize);

  useEffect(() => {
    if (missingInputs) return;
    let cancelled = false;

    async function run() {
      for (let i = 0; i < 3; i++) {
        await sleep(450);
        if (!cancelled) setStageIndex(i);
      }
      try {
        setStageIndex(3);
        await sleep(400);

        let m1;
        let m2;
        let predictionId = `SF-${Math.floor(1000 + Math.random() * 9000)}`;
        let sources: Record<string, string> | undefined;

        if (!DEMO_MODE) {
          const result = await runFullPrediction({
            crop_type: inputs.cropType!,
            soil_type: inputs.soilType!,
            soil_ph: inputs.soilPh,
            growth_stage: inputs.growthStage!,
            irrigation_type: inputs.irrigationType!,
            fertilizer_type: inputs.fertilizerType!,
            land_size: inputs.landSize!,
            land_unit: inputs.landUnit,
          });
          if (cancelled) return;
          m1 = {
            Predicted_N: result.model1.predicted_n,
            Predicted_P: result.model1.predicted_p,
            Predicted_K: result.model1.predicted_k,
          };
          m2 = {
            Application_Rate: result.model2.application_rate,
            Unit: result.Unit ?? 'kg/ha',
            prediction_id: result.prediction_id,
            land: {
              application_rate_kg_ha: result.land.application_rate_kg_ha,
              land_size: result.land.land_size,
              land_unit: result.land.land_unit as LandUnit,
              land_area_ha: result.land.land_area_ha,
              total_fertilizer_kg: result.land.total_fertilizer_kg,
              total_fertilizer_g: result.land.total_fertilizer_g,
            },
          };
          predictionId = result.prediction_id;
          sources = result.sources;
          setStageIndex(8);
        } else {
          const req1: Model1Request = {
            Crop_Type: inputs.cropType!,
            Soil_Type: inputs.soilType!,
            Soil_pH: inputs.soilPh,
            Rainfall: weather?.rainfall ?? 0,
            Temperature: sensors?.temperature ?? 0,
            Humidity: sensors?.humidity ?? 0,
            Wind_Speed: weather?.windSpeed ?? 0,
            Soil_Moisture_Level: sensors?.soilMoisture ?? 0,
            Growth_Stage: inputs.growthStage!,
            Irrigation_Type: inputs.irrigationType!,
          };
          const demo1 = await runModel1(req1);
          if (cancelled) return;
          setModel1(demo1);
          setStageIndex(4);
          await sleep(450);
          setStageIndex(5);
          await sleep(450);
          setStageIndex(6);
          const req2: Model2Request = { ...req1, ...demo1, Fertilizer_Type: inputs.fertilizerType! };
          const demo2 = await runModel2(req2);
          if (cancelled) return;
          const landAreaHa = toHectares(inputs.landSize!, inputs.landUnit);
          const totals = totalFertilizerFromRate(demo2.Application_Rate, landAreaHa);
          const land: LandFertilizerResult = {
            application_rate_kg_ha: demo2.Application_Rate,
            land_size: inputs.landSize!,
            land_unit: inputs.landUnit,
            land_area_ha: landAreaHa,
            total_fertilizer_kg: totals.total_fertilizer_kg,
            total_fertilizer_g: totals.total_fertilizer_g,
          };
          m1 = demo1;
          m2 = { ...demo2, land };
          setStageIndex(7);
          await sleep(450);
          setStageIndex(8);
        }

        setModel1(m1);
        setModel2(m2);
        setPredictionId(predictionId);

        const record: PredictionRecord = {
          id: predictionId,
          date: new Date().toISOString(),
          inputs,
          sensors: sensors ?? {
            temperature: 0, humidity: 0, soilMoisture: 0, soilPh: null,
            isLive: false, lastUpdatedSeconds: 0, connected: false,
          },
          weather: weather ?? { rainfall: 0, windSpeed: 0, isLive: false },
          model1: m1,
          model2: m2,
          status: 'Complete',
          sources,
        };
        saveRecord(record);
        if (!cancelled) setPhase('done');
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : null);
          setPhase('error');
        }
      }
    }
    run();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (missingInputs) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <AlertTriangle className="mx-auto mb-4 text-[#795548]" size={36} />
        <h2 className="font-[var(--font-display)] text-xl font-semibold text-[#123B2A]">{t('errors.predictionFailedTitle')}</h2>
        <p className="mt-2 text-[#123B2A]/60">Complete the Farm Input steps before running a prediction.</p>
        <button onClick={() => navigate('/farm-input')} className="focus-ring mt-6 rounded-full bg-[#2E7D32] px-6 py-3 text-sm font-semibold text-white">
          {t('nav.farmInput')}
        </button>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <AlertTriangle className="mx-auto mb-4 text-[#795548]" size={36} />
        <h2 className="font-[var(--font-display)] text-xl font-semibold text-[#123B2A]">{t('errors.predictionFailedTitle')}</h2>
        <p className="mt-2 text-[#123B2A]/60">{errorMsg || t('errors.predictionFailedBody')}</p>
        <button onClick={() => window.location.reload()} className="focus-ring mt-6 rounded-full bg-[#2E7D32] px-6 py-3 text-sm font-semibold text-white">
          {t('errors.tryAgain')}
        </button>
      </div>
    );
  }

  if (phase === 'processing') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h2 className="mb-8 text-center font-[var(--font-display)] text-2xl font-semibold text-[#123B2A]">{t('processing.heading')}</h2>
        <ModelPipeline activeIndex={Math.min(4, Math.floor(stageIndex / 2))} />
        <ul className="mt-8 space-y-2.5">
          {STAGE_KEYS.map((key, i) => (
            <li key={key} className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors ${i <= stageIndex ? 'bg-[#2E7D32]/8 text-[#123B2A]' : 'text-[#123B2A]/35'}`}>
              {i < stageIndex ? <Check size={16} className="text-[#2E7D32]" /> : i === stageIndex ? <Loader2 size={16} className="animate-spin text-[#2E7D32]" /> : <span className="h-4 w-4" />}
              {t(`processing.${key}`)}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return <Results model1={model1} model2={model2} />;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function Results({ model1, model2 }: { model1: ReturnType<typeof useAppState>['model1']; model2: ReturnType<typeof useAppState>['model2'] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { inputs } = useAppState();

  const n = useAnimatedNumber(model1?.Predicted_N ?? 0);
  const p = useAnimatedNumber(model1?.Predicted_P ?? 0);
  const k = useAnimatedNumber(model1?.Predicted_K ?? 0);
  const rate = useAnimatedNumber(model2?.Application_Rate ?? 0);
  const land = model2?.land;
  const totalG = useAnimatedNumber(land?.total_fertilizer_g ?? 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      {DEMO_MODE && (
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#795548]/10 px-4 py-1.5 text-xs font-semibold text-[#795548]">
          {t('common.demo')} — no backend connected, values are simulated
        </div>
      )}

      <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#123B2A]">{t('results.model1Heading')}</h2>
      <p className="mt-1 text-sm text-[#123B2A]/60">{t('results.model1Subtitle')}</p>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <NpkCard label={t('results.predictedN')} letter="N" value={n} color="#2E7D32" />
        <NpkCard label={t('results.predictedP')} letter="P" value={p} color="#66BB6A" />
        <NpkCard label={t('results.predictedK')} letter="K" value={k} color="#795548" />
      </div>

      <h2 className="mt-12 font-[var(--font-display)] text-2xl font-semibold text-[#123B2A]">{t('results.model2Heading')}</h2>
      <p className="mt-1 text-sm text-[#123B2A]/60">{t('results.model2Subtitle')}</p>
      <div className="mt-5 rounded-[2rem] bg-[#123B2A] px-6 py-8 text-center text-[#F7F5EC] sm:p-8">
        <div className="text-xs font-semibold uppercase tracking-widest text-[#A5D66A]">{t('results.fertilizerType')}: {inputs.fertilizerType}</div>
        <div className="mt-3 text-xs font-semibold uppercase tracking-widest text-white/40">Application Rate</div>
        <div className="mt-2 font-[var(--font-data)] text-5xl font-bold text-[#F7F5EC] sm:text-6xl lg:text-7xl">
          {formatQuantity(rate, 2)}<span className="text-2xl text-[#A5D66A] sm:text-3xl"> {model2?.Unit ?? 'kg/ha'}</span>
        </div>
      </div>

      {land && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-5">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#123B2A]/45">Land Size</div>
            <div className="mt-2 font-[var(--font-data)] text-2xl font-semibold text-[#123B2A]">
              {formatQuantity(land.land_size, 3)} {landUnitLabel(land.land_unit)}
            </div>
            <div className="mt-3 text-xs font-semibold uppercase tracking-widest text-[#123B2A]/45">Land Area</div>
            <div className="mt-1 font-[var(--font-data)] text-lg text-[#123B2A]">
              {formatQuantity(land.land_area_ha, 6)} ha
            </div>
          </div>
          <div className="rounded-[1.5rem] border border-[#2E7D32]/20 bg-[#2E7D32]/5 p-5">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#2E7D32]">Total Fertilizer Required</div>
            <div className="mt-2 font-[var(--font-data)] text-3xl font-semibold text-[#123B2A]">
              {formatQuantity(totalG, 2)} g
            </div>
            <div className="mt-1 text-sm text-[#123B2A]/60">
              {formatQuantity(land.total_fertilizer_kg, 4)} kg
            </div>
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <button
          onClick={() => navigate('/dispenser')}
          className="focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#2E7D32] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#66BB6A]"
        >
          {t('results.sendToDispenser')} <ArrowRight size={16} />
        </button>
        <button
          onClick={() => navigate('/history')}
          className="focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#123B2A]/15 px-6 py-3.5 text-sm font-semibold text-[#123B2A] hover:bg-[#123B2A]/5"
        >
          {t('results.viewFull')}
        </button>
      </div>
    </div>
  );
}

function NpkCard({ label, letter, value, color }: { label: string; letter: string; value: number; color: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-4 text-center sm:p-6">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full text-base font-bold text-white sm:h-12 sm:w-12 sm:text-lg" style={{ backgroundColor: color }}>
        {letter}
      </div>
      <div className="text-xs text-[#123B2A]/50">{label}</div>
      <div className="mt-1 font-[var(--font-data)] text-3xl font-semibold text-[#123B2A] sm:text-4xl">{Math.round(value)}</div>
    </motion.div>
  );
}
