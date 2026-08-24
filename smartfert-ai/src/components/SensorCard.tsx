import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

interface Props {
  icon: ReactNode;
  label: string;
  value: string;
  live: boolean;
}

export default function SensorCard({ icon, label, value, live }: Props) {
  const { t } = useTranslation();
  return (
    <div className="relative overflow-hidden rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-[#2E7D32]">
        {icon}
        <span className="text-sm font-medium text-[#123B2A]/70">{label}</span>
      </div>
      <div className="mt-3 font-[var(--font-data)] text-4xl font-semibold text-[#123B2A]">{value}</div>
      <div className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#795548]">
        <span>{t('wizard.sensorSource')}</span>
        <span className="relative flex h-1.5 w-1.5">
          {live && <motion.span className="absolute inline-flex h-full w-full rounded-full bg-[#66BB6A]" animate={{ opacity: [0.8, 0, 0.8], scale: [1, 2, 1] }} transition={{ duration: 1.6, repeat: Infinity }} />}
          <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${live ? 'bg-[#2E7D32]' : 'bg-[#795548]/50'}`} />
        </span>
        <span className={live ? 'text-[#2E7D32]' : 'text-[#795548]'}>{live ? t('wizard.live') : t('common.demo')}</span>
      </div>
    </div>
  );
}
