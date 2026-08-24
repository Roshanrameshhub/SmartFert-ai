import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X, LayoutDashboard, Sprout, Radio, FlaskConical, Pipette, History } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import LanguageSwitcher from './LanguageSwitcher';
import StatusBadge from './StatusBadge';
import Logo from './Logo';

export default function Navbar() {
  const { t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { to: '/dashboard',  label: t('nav.dashboard'),  icon: LayoutDashboard },
    { to: '/farm-input', label: t('nav.farmInput'),   icon: Sprout },
    { to: '/sensors',    label: t('nav.sensors'),     icon: Radio },
    { to: '/prediction', label: t('nav.prediction'),  icon: FlaskConical },
    { to: '/dispenser',  label: t('nav.dispenser'),   icon: Pipette },
    { to: '/history',    label: t('nav.history'),     icon: History },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled ? 'bg-[#123B2A]/90 shadow-lg backdrop-blur-md' : 'bg-[#123B2A]'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <NavLink to="/" className="focus-ring flex items-center gap-2 rounded-lg">
          <Logo size={30} />
          <span className="font-[var(--font-display)] text-lg font-semibold text-[#F7F5EC]">SmartFert AI</span>
        </NavLink>

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `focus-ring rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-white/10 text-[#A5D66A]' : 'text-[#E8DDC7] hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <StatusBadge online={true} onLabel={t('nav.esp32Connected')} offLabel={t('nav.esp32Offline')} size="sm" />
          <LanguageSwitcher dark />
          <button
            onClick={() => navigate('/farm-input')}
            className="focus-ring rounded-full bg-[#2E7D32] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#66BB6A]"
          >
            {t('nav.startPrediction')}
          </button>
        </div>

        <button
          className="focus-ring rounded-lg p-2 text-[#F7F5EC] lg:hidden"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X /> : <Menu />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-[#123B2A] lg:hidden"
          >
            <div className="flex flex-col gap-1 px-4 pb-4">
              {links.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `focus-ring rounded-xl px-3 py-2.5 text-base font-medium ${
                      isActive ? 'bg-white/10 text-[#A5D66A]' : 'text-[#E8DDC7]'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
              <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3">
                <StatusBadge online={true} onLabel={t('nav.esp32Connected')} offLabel={t('nav.esp32Offline')} size="sm" />
                <LanguageSwitcher dark />
              </div>
              <button
                onClick={() => { setMobileOpen(false); navigate('/farm-input'); }}
                className="focus-ring mt-2 rounded-full bg-[#2E7D32] px-4 py-2.5 text-sm font-semibold text-white"
              >
                {t('nav.startPrediction')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* mobile bottom nav — all 6 links with icons */}
      <nav className="bottom-nav-safe fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[#123B2A]/10 bg-white/95 px-1 pt-1 backdrop-blur-md lg:hidden">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) =>
              `focus-ring flex flex-1 flex-col items-center gap-0.5 rounded-xl px-0.5 py-1.5 text-center transition-colors ${
                isActive ? 'text-[#2E7D32]' : 'text-[#123B2A]/50'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <l.icon size={18} strokeWidth={isActive ? 2.5 : 1.8} />
                <span className="max-w-full truncate text-[9.5px] font-medium leading-none">{l.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
