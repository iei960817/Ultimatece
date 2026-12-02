import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Compass } from 'lucide-react';
import { useAtelier } from '../context/AtelierContext';
import { InlineEditable } from './admin/InlineEditable';

const ATELIER_EASE = [0.22, 1, 0.36, 1] as const;

export function EntrancePortal() {
  const { showEntrance, dismissEntrance, config, lang } = useAtelier();

  return (
    <AnimatePresence>
      {showEntrance && (
        <motion.div
          key="entrance-portal"
          data-testid="entrance-portal"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'zh-CN' ? '品牌入场门户' : 'Atelier Entrance Portal'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.45, ease: ATELIER_EASE }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-alabaster/95 backdrop-blur-2xl px-6 select-none overflow-hidden"
        >
          {/* Ambient Glacial Veil radial wash */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="h-[420px] w-[420px] sm:h-[580px] sm:w-[580px] rounded-full bg-glacial/80 blur-3xl opacity-75" />
          </div>

          {/* Ultra-thin concentric architectural rings & cardinal degree markers */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[440px] sm:h-[440px]">
              <div className="absolute inset-0 rounded-full border border-mist/25" />
              <div className="absolute inset-8 sm:inset-14 rounded-full border border-mist/20" />
              <div className="absolute inset-16 sm:inset-28 rounded-full border border-mist/15" />

              <span className="absolute -top-6 left-1/2 -translate-x-1/2 tabular-num text-[11px] tracking-[0.22em] text-mist">
                000°
              </span>
              <span className="absolute top-1/2 -right-10 -translate-y-1/2 tabular-num text-[11px] tracking-[0.22em] text-mist">
                090°
              </span>
              <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 tabular-num text-[11px] tracking-[0.22em] text-mist">
                180°
              </span>
              <span className="absolute top-1/2 -left-10 -translate-y-1/2 tabular-num text-[11px] tracking-[0.22em] text-mist">
                270°
              </span>
            </div>
          </div>

          {/* Centered glowing frosted glass origin + brand typography + CTA */}
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.5, ease: ATELIER_EASE }}
            className="relative z-10 flex flex-col items-center text-center max-w-xl"
          >
            <div className="relative mb-8 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute h-44 w-44 sm:h-52 sm:w-52 rounded-full bg-ceramic/80 blur-2xl"
              />
              <div className="relative h-32 w-32 sm:h-40 sm:w-40 rounded-full glass-pearl flex flex-col items-center justify-center shadow-pearl-lg">
                <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full border border-white/95 bg-ceramic/75 flex items-center justify-center">
                  <Compass className="w-7 h-7 sm:w-8 sm:h-8 text-slateAccent stroke-[1.35]" />
                </div>
              </div>
            </div>

            <p className="tabular-num text-[11px] sm:text-xs uppercase tracking-[0.24em] text-mist mb-3">
              JOHOR BAHRU · {config.brandContact.coordinates}
            </p>

            <InlineEditable
              textKey="brand.name"
              as="h1"
              className="font-display text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-[0.14em] text-charcoal"
            />

            <p className="mt-2 font-display text-xs sm:text-sm tracking-[0.22em] text-graphite">
              {lang === 'zh-CN' ? '婚礼空间美学工作室' : 'BESPOKE WEDDING SPATIAL STUDIO'}
            </p>

            <InlineEditable
              textKey="entrance.subtitle"
              as="p"
              className="mt-4 text-sm sm:text-base text-graphite max-w-md leading-relaxed"
            />

            <button
              type="button"
              onClick={dismissEntrance}
              data-testid="entrance-enter-btn"
              className="btn-slate mt-8 min-h-[44px] px-8 py-3 text-sm font-medium tracking-wide inline-flex items-center gap-3 shadow-pearl"
            >
              <InlineEditable textKey="entrance.cta" as="span" />
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
