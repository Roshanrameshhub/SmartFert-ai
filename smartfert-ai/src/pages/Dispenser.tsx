import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { useAppState } from '../context/AppContext';
import { fetchHardwareStatus, sendToDispenser } from '../services/dispenserService';
import type { HardwareStatus } from '../types';

const STAGES = ['preparing', 'connecting', 'activating', 'opening', 'dispensing', 'closing', 'complete'] as const;
const DISPENSING_INDEX = STAGES.indexOf('dispensing');

export default function Dispenser() {
  const { t } = useTranslation();
  const { inputs, model2, predictionId } = useAppState();
  const [hw, setHw] = useState<HardwareStatus | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [dispensing, setDispensing] = useState(false);
  const [stageIndex, setStageIndex] = useState(-1);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ demo: boolean; message: string } | null>(null);

  useEffect(() => {
    fetchHardwareStatus().then(setHw);
  }, []);

  const rate = model2?.Application_Rate ?? 0;
  const dispensedGrams = (progress / 100) * rate;

  const startDispense = async () => {
    setConfirming(false);
    setDispensing(true);
    setResult(null);
    setProgress(0);
    for (let i = 0; i < STAGES.length - 1; i++) {
      setStageIndex(i);
      if (i === DISPENSING_INDEX) {
        const steps = 28;
        const stepDuration = 1600 / steps;
        for (let s = 1; s <= steps; s++) {
          await new Promise((r) => setTimeout(r, stepDuration));
          setProgress(Math.round((s / steps) * 100));
        }
      } else {
        await new Promise((r) => setTimeout(r, 450));
      }
    }
    const res = await sendToDispenser({
      predictionId: predictionId || model2?.prediction_id || '',
      fertilizerType: inputs.fertilizerType ?? '',
      applicationRateGrams: rate,
    });
    setStageIndex(STAGES.length - 1);
    setProgress(100);
    setResult(res);
    setDispensing(false);
  };

  const currentStage = dispensing ? STAGES[stageIndex] : result ? 'complete' : null;
  const isActivelyDispensing = currentStage === 'dispensing';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-[var(--font-display)] text-3xl font-semibold text-[#123B2A]">⚙️ {t('dispenser.heading')}</h1>

      {/* Custom dispenser illustration */}
      <div className="mt-6 rounded-[2rem] bg-[#123B2A] p-8">
        <DispenserIllustration stage={currentStage} />
      </div>

      {/* Live dispensing info panel */}
      {(dispensing || result) && (
        <div className="mt-6 rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <InfoStat label={t('dispenser.recommendedAmount')} value={`${rate} g`} />
            <InfoStat label={t('dispenser.dispensedAmount')} value={`${dispensedGrams.toFixed(1)} / ${rate} g`} />
            <InfoStat label={t('dispenser.progress')} value={`${Math.round(progress)}%`} />
            <InfoStat
              label={t('dispenser.status')}
              value={result ? `${t('dispenser.dispensingComplete')} ✓` : `${t(`dispenser.stages.${STAGES[stageIndex]}`)}${isActivelyDispensing ? '…' : ''}`}
            />
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#123B2A]/8">
            <motion.div
              className="h-full rounded-full bg-[#2E7D32]"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.15, ease: 'linear' }}
            />
          </div>
        </div>
      )}

      <h2 className="mb-3 mt-8 font-[var(--font-display)] text-lg font-semibold text-[#123B2A]">{t('dispenser.hardwareStatus')}</h2>
      <div className="grid grid-cols-1 gap-3 rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-5 xs:grid-cols-3 sm:grid-cols-3">
        <div>
          <div className="text-xs text-[#123B2A]/50">{t('dispenser.esp32')}</div>
          <StatusBadge
            online={!!hw?.esp32Connected}
            onLabel={isActivelyDispensing ? t('dispenser.esp32Dispensing') : t('dispenser.connected')}
            offLabel={t('dispenser.offline')}
            size="sm"
          />
        </div>
        <div>
          <div className="text-xs text-[#123B2A]/50">{t('dispenser.servo')}</div>
          <StatusBadge online={!!hw?.servoReady} onLabel={t('dispenser.ready')} offLabel={t('dispenser.standby')} size="sm" />
        </div>
        <div>
          <div className="text-xs text-[#123B2A]/50">{t('dispenser.dispenserStatus')}</div>
          <StatusBadge online={!!hw?.dispenserStandby} onLabel={t('dispenser.standby')} offLabel={t('dispenser.offline')} size="sm" />
        </div>
      </div>

      <div className="mt-6 rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-6 text-center">
        <div className="text-xs font-semibold uppercase tracking-widest text-[#123B2A]/45">{t('dispenser.predictedRate')}</div>
        <div className="mt-1 font-[var(--font-data)] text-4xl font-bold text-[#2E7D32] sm:text-5xl">{rate || '—'} <span className="text-xl text-[#123B2A]/50">g</span></div>
        <div className="mt-2 text-sm text-[#123B2A]/60">{t('dispenser.fertilizerType')}: <span className="font-semibold text-[#123B2A]">{inputs.fertilizerType ?? '—'}</span></div>

        <button
          onClick={() => setConfirming(true)}
          disabled={!rate || dispensing}
          className="focus-ring mt-6 w-full rounded-full bg-[#2E7D32] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#66BB6A] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          {t('dispenser.sendButton')}
        </button>
      </div>

      {result && (
        <div className="mt-6 rounded-[1.5rem] border border-[#2E7D32]/20 bg-[#2E7D32]/5 p-5">
          <div className="flex items-center gap-2 text-[#2E7D32]">
            <Check size={18} />
            <span className="font-semibold">{result.demo ? t('dispenser.demoLabel') : t('processing.complete')}</span>
          </div>
          <p className="mt-1 text-sm text-[#123B2A]/70">{result.message}</p>
        </div>
      )}

      <AnimatePresence>
        {confirming && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="w-full max-w-sm rounded-[1.5rem] bg-white p-6">
              <h3 className="font-[var(--font-display)] text-lg font-semibold text-[#123B2A]">{t('dispenser.confirmTitle')}</h3>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-[#123B2A]/50">{t('dispenser.fertilizerType')}</dt><dd className="font-medium text-[#123B2A]">{inputs.fertilizerType}</dd></div>
                <div className="flex justify-between"><dt className="text-[#123B2A]/50">{t('dispenser.predictedRate')}</dt><dd className="font-medium text-[#123B2A]">{rate} g</dd></div>
              </dl>
              <div className="mt-6 flex gap-3">
                <button onClick={() => setConfirming(false)} className="focus-ring flex-1 rounded-full border border-[#123B2A]/15 px-4 py-2.5 text-sm font-semibold text-[#123B2A]">{t('dispenser.cancel')}</button>
                <button onClick={startDispense} className="focus-ring flex-1 rounded-full bg-[#2E7D32] px-4 py-2.5 text-sm font-semibold text-white">{t('dispenser.confirm')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {dispensing && (
        <div className="mt-6 space-y-2">
          {STAGES.map((s, i) => (
            <div key={s} className={`rounded-xl px-4 py-2 text-sm transition-colors ${i <= stageIndex ? 'bg-[#2E7D32]/8 text-[#123B2A]' : 'text-[#123B2A]/35'}`}>
              {t(`dispenser.stages.${s}`)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function InfoStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#123B2A]/45">{label}</div>
      <div className="mt-1 font-[var(--font-data)] text-lg font-semibold text-[#123B2A]">{value}</div>
    </div>
  );
}

function DispenserIllustration({ stage }: { stage: string | null }) {
  const activating = stage === 'activating' || stage === 'opening' || stage === 'dispensing' || stage === 'closing' || stage === 'complete';
  const opening = stage === 'opening' || stage === 'dispensing' || stage === 'closing' || stage === 'complete';
  const dispensing = stage === 'dispensing';

  // Randomize particle layout once so granules don't look identical, but keep it stable across re-renders.
  const particles = useMemo(
    () =>
      [...Array(16)].map((_, i) => ({
        cx: 148 + Math.random() * 24,
        r: 1.5 + Math.random() * 1.3,
        duration: 0.65 + Math.random() * 0.5,
        delay: (i / 16) * 0.85,
      })),
    []
  );

  return (
    <svg viewBox="0 0 320 220" className="mx-auto w-full max-w-md">
      {/* hopper */}
      <motion.polygon
        points="90,20 230,20 190,110 130,110"
        fill="#2E7D32"
        animate={activating ? { opacity: [1, 0.78, 1] } : { opacity: 1 }}
        transition={activating ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut' } : {}}
      />
      <rect x="130" y="108" width="60" height="18" fill="#174A32" />
      {/* servo box (subtle vibration while actively dispensing) */}
      <motion.rect
        x="140"
        y="126"
        width="40"
        height="20"
        rx="4"
        fill="#795548"
        animate={dispensing ? { x: [140, 141.2, 138.8, 140] } : { x: 140 }}
        transition={dispensing ? { duration: 0.22, repeat: Infinity } : {}}
      />
      {/* outlet gate */}
      <motion.rect x="150" y="146" width="20" height="6" fill="#A5D66A" animate={{ x: opening ? 165 : 150 }} transition={{ duration: 0.4 }} />
      {/* ESP32 chip */}
      <rect x="230" y="70" width="46" height="30" rx="4" fill="#123B2A" stroke="#66BB6A" strokeWidth="1.5" />
      <text x="253" y="89" textAnchor="middle" fontSize="8" fill="#A5D66A" fontFamily="monospace">ESP32</text>
      <motion.line
        x1="230"
        y1="85"
        x2="190"
        y2="120"
        stroke="#66BB6A"
        strokeWidth="1"
        strokeDasharray="3 3"
        animate={activating ? { strokeDashoffset: [0, -12] } : {}}
        transition={activating ? { duration: 0.6, repeat: Infinity, ease: 'linear' } : {}}
      />

      {/* falling particles */}
      {dispensing &&
        particles.map((p, i) => (
          <motion.circle
            key={i}
            cx={p.cx}
            r={p.r}
            fill="#E8DDC7"
            initial={{ cy: 150, opacity: 0 }}
            animate={{ cy: 202, opacity: [0, 1, 1, 0] }}
            transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'easeIn' }}
          />
        ))}

      {/* collection tray */}
      <rect x="120" y="198" width="80" height="10" rx="3" fill="#E8DDC7" opacity="0.85" />
    </svg>
  );
}
