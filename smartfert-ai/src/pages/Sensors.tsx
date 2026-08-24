import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Thermometer, Droplets, Sprout, FlaskConical } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import SensorCard from '../components/SensorCard';
import { useLiveSensors } from '../hooks/useLiveSensors';
import { fetchSensorHistory, type SensorHistoryPoint } from '../services/sensorService';

export default function Sensors() {
  const { t } = useTranslation();
  const { reading, secondsSinceUpdate } = useLiveSensors();
  const [history, setHistory] = useState<SensorHistoryPoint[]>([]);

  useEffect(() => {
    fetchSensorHistory().then(setHistory);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-[var(--font-display)] text-3xl font-semibold text-[#123B2A]">📡 {t('sensors.heading')}</h1>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SensorCard icon={<Thermometer size={16} />} label={t('sensors.temperature')} value={reading ? `${reading.temperature}°C` : '—'} live={false} />
        <SensorCard icon={<Droplets size={16} />} label={t('sensors.humidity')} value={reading ? `${reading.humidity}%` : '—'} live={false} />
        <SensorCard icon={<Sprout size={16} />} label={t('sensors.soilMoisture')} value={reading ? `${reading.soilMoisture}%` : '—'} live={false} />
        <SensorCard icon={<FlaskConical size={16} />} label={t('sensors.ph')} value={reading ? (reading.soilPh == null ? 'Unavailable' : reading.soilPh.toFixed(1)) : '—'} live={!!reading?.isLive && reading.phStatus === 'ok'} />
      </div>

      <div className="mt-6 rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-5">
        <div className="mb-1 text-xs font-semibold uppercase tracking-widest text-[#123B2A]/45">{t('sensors.statusPanel')}</div>
        <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <span className="text-[#123B2A]/70">{t('sensors.lastUpdate')}: <strong className="text-[#123B2A]">{secondsSinceUpdate}s {t('sensors.secondsAgo')}</strong></span>
          <span className="text-[#123B2A]/70">{t('sensors.sensorsActive')}: <strong className="text-[#123B2A]">4 / 4</strong></span>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard title={t('sensors.temperature')} data={history} dataKey="temperature" color="#2E7D32" />
        <ChartCard title={t('sensors.humidity')} data={history} dataKey="humidity" color="#66BB6A" />
        <ChartCard title={t('sensors.soilMoisture')} data={history} dataKey="soilMoisture" color="#795548" />
      </div>
    </div>
  );
}

function ChartCard({ title, data, dataKey, color }: { title: string; data: SensorHistoryPoint[]; dataKey: keyof SensorHistoryPoint; color: string }) {
  return (
    <div className="rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-4">
      <div className="mb-2 px-2 text-sm font-semibold text-[#123B2A]">{title}</div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="#123B2A" strokeOpacity={0.06} vertical={false} />
          <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#123B2A99' }} interval={5} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: '#123B2A99' }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #123B2A1a', fontSize: 12 }} />
          <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
