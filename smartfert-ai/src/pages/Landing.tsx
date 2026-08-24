import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Cpu, FlaskConical, Gauge, Wifi } from 'lucide-react';
import ModelPipeline from '../components/ModelPipeline';

export default function Landing() {
  const { t } = useTranslation();

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#123B2A]">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?q=80&w=1800&auto=format&fit=crop"
            alt=""
            className="h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#123B2A]/80 via-[#123B2A]/70 to-[#123B2A]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#123B2A]/60 via-transparent to-[#123B2A]/40" />
        </div>

        {/* floating particles */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {[...Array(10)].map((_, i) => (
            <motion.span
              key={i}
              className="absolute h-1.5 w-1.5 rounded-full bg-[#A5D66A]/60"
              style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%` }}
              animate={{ y: [0, -24, 0], opacity: [0.3, 0.9, 0.3] }}
              transition={{ duration: 6 + i, repeat: Infinity, delay: i * 0.4 }}
            />
          ))}
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-8 px-4 pb-16 pt-14 sm:px-6 md:grid-cols-[1.15fr_0.85fr] md:pb-28 md:pt-24 lg:px-8">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-[#A5D66A]"
            >
              <Wifi size={13} /> AI + IoT Precision Agriculture
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="font-[var(--font-display)] text-3xl font-semibold leading-[1.08] text-[#F7F5EC] sm:text-5xl lg:text-6xl"
            >
              {t('landing.heading1')}<br />
              <span className="text-[#A5D66A]">{t('landing.heading2')}</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mt-6 max-w-xl text-base leading-relaxed text-[#E8DDC7]/90 sm:text-lg"
            >
              {t('landing.subtitle')}
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Link to="/farm-input" className="focus-ring inline-flex items-center gap-2 rounded-full bg-[#2E7D32] px-6 py-3.5 text-sm font-semibold text-white transition-transform hover:scale-[1.03] hover:bg-[#66BB6A]">
                {t('landing.ctaPrimary')} <ArrowRight size={16} />
              </Link>
              <a href="#pipeline" className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-sm font-semibold text-[#F7F5EC] transition-colors hover:bg-white/10">
                {t('landing.ctaSecondary')}
              </a>
            </motion.div>
          </div>

          {/* Floating glass info card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            whileHover={{ y: -4 }}
            className="self-start justify-self-center rounded-[1.75rem] border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-xl sm:p-6 md:justify-self-end md:-rotate-1"
          >
            <div className="mb-4 text-xs font-semibold uppercase tracking-widest text-[#A5D66A]">🌱 {t('landing.cardTitle')}</div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-4 text-[#F7F5EC]">
              <div>
                <dt className="text-xs text-white/50">{t('landing.crop')}</dt>
                <dd className="font-[var(--font-display)] text-lg font-medium">Rice</dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">{t('landing.soil')}</dt>
                <dd className="font-[var(--font-display)] text-lg font-medium">Loamy</dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">{t('landing.esp32')}</dt>
                <dd className="flex items-center gap-1.5 text-sm font-medium text-[#66BB6A]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#66BB6A]" /> {t('landing.connected')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">{t('landing.aiModels')}</dt>
                <dd className="text-sm font-medium text-[#66BB6A]">{t('landing.active')}</dd>
              </div>
            </dl>
          </motion.div>
        </div>
      </section>

      {/* PIPELINE — signature element */}
      <section id="pipeline" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#2E7D32]">How it works</span>
          <h2 className="mt-2 font-[var(--font-display)] text-3xl font-semibold text-[#123B2A]">Data → prediction → dispensing</h2>
          <p className="mt-2 text-[#123B2A]/65">
            Farmer inputs, ESP32 sensor data and weather conditions feed Model 1, which predicts N, P and K. Those predictions
            feed Model 2 alongside the farmer's fertilizer choice to predict the application rate — which can then be sent to
            the ESP32-driven servo dispenser.
          </p>
        </div>
        <ModelPipeline activeIndex={-1} />
      </section>

      {/* FEATURE STRIP */}
      <section className="bg-[#F7F5EC] py-16">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { icon: Cpu, title: 'Live ESP32 sensors', body: 'Temperature, humidity and soil moisture streamed from the field.' },
            { icon: FlaskConical, title: 'Model 1 — NPK', body: 'Predicts nitrogen, phosphorus and potassium from combined inputs.' },
            { icon: Gauge, title: 'Model 2 — Rate', body: 'Predicts the application rate using your chosen fertilizer type.' },
            { icon: Wifi, title: 'Servo dispenser', body: 'Sends the predicted quantity to the ESP32-driven hardware.' },
          ].map((f) => (
            <div key={f.title} className="rounded-[1.5rem] border border-[#123B2A]/8 bg-white p-6">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#2E7D32]/10 text-[#2E7D32]">
                <f.icon size={20} />
              </div>
              <h3 className="font-[var(--font-display)] text-base font-semibold text-[#123B2A]">{f.title}</h3>
              <p className="mt-1.5 text-sm text-[#123B2A]/60">{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
