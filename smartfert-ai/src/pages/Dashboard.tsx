import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Wheat, FlaskConical, Droplets, Beaker, ArrowRight } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import ModelPipeline from '../components/ModelPipeline';
import { useAppState } from '../context/AppContext';

export default function Dashboard() {
  const { t } = useTranslation();
  const { inputs } = useAppState();

  const overview = [
    { icon: Wheat, label: t('landing.crop'), value: inputs.cropType ?? '—' },
    { icon: FlaskConical, label: t('landing.soil'), value: inputs.soilType ?? '—' },
    { icon: Droplets, label: t('dashboard.irrigation'), value: inputs.irrigationType ?? '—' },
    { icon: Beaker, label: t('dashboard.fertilizer'), value: inputs.fertilizerType ?? '—' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-[var(--font-display)] text-3xl font-semibold text-[#123B2A]">{t('dashboard.heading')}</h1>
          <p className="mt-1.5 text-[#123B2A]/60">{t('dashboard.subtitle')}</p>
        </div>
        <Link to="/farm-input" className="focus-ring inline-flex w-fit items-center gap-2 rounded-full bg-[#2E7D32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#66BB6A]">
          {t('nav.startPrediction')} <ArrowRight size={16} />
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {overview.map((o) => (
          <div key={o.label} className="rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E7D32]/10 text-[#2E7D32]">
              <o.icon size={18} />
            </div>
            <div className="text-xs text-[#123B2A]/50">{o.label}</div>
            <div className="mt-0.5 font-[var(--font-display)] text-xl font-semibold text-[#123B2A]">{o.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-10">
        <h2 className="mb-4 font-[var(--font-display)] text-xl font-semibold text-[#123B2A]">{t('dashboard.systemStatus')}</h2>
        <div className="grid grid-cols-2 gap-4 rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-6 sm:grid-cols-4">
          <div>
            <div className="text-xs text-[#123B2A]/50">ESP32</div>
            <StatusBadge online={true} onLabel={t('nav.esp32Connected')} offLabel={t('nav.esp32Offline')} />
          </div>
          <div>
            <div className="text-xs text-[#123B2A]/50">{t('dashboard.model1')}</div>
            <StatusBadge online={true} onLabel={t('dashboard.ready')} offLabel={t('dashboard.standby')} />
          </div>
          <div>
            <div className="text-xs text-[#123B2A]/50">{t('dashboard.model2')}</div>
            <StatusBadge online={true} onLabel={t('dashboard.ready')} offLabel={t('dashboard.standby')} />
          </div>
          <div>
            <div className="text-xs text-[#123B2A]/50">{t('nav.dispenser')}</div>
            <StatusBadge online={false} onLabel={t('dashboard.ready')} offLabel={t('dashboard.standby')} />
          </div>
        </div>
      </div>

      <div className="mt-10">
        <ModelPipeline activeIndex={-1} compact />
      </div>
    </div>
  );
}
