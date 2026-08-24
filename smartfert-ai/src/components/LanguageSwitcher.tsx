import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const LANGS: { code: 'en' | 'ta' | 'hi'; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिन्दी' },
];

export default function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const change = (code: string) => {
    i18n.changeLanguage(code);
    localStorage.setItem('smartfert_lang', code);
    setOpen(false);
  };

  const current = LANGS.find((l) => l.code === i18n.language) ?? LANGS[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={`focus-ring flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
          dark ? 'text-[#F7F5EC] hover:bg-white/10' : 'text-[#123B2A] hover:bg-[#123B2A]/5'
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <Globe size={16} />
        {current.label}
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            role="listbox"
            className="absolute right-0 z-50 mt-2 w-40 overflow-hidden rounded-2xl border border-[#123B2A]/10 bg-white p-1 shadow-xl"
          >
            {LANGS.map((l) => (
              <li key={l.code}>
                <button
                  onClick={() => change(l.code)}
                  className="focus-ring flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[#123B2A] hover:bg-[#A5D66A]/20"
                  role="option"
                  aria-selected={l.code === current.code}
                >
                  {l.label}
                  {l.code === current.code && <Check size={14} className="text-[#2E7D32]" />}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
