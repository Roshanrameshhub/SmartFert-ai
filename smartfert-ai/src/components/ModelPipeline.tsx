import { motion } from 'framer-motion';
import { Sprout, Cpu, CloudRain, FlaskConical, Gauge, Wrench } from 'lucide-react';

export interface PipelineNode {
  key: string;
  label: string;
  sub?: string;
  icon: 'inputs' | 'sensors' | 'weather' | 'model1' | 'model2' | 'dispenser';
}

const ICONS: Record<PipelineNode['icon'], React.ComponentType<{ size?: number }>> = {
  inputs: Sprout,
  sensors: Cpu,
  weather: CloudRain,
  model1: FlaskConical,
  model2: Gauge,
  dispenser: Wrench,
};

interface Props {
  activeIndex?: number; // -1 = idle glow cycling, otherwise highlight up to this index
  compact?: boolean;
}

const NODES: PipelineNode[] = [
  { key: 'inputs', label: 'Farmer Inputs', sub: 'Crop · Soil · Irrigation', icon: 'inputs' },
  { key: 'sensors', label: 'ESP32 + Weather', sub: 'Live field data', icon: 'sensors' },
  { key: 'model1', label: 'Model 1', sub: 'NPK Predictor', icon: 'model1' },
  { key: 'model2', label: 'Model 2', sub: 'Application Rate', icon: 'model2' },
  { key: 'dispenser', label: 'ESP32 / Servo', sub: 'Dispenser', icon: 'dispenser' },
];

export default function ModelPipeline({ activeIndex = -1, compact = false }: Props) {
  return (
    <div className={`grain-overlay rounded-[2rem] bg-[#123B2A] ${compact ? 'p-5' : 'p-8'}`}>
      <div className="relative flex flex-col items-stretch gap-0 sm:flex-row sm:items-center sm:justify-between">
        {NODES.map((node, i) => {
          const Icon = ICONS[node.icon];
          const isActive = activeIndex === -1 || i <= activeIndex;
          const isCurrent = i === activeIndex;
          return (
            <div key={node.key} className="relative flex flex-1 flex-col items-center gap-3 py-3 sm:py-0">
              {/* connector line to next node */}
              {i < NODES.length - 1 && (
                <div className="absolute left-1/2 top-1/2 hidden h-[2px] w-full -translate-y-1/2 sm:block" style={{ zIndex: 0 }}>
                  <div className="h-full w-full bg-white/10" />
                  <motion.div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#66BB6A] to-[#A5D66A]"
                    initial={{ width: '0%' }}
                    animate={{ width: isActive && i < activeIndex ? '100%' : activeIndex === -1 ? ['0%', '100%', '0%'] : '0%' }}
                    transition={activeIndex === -1
                      ? { duration: 2.4, repeat: Infinity, delay: i * 0.3, ease: 'easeInOut' }
                      : { duration: 0.6, ease: 'easeOut' }}
                  />
                </div>
              )}
              {/* vertical connector for mobile */}
              {i < NODES.length - 1 && (
                <div className="absolute left-1/2 top-full h-3 w-[2px] -translate-x-1/2 bg-white/10 sm:hidden" />
              )}

              <motion.div
                animate={isCurrent ? { scale: [1, 1.08, 1] } : {}}
                transition={{ duration: 1.2, repeat: isCurrent ? Infinity : 0 }}
                className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border transition-colors ${
                  isActive
                    ? 'border-[#66BB6A] bg-[#174A32] text-[#A5D66A] shadow-[0_0_24px_rgba(102,187,106,0.35)]'
                    : 'border-white/10 bg-[#174A32]/60 text-white/30'
                }`}
              >
                <Icon size={compact ? 22 : 26} />
              </motion.div>
              <div className="z-10 text-center">
                <div className={`text-xs font-semibold sm:text-sm ${isActive ? 'text-[#F7F5EC]' : 'text-white/35'}`}>{node.label}</div>
                {node.sub && !compact && <div className={`text-[10px] ${isActive ? 'text-[#A5D66A]' : 'text-white/25'}`}>{node.sub}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
