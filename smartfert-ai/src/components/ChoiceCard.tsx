import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface Props {
  label: string;
  img?: string;
  emoji?: string;
  description?: string;
  selected: boolean;
  onSelect: () => void;
}

export default function ChoiceCard({ label, img, emoji, description, selected, onSelect }: Props) {
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -3 }}
      className={`focus-ring group relative flex flex-col overflow-hidden rounded-[1.5rem] border-2 bg-white text-left shadow-sm transition-colors ${
        selected ? 'border-[#2E7D32] shadow-[0_0_0_4px_rgba(46,125,50,0.12)]' : 'border-transparent hover:border-[#A5D66A]'
      }`}
      aria-pressed={selected}
    >
      {img && (
        <div className="relative h-28 w-full overflow-hidden sm:h-32">
          <img
            src={img}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
        </div>
      )}
      {emoji && !img && (
        <div className="flex h-24 items-center justify-center bg-[#F7F5EC] text-5xl sm:h-28">{emoji}</div>
      )}
      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <span className="font-[var(--font-display)] text-base font-semibold text-[#123B2A]">{label}</span>
        {description && <span className="text-xs leading-snug text-[#123B2A]/60">{description}</span>}
      </div>
      {selected && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#2E7D32] text-white shadow"
        >
          <Check size={14} strokeWidth={3} />
        </motion.span>
      )}
    </motion.button>
  );
}
