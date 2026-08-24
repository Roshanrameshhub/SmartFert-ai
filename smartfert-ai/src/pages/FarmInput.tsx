import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Thermometer, Droplets, Sprout, FlaskConical, CloudRain, Wind } from 'lucide-react';
import ChoiceCard from '../components/ChoiceCard';
import SensorCard from '../components/SensorCard';
import StatusBadge from '../components/StatusBadge';
import { useAppState } from '../context/AppContext';
import { useLiveSensors } from '../hooks/useLiveSensors';
import { fetchWeather } from '../services/weatherService';
import { fetchMetadata } from '../services/predictionService';
import {
  CROPS, SOILS, GROWTH_STAGES, IRRIGATION_TYPES, FERTILIZERS,
  cropsFromMetadata, soilsFromMetadata, stagesFromMetadata,
  irrigationFromMetadata, fertilizersFromMetadata,
} from '../utils/optionsData';
import { LAND_UNITS, isValidLandSize, landUnitLabel } from '../utils/landArea';
import type { Language, LandUnit } from '../types';
import { DEMO_MODE } from '../services/api';

const STEP_KEYS = ['crop', 'soil', 'environment', 'farming', 'review'] as const;

export default function FarmInput() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { inputs, setInputs, sensors, setSensors, weather, setWeather } = useAppState();
  const [step, setStep] = useState(0);
  const { reading, secondsSinceUpdate } = useLiveSensors();
  const [crops, setCrops] = useState(CROPS);
  const [soils, setSoils] = useState(SOILS);
  const [stages, setStages] = useState(GROWTH_STAGES);
  const [irrigation, setIrrigation] = useState(IRRIGATION_TYPES);
  const [fertilizers, setFertilizers] = useState(FERTILIZERS);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  useEffect(() => {
    fetchMetadata().then((meta) => {
      if (!meta) return;
      setCrops(cropsFromMetadata(meta.crop_types));
      setSoils(soilsFromMetadata(meta.soil_types));
      setStages(stagesFromMetadata(meta.growth_stages));
      setIrrigation(irrigationFromMetadata(meta.irrigation_types));
      setFertilizers(fertilizersFromMetadata(meta.fertilizer_types));
    });
  }, []);

  useEffect(() => {
    if (reading) {
      setSensors(reading);
      if (reading.soilPh != null) {
        setInputs({ soilPh: reading.soilPh });
      }
    }
  }, [reading]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (step === 2 && !weather) {
      fetchWeather()
        .then((w) => {
          setWeather(w);
          setWeatherError(null);
        })
        .catch((err) => setWeatherError(err instanceof Error ? err.message : 'Weather unavailable'));
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const canAdvance = (): boolean => {
    if (step === 0) return !!inputs.cropType && !!inputs.growthStage;
    if (step === 1) return !!inputs.soilType;
    if (step === 2) return true;
    if (step === 3) {
      return (
        !!inputs.irrigationType &&
        !!inputs.fertilizerType &&
        isValidLandSize(inputs.landSize)
      );
    }
    return true;
  };

  const next = () => {
    if (step < STEP_KEYS.length - 1) setStep(step + 1);
  };
  const back = () => {
    if (step > 0) setStep(step - 1);
  };

  const runPrediction = () => {
    navigate('/prediction');
  };

  const phDisplay =
    sensors?.phStatus === 'unavailable' || sensors?.soilPh == null
      ? 'Unavailable'
      : sensors.soilPh.toFixed(1);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 pb-36 sm:pb-24 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center gap-1.5 sm:gap-2">
        {STEP_KEYS.map((key, i) => (
          <div key={key} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full items-center">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors sm:h-9 sm:w-9 ${
                  i < step ? 'bg-[#2E7D32] text-white' : i === step ? 'bg-[#123B2A] text-[#A5D66A]' : 'bg-[#123B2A]/8 text-[#123B2A]/40'
                }`}
              >
                {i < step ? <Check size={15} /> : String(i + 1).padStart(2, '0')}
              </div>
              {i < STEP_KEYS.length - 1 && (
                <div className={`h-[2px] flex-1 ${i < step ? 'bg-[#2E7D32]' : 'bg-[#123B2A]/10'}`} />
              )}
            </div>
            <span className={`text-[10px] font-medium sm:text-[11px] ${i === step ? 'text-[#123B2A]' : 'text-[#123B2A]/40'}`}>
              {t(`wizard.steps.${key}`)}
            </span>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.3 }}
        >
          {step === 0 && (
            <div>
              <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#123B2A]">🌾 {t('wizard.cropHeading')}</h2>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {crops.map((c) => (
                  <ChoiceCard
                    key={c.value}
                    label={c.value}
                    img={c.img}
                    selected={inputs.cropType === c.value}
                    onSelect={() => setInputs({ cropType: c.value })}
                  />
                ))}
              </div>

              <h3 className="mb-4 mt-9 font-[var(--font-display)] text-xl font-semibold text-[#123B2A]">{t('wizard.growthStage')}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {stages.map((s) => (
                  <ChoiceCard
                    key={s.value}
                    label={t(`wizard.stages.${s.value}`, { defaultValue: s.value })}
                    emoji={s.emoji}
                    selected={inputs.growthStage === s.value}
                    onSelect={() => setInputs({ growthStage: s.value })}
                  />
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#123B2A]">🧪 {t('wizard.soilHeading')}</h2>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {soils.map((s) => (
                  <ChoiceCard
                    key={s.value}
                    label={t(`soilTypes.${s.value}.name`, { defaultValue: s.value })}
                    description={t(`soilTypes.${s.value}.desc`, { defaultValue: '' })}
                    img={s.img}
                    selected={inputs.soilType === s.value}
                    onSelect={() => setInputs({ soilType: s.value })}
                  />
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#123B2A]">📡 {t('wizard.sensorHeading')}</h2>
                <StatusBadge
                  online={!!sensors?.connected}
                  onLabel={t('nav.esp32Connected')}
                  offLabel={t('nav.esp32Offline')}
                  size="sm"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <SensorCard icon={<Thermometer size={16} />} label={t('sensors.temperature')} value={sensors ? `${sensors.temperature}°C` : '—'} live={!!sensors?.isLive} />
                <SensorCard icon={<Droplets size={16} />} label={t('sensors.humidity')} value={sensors ? `${sensors.humidity}%` : '—'} live={!!sensors?.isLive} />
                <SensorCard icon={<Sprout size={16} />} label={t('sensors.soilMoisture')} value={sensors ? `${sensors.soilMoisture}%` : '—'} live={!!sensors?.isLive} />
                <SensorCard icon={<FlaskConical size={16} />} label={t('sensors.ph')} value={sensors ? phDisplay : '—'} live={!!sensors?.isLive && sensors.phStatus === 'ok'} />
              </div>
              <p className="mt-3 text-xs text-[#795548]">
                {DEMO_MODE || !sensors?.isLive ? t('wizard.demoSensorData') : t('wizard.sensorSource')} · {t('sensors.lastUpdate')}: {secondsSinceUpdate}s
              </p>

              <h3 className="mb-4 mt-9 font-[var(--font-display)] text-xl font-semibold text-[#123B2A]">🌦 {t('wizard.weatherHeading')}</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SensorCard icon={<CloudRain size={16} />} label={t('wizard.rainfall')} value={weather ? `${weather.rainfall} mm` : '—'} live={!!weather?.isLive} />
                <SensorCard icon={<Wind size={16} />} label={t('wizard.windSpeed')} value={weather ? `${weather.windSpeed} km/h` : '—'} live={!!weather?.isLive} />
              </div>
              {weatherError && <p className="mt-2 text-xs text-[#795548]">{weatherError}</p>}
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#123B2A]">💧 {t('wizard.irrigationHeading')}</h2>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {irrigation.map((irr) => (
                  <ChoiceCard
                    key={irr.value}
                    label={t(`wizard.irrigation.${irr.value}`, { defaultValue: irr.value })}
                    img={irr.img}
                    selected={inputs.irrigationType === irr.value}
                    onSelect={() => setInputs({ irrigationType: irr.value })}
                  />
                ))}
              </div>

              <h3 className="mb-1.5 mt-9 font-[var(--font-display)] text-xl font-semibold text-[#123B2A]">🧴 {t('wizard.fertilizerHeading')}</h3>
              <p className="mb-4 text-sm text-[#123B2A]/60">{t('wizard.fertilizerSubtitle')}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {fertilizers.map((f) => (
                  <ChoiceCard
                    key={f.value}
                    label={f.value}
                    description={f.blurb[(i18n.language as Language) in f.blurb ? (i18n.language as Language) : 'en']}
                    selected={inputs.fertilizerType === f.value}
                    onSelect={() => setInputs({ fertilizerType: f.value })}
                  />
                ))}
              </div>

              <h3 className="mb-1.5 mt-9 font-[var(--font-display)] text-xl font-semibold text-[#123B2A]">📐 Land Size</h3>
              <p className="mb-4 text-sm text-[#123B2A]/60">Enter the plot size. Application rate (kg/ha) is scaled to this area after Model 2.</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#123B2A]/50">Land Size</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={inputs.landSize ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') {
                        setInputs({ landSize: null });
                        return;
                      }
                      const n = Number(raw);
                      setInputs({ landSize: Number.isFinite(n) ? n : null });
                    }}
                    placeholder="e.g. 10"
                    className="focus-ring w-full rounded-2xl border border-[#123B2A]/12 bg-white px-4 py-3 text-sm text-[#123B2A] outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#123B2A]/50">Unit</span>
                  <select
                    value={inputs.landUnit}
                    onChange={(e) => setInputs({ landUnit: e.target.value as LandUnit })}
                    className="focus-ring w-full rounded-2xl border border-[#123B2A]/12 bg-white px-4 py-3 text-sm text-[#123B2A] outline-none"
                  >
                    {LAND_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              {inputs.landSize !== null && !isValidLandSize(inputs.landSize) && (
                <p className="mt-3 rounded-xl bg-[#795548]/10 px-4 py-2.5 text-sm text-[#795548]">
                  Land size must be a number greater than 0.
                </p>
              )}
              {inputs.landSize === null && (
                <p className="mt-3 text-xs text-[#123B2A]/45">Land size is required before running a prediction.</p>
              )}
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#123B2A]">{t('wizard.reviewHeading')}</h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <ReviewGroup title={t('wizard.farmerInputs')} badge={t('common.farmerInput')} rows={[
                  [t('landing.crop'), inputs.cropType ?? '—'],
                  [t('landing.soil'), inputs.soilType ?? '—'],
                  [t('wizard.growthStage'), inputs.growthStage ? t(`wizard.stages.${inputs.growthStage}`, { defaultValue: inputs.growthStage }) : '—'],
                  [t('dashboard.irrigation'), inputs.irrigationType ? t(`wizard.irrigation.${inputs.irrigationType}`, { defaultValue: inputs.irrigationType }) : '—'],
                  [t('results.fertilizerType'), inputs.fertilizerType ?? '—'],
                  ['Land Size', inputs.landSize != null ? `${inputs.landSize} ${landUnitLabel(inputs.landUnit)}` : '—'],
                ]} />
                <ReviewGroup title={t('wizard.sensorData')} badge={t('common.esp32Sensor')} rows={[
                  [t('sensors.temperature'), sensors ? `${sensors.temperature}°C` : '—'],
                  [t('sensors.humidity'), sensors ? `${sensors.humidity}%` : '—'],
                  [t('sensors.soilMoisture'), sensors ? `${sensors.soilMoisture}%` : '—'],
                  [t('sensors.ph'), sensors ? phDisplay : '—'],
                ]} />
                <ReviewGroup title={t('wizard.weatherData')} badge={t('common.weatherData')} rows={[
                  [t('wizard.rainfall'), weather ? `${weather.rainfall} mm` : '—'],
                  [t('wizard.windSpeed'), weather ? `${weather.windSpeed} km/h` : '—'],
                ]} />
              </div>

              {!inputs.fertilizerType && (
                <p className="mt-4 rounded-xl bg-[#795548]/10 px-4 py-2.5 text-sm text-[#795548]">{t('wizard.missingFertilizer')}</p>
              )}

              <button
                onClick={runPrediction}
                disabled={!inputs.fertilizerType || !inputs.cropType || !inputs.soilType || !isValidLandSize(inputs.landSize)}
                className="focus-ring mt-7 w-full rounded-full bg-[#2E7D32] px-6 py-4 text-base font-semibold text-white transition-colors hover:bg-[#66BB6A] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
              >
                {t('wizard.runPrediction')}
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {step < 4 && (
        <div className="fixed inset-x-0 bottom-[3.5rem] z-30 border-t border-[#123B2A]/8 bg-white/95 px-4 py-3 backdrop-blur-md bottom-nav-safe sm:bottom-0 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-5xl items-center justify-between">
            <button
              onClick={back}
              disabled={step === 0}
              className="focus-ring inline-flex items-center gap-1 rounded-full px-4 py-2.5 text-sm font-medium text-[#123B2A]/70 disabled:opacity-30"
            >
              <ChevronLeft size={16} /> {t('wizard.back')}
            </button>
            <button
              onClick={next}
              disabled={!canAdvance()}
              className="focus-ring inline-flex items-center gap-1 rounded-full bg-[#2E7D32] px-6 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t('wizard.next')} <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewGroup({ title, badge, rows }: { title: string; badge: string; rows: [string, string][] }) {
  return (
    <div className="rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="font-[var(--font-display)] text-sm font-semibold text-[#123B2A]">{title}</h4>
        <span className="rounded-full bg-[#2E7D32]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#2E7D32]">{badge}</span>
      </div>
      <dl className="space-y-2.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between text-sm">
            <dt className="text-[#123B2A]/50">{k}</dt>
            <dd className="font-medium text-[#123B2A]">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
