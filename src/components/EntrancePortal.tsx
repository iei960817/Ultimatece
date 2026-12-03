import React, { useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { LogOut } from 'lucide-react';
import { useAtelier } from '../context/AtelierContext';
import { InlineEditable } from './admin/InlineEditable';

const ATELIER_EASE = [0.22, 1, 0.36, 1] as const;

const AMBIENT_PRISMS = [
  {
    id: 'prism-1',
    posClass: 'top-[14%] left-[8%] lg:left-[12%]',
    code: '01',
    zh: '3D 空间推演',
    en: '3D Spatial Mock-up',
    depth: 1.15,
    floatY: [-4, 5],
    duration: 5.8,
  },
  {
    id: 'prism-2',
    posClass: 'top-[18%] right-[8%] lg:right-[13%]',
    code: '02',
    zh: '建筑感花艺结构',
    en: 'Architectural Florals',
    depth: -1.1,
    floatY: [5, -4],
    duration: 6.4,
  },
  {
    id: 'prism-3',
    posClass: 'bottom-[16%] left-[9%] lg:left-[14%]',
    code: '03',
    zh: '光影比例校准',
    en: 'Lighting & Scale',
    depth: -0.95,
    floatY: [-5, 4],
    duration: 6.8,
  },
  {
    id: 'prism-4',
    posClass: 'bottom-[14%] right-[9%] lg:right-[12%]',
    code: '04',
    zh: '新山实景交付',
    en: 'JB Venue Realized',
    depth: 1.25,
    floatY: [4, -5],
    duration: 6.1,
  },
] as const;

export function EntrancePortal() {
  const { showEntrance, dismissEntrance, config, lang, isAdmin } = useAtelier();
  const [hoveredPrism, setHoveredPrism] = useState<string | null>(null);
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number } | null>(null);

  // Normalized cursor offsets (-1 .. 1) + viewport pixel coordinates for liquid glow
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);

  const smoothX = useSpring(normX, { stiffness: 90, damping: 22 });
  const smoothY = useSpring(normY, { stiffness: 90, damping: 22 });
  const smoothGlowX = useSpring(glowX, { stiffness: 120, damping: 26 });
  const smoothGlowY = useSpring(glowY, { stiffness: 120, damping: 26 });

  const outerRingX = useTransform(smoothX, [-1, 1], [-18, 18]);
  const outerRingY = useTransform(smoothY, [-1, 1], [-18, 18]);
  const midRingX = useTransform(smoothX, [-1, 1], [11, -11]);
  const midRingY = useTransform(smoothY, [-1, 1], [11, -11]);
  const innerRingX = useTransform(smoothX, [-1, 1], [-6, 6]);
  const innerRingY = useTransform(smoothY, [-1, 1], [-6, 6]);

  const liquidHalo = useMotionTemplate`radial-gradient(460px circle at ${smoothGlowX}% ${smoothGlowY}%, rgba(255, 255, 255, 0.92), rgba(230, 236, 242, 0.45) 42%, transparent 72%)`;

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const rx = (event.clientX - rect.left) / rect.width;
    const ry = (event.clientY - rect.top) / rect.height;
    normX.set(rx * 2 - 1);
    normY.set(ry * 2 - 1);
    glowX.set(rx * 100);
    glowY.set(ry * 100);
  };

  const handlePortalClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isAdmin) return;
    setRipple({ x: event.clientX, y: event.clientY, key: Date.now() });
    dismissEntrance();
  };

  return (
    <AnimatePresence>
      {showEntrance && (
        <motion.div
          key="entrance-portal"
          data-testid="entrance-portal"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'zh-CN' ? '品牌入场门户' : 'Atelier Entrance Portal'}
          onPointerMove={handlePointerMove}
          onClick={handlePortalClick}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.48, ease: ATELIER_EASE }}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-alabaster/95 backdrop-blur-2xl px-6 select-none overflow-hidden ${
            isAdmin ? 'cursor-default' : 'cursor-pointer'
          }`}
        >
          {/* Cursor-following Liquid Glass Specular Wash */}
          <motion.div
            aria-hidden="true"
            style={{ background: liquidHalo }}
            className="pointer-events-none absolute inset-0"
          />

          {/* Ambient Glacial Veil Aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="h-[460px] w-[460px] sm:h-[640px] sm:w-[640px] rounded-full bg-glacial/70 blur-3xl opacity-70" />
          </div>

          {/* Admin-only quick exit button when replaying portal in Edit Mode */}
          {isAdmin && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismissEntrance();
              }}
              className="btn-glass fixed top-5 right-5 z-20 min-h-[40px] px-4 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{lang === 'zh-CN' ? '退出入场页预览' : 'Close Preview'}</span>
            </button>
          )}

          {/* Parallax Architectural Concentric Rings & Orbiting Luminous Nodes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="relative flex items-center justify-center w-[300px] h-[300px] sm:w-[500px] sm:h-[500px]">
              {/* Outer Parallax Ring + Orbiting Pearl */}
              <motion.div
                style={{ x: outerRingX, y: outerRingY }}
                className="absolute inset-0 rounded-full border border-mist/25"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-0"
                >
                  <span className="absolute -top-1 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-ceramic border border-mist/40 shadow-[0_0_12px_rgba(255,255,255,0.95)]" />
                </motion.div>
              </motion.div>

              {/* Middle Parallax Ring + Counter-Orbiting Pearl */}
              <motion.div
                style={{ x: midRingX, y: midRingY }}
                className="absolute inset-10 sm:inset-16 rounded-full border border-mist/20"
              >
                <motion.div
                  animate={{ rotate: -360 }}
                  transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-0"
                >
                  <span className="absolute top-1/2 -right-1 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-slateAccent/55" />
                </motion.div>
              </motion.div>

              {/* Inner Parallax Ring */}
              <motion.div
                style={{ x: innerRingX, y: innerRingY }}
                className="absolute inset-20 sm:inset-32 rounded-full border border-mist/15"
              />

              {/* Cardinal Degree Markers */}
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

          {/* 4 Interactive Floating Frosted-Glass Spatial Prisms Around Outer Perimeter */}
          <div className="hidden md:block pointer-events-none absolute inset-0 z-10">
            {AMBIENT_PRISMS.map((prism) => {
              const isHovered = hoveredPrism === prism.id;
              return (
                <motion.div
                  key={prism.id}
                  style={{
                    x: prism.depth > 0 ? outerRingX : midRingX,
                    y: prism.depth > 0 ? outerRingY : midRingY,
                  }}
                  className={`pointer-events-none absolute ${prism.posClass}`}
                >
                  <motion.div
                    data-testid={`entrance-${prism.id}`}
                    animate={{ y: [...prism.floatY] }}
                    transition={{
                      y: {
                        duration: prism.duration,
                        repeat: Infinity,
                        repeatType: 'reverse',
                        ease: 'easeInOut',
                      },
                    }}
                    onMouseEnter={() => setHoveredPrism(prism.id)}
                    onMouseLeave={() => setHoveredPrism((cur) => (cur === prism.id ? null : cur))}
                    className={`pointer-events-auto rounded-full px-4 py-2.5 glass-pill transition-all duration-300 flex items-center gap-2.5 ${
                      isHovered
                        ? 'bg-ceramic/95 scale-105 shadow-pearl-lg border-white'
                        : 'bg-ceramic/55 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-colors ${
                        isHovered ? 'bg-slateAccent' : 'bg-mist'
                      }`}
                    />
                    <span className="tabular-num text-[10px] font-mono text-mist">
                      {prism.code}
                    </span>
                    <span className="text-xs font-medium text-charcoal tracking-wide">
                      {lang === 'zh-CN' ? prism.zh : prism.en}
                    </span>
                  </motion.div>
                </motion.div>
              );
            })}
          </div>

          {/* Center Minimalist Glowing Origin Point + Editorial Brand Typography (No Button) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.5, ease: ATELIER_EASE }}
            className="relative z-10 flex flex-col items-center text-center max-w-xl"
          >
            {/* Minimalist Center Origin Dot (No large white circle or compass needle) */}
            <div className="relative mb-9 flex items-center justify-center">
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.9, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute h-8 w-8 rounded-full border border-slateAccent/25"
              />
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.35, 1], opacity: [0.65, 0.25, 0.65] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute h-5 w-5 rounded-full bg-ceramic/90 blur-[2px]"
              />
              <span className="relative h-2.5 w-2.5 rounded-full bg-slateAccent shadow-[0_0_16px_rgba(28,33,40,0.28)]" />
            </div>

            <p className="tabular-num text-[11px] sm:text-xs uppercase tracking-[0.24em] text-mist mb-3">
              JOHOR BAHRU · {config.brandContact.coordinates}
            </p>

            <InlineEditable
              textKey="brand.name"
              as="h1"
              className="font-display text-2xl sm:text-4xl lg:text-[42px] font-semibold tracking-[0.16em] text-charcoal"
            />

            <p className="mt-2 font-display text-xs sm:text-sm tracking-[0.22em] text-graphite">
              {lang === 'zh-CN' ? '婚礼空间美学工作室' : 'BESPOKE WEDDING SPATIAL STUDIO'}
            </p>

            <InlineEditable
              textKey="entrance.subtitle"
              as="p"
              className="mt-4 text-sm sm:text-base text-graphite max-w-md leading-relaxed"
            />

            {/* Whisper-light breathing typography cue instead of a specific button */}
            <motion.div
              animate={{ opacity: [0.55, 1, 0.55] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="mt-10 flex items-center gap-2.5 text-xs tracking-[0.24em] uppercase text-slateAccent/85"
            >
              <span className="h-px w-6 bg-mist/50" />
              <InlineEditable textKey="entrance.cta" as="span" />
              <span className="h-px w-6 bg-mist/50" />
            </motion.div>
          </motion.div>

          {/* Liquid Ripple on Click */}
          {ripple && (
            <motion.span
              key={ripple.key}
              aria-hidden="true"
              initial={{ scale: 0, opacity: 0.7 }}
              animate={{ scale: 16, opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              style={{ left: ripple.x, top: ripple.y }}
              className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 h-16 w-16 rounded-full border border-slateAccent/35 bg-ceramic/40"
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
