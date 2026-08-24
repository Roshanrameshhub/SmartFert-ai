import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';
import { fetchPredictionHistory } from '../services/predictionService';
import type { PredictionRecord } from '../types';
import { formatQuantity, landUnitLabel } from '../utils/landArea';

export default function History() {
  const { t } = useTranslation();
  const [records, setRecords] = useState<PredictionRecord[]>([]);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<PredictionRecord | null>(null);

  useEffect(() => {
    fetchPredictionHistory().then(setRecords);
  }, []);

  const filtered = useMemo(
    () => records.filter((r) =>
      `${r.inputs.cropType} ${r.inputs.soilType} ${r.inputs.fertilizerType}`.toLowerCase().includes(query.toLowerCase())
    ),
    [records, query]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-[var(--font-display)] text-3xl font-semibold text-[#123B2A]">{t('history.heading')}</h1>

      <div className="mt-5 flex items-center gap-2 rounded-full border border-[#123B2A]/12 bg-white px-4 py-2.5">
        <Search size={16} className="text-[#123B2A]/40 shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('history.search')}
          className="w-full bg-transparent text-sm text-[#123B2A] outline-none placeholder:text-[#123B2A]/40"
        />
      </div>

      {/* ── Mobile card list (hidden on sm+) ── */}
      <div className="mt-5 flex flex-col gap-3 sm:hidden">
        {filtered.length === 0 && (
          <p className="py-10 text-center text-sm text-[#123B2A]/40">No records found.</p>
        )}
        {filtered.map((r) => (
          <button
            key={r.id}
            onClick={() => setActive(r)}
            className="focus-ring w-full rounded-[1.25rem] border border-[#123B2A]/8 bg-white p-4 text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-[var(--font-display)] text-base font-semibold text-[#123B2A]">
                  {r.inputs.cropType} · {r.inputs.soilType}
                </div>
                <div className="mt-0.5 text-xs text-[#123B2A]/50">
                  {new Date(r.date).toLocaleDateString()} · {r.inputs.fertilizerType}
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#2E7D32]/10 px-2.5 py-1 text-xs font-semibold text-[#2E7D32]">
                {r.status}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#F7F5EC] px-3 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#123B2A]/40">N / P / K</div>
                <div className="mt-0.5 font-[var(--font-data)] text-sm font-semibold text-[#123B2A]">
                  {r.model1.Predicted_N}/{r.model1.Predicted_P}/{r.model1.Predicted_K}
                </div>
              </div>
              <div className="rounded-xl bg-[#2E7D32]/5 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#2E7D32]/60">{t('history.applicationRate')}</div>
                <div className="mt-0.5 font-[var(--font-data)] text-sm font-semibold text-[#2E7D32]">
                  {r.model2.Application_Rate} {r.model2.Unit ?? 'kg/ha'}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* ── Desktop table (hidden on mobile) ── */}
      <div className="mt-5 hidden overflow-x-auto rounded-[1.5rem] border border-[#123B2A]/8 bg-white sm:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#123B2A]/8 text-xs uppercase tracking-wide text-[#123B2A]/45">
              <th className="px-4 py-3 font-medium">{t('history.date')}</th>
              <th className="px-4 py-3 font-medium">{t('history.crop')}</th>
              <th className="px-4 py-3 font-medium">{t('history.soil')}</th>
              <th className="px-4 py-3 font-medium">{t('history.fertilizer')}</th>
              <th className="px-4 py-3 font-medium">N/P/K</th>
              <th className="px-4 py-3 font-medium">{t('history.applicationRate')}</th>
              <th className="px-4 py-3 font-medium">{t('history.status')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} onClick={() => setActive(r)} className="cursor-pointer border-b border-[#123B2A]/5 last:border-0 hover:bg-[#2E7D32]/5">
                <td className="px-4 py-3 text-[#123B2A]/70">{new Date(r.date).toLocaleDateString()}</td>
                <td className="px-4 py-3 font-medium text-[#123B2A]">{r.inputs.cropType}</td>
                <td className="px-4 py-3 text-[#123B2A]/70">{r.inputs.soilType}</td>
                <td className="px-4 py-3 text-[#123B2A]/70">{r.inputs.fertilizerType}</td>
                <td className="px-4 py-3 font-[var(--font-data)] text-[#123B2A]/70">{r.model1.Predicted_N}/{r.model1.Predicted_P}/{r.model1.Predicted_K}</td>
                <td className="px-4 py-3 font-[var(--font-data)] font-semibold text-[#2E7D32]">{r.model2.Application_Rate} {r.model2.Unit ?? 'kg/ha'}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-[#2E7D32]/10 px-2.5 py-1 text-xs font-semibold text-[#2E7D32]">{r.status}</span>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-[#123B2A]/40">No records found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {active && <DetailModal record={active} onClose={() => setActive(null)} />}
    </div>
  );
}

function DetailModal({ record, onClose }: { record: PredictionRecord; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-[1.5rem] bg-white p-6 sm:rounded-[1.5rem]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-[var(--font-display)] text-lg font-semibold text-[#123B2A]">{record.id}</h3>
          <button onClick={onClose} className="focus-ring rounded-full p-1 text-[#123B2A]/50 hover:bg-[#123B2A]/5"><X size={18} /></button>
        </div>

        <Section title={t('wizard.farmerInputs')}>
          <Row k={t('landing.crop')} v={record.inputs.cropType} />
          <Row k={t('landing.soil')} v={record.inputs.soilType} />
          <Row k={t('wizard.growthStage')} v={record.inputs.growthStage} />
          <Row k={t('dashboard.irrigation')} v={record.inputs.irrigationType} />
          <Row k={t('results.fertilizerType')} v={record.inputs.fertilizerType} />
          <Row
            k="Land Size"
            v={
              record.inputs.landSize != null
                ? `${record.inputs.landSize} ${landUnitLabel(record.inputs.landUnit)}`
                : '—'
            }
          />
        </Section>

        <Section title={t('wizard.sensorData')}>
          <Row k={t('sensors.temperature')} v={`${record.sensors.temperature}°C`} />
          <Row k={t('sensors.humidity')} v={`${record.sensors.humidity}%`} />
          <Row k={t('sensors.soilMoisture')} v={`${record.sensors.soilMoisture}%`} />
          <Row k={t('sensors.ph')} v={record.sensors.soilPh == null ? 'Unavailable' : record.sensors.soilPh.toFixed(1)} />
        </Section>

        <Section title={t('wizard.weatherData')}>
          <Row k={t('wizard.rainfall')} v={`${record.weather.rainfall} mm`} />
          <Row k={t('wizard.windSpeed')} v={`${record.weather.windSpeed} km/h`} />
        </Section>

        <Section title="MODEL 1">
          <Row k={t('results.predictedN')} v={record.model1.Predicted_N} />
          <Row k={t('results.predictedP')} v={record.model1.Predicted_P} />
          <Row k={t('results.predictedK')} v={record.model1.Predicted_K} />
        </Section>

        <Section title="MODEL 2">
          <Row k={t('history.applicationRate')} v={`${record.model2.Application_Rate} ${record.model2.Unit ?? 'kg/ha'}`} />
          {record.model2.land && (
            <>
              <Row k="Land Area" v={`${record.model2.land.land_area_ha} ha`} />
              <Row k="Total Fertilizer" v={`${formatQuantity(record.model2.land.total_fertilizer_g)} g (${formatQuantity(record.model2.land.total_fertilizer_kg)} kg)`} />
            </>
          )}
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#2E7D32]">{title}</div>
      <dl className="space-y-1.5">{children}</dl>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string | number | null | undefined }) {
  return (
    <div className="flex justify-between text-sm">
      <dt className="text-[#123B2A]/50">{k}</dt>
      <dd className="font-medium text-[#123B2A]">{v ?? '—'}</dd>
    </div>
  );
}
