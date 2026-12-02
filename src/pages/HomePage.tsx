import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { useAtelier } from '../context/AtelierContext';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import { formatRm } from '../utils/whatsapp';
import { InlineEditable } from '../components/admin/InlineEditable';

const ATELIER_EASE = [0.22, 1, 0.36, 1] as const;

export interface HomePageProps {
  onNavigate: (path: '/portfolio' | '/packages' | '/about') => void;
}

interface HeroSlideMeta {
  id: string;
  workId: string;
  badgeKey: string;
  titleKey: string;
  descKey: string;
  ctaKey: string;
  selectorKey: string;
  ctaPath: '/portfolio' | '/packages';
  secondaryPath: '/portfolio' | '/packages';
  secondaryKey: string;
}

const HERO_SLIDES: HeroSlideMeta[] = [
  {
    id: 'scenography',
    workId: 'preset-work-15',
    badgeKey: 'home.pillar1Badge',
    titleKey: 'home.pillar1Title',
    descKey: 'home.pillar1Desc',
    ctaKey: 'home.pillar1Cta',
    selectorKey: 'home.pillar1Selector',
    ctaPath: '/portfolio',
    secondaryPath: '/packages',
    secondaryKey: 'home.ctaPackages',
  },
  {
    id: 'balloon-fx',
    workId: 'preset-work-05',
    badgeKey: 'home.pillar2Badge',
    titleKey: 'home.pillar2Title',
    descKey: 'home.pillar2Desc',
    ctaKey: 'home.pillar2Cta',
    selectorKey: 'home.pillar2Selector',
    ctaPath: '/packages',
    secondaryPath: '/portfolio',
    secondaryKey: 'home.ctaPortfolio',
  },
  {
    id: 'instant-print',
    workId: 'preset-work-51',
    badgeKey: 'home.pillar3Badge',
    titleKey: 'home.pillar3Title',
    descKey: 'home.pillar3Desc',
    ctaKey: 'home.pillar3Cta',
    selectorKey: 'home.pillar3Selector',
    ctaPath: '/packages',
    secondaryPath: '/portfolio',
    secondaryKey: 'home.ctaPortfolio',
  },
];

const WORKFLOW_STEPS = [
  { num: '01', titleKey: 'home.step1Title', descKey: 'home.step1Desc' },
  { num: '02', titleKey: 'home.step2Title', descKey: 'home.step2Desc' },
  { num: '03', titleKey: 'home.step3Title', descKey: 'home.step3Desc' },
  { num: '04', titleKey: 'home.step4Title', descKey: 'home.step4Desc' },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const { config, lang, portfolioWorks, comparePairs } = useAtelier();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoplayPaused, setIsAutoplayPaused] = useState(false);

  useEffect(() => {
    if (isAutoplayPaused) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isAutoplayPaused, activeIndex]);

  const activeSlide = HERO_SLIDES[activeIndex];
  const activeWork =
    portfolioWorks.find((w) => w.id === activeSlide.workId) ??
    portfolioWorks[activeIndex] ??
    portfolioWorks[0];

  const heroImageUrl = useResolvedMedia(activeWork?.imageRef ?? '');
  const primaryPair = comparePairs[0];
  const pairConceptUrl = useResolvedMedia(primaryPair?.conceptRef ?? '');
  const pairActualUrl = useResolvedMedia(primaryPair?.actualRef ?? '');
  const packagePreviewWork =
    portfolioWorks.find((w) => w.id === 'preset-work-35') ?? portfolioWorks[0];
  const packagePreviewUrl = useResolvedMedia(packagePreviewWork?.imageRef ?? '');

  const minPackagePrice =
    config.packages.length > 0
      ? Math.min(...config.packages.map((p) => p.priceRm))
      : 6800;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <div className="max-w-atelier mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-10">
      {/* Top Editorial Header Row */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-2">
        <div className="space-y-3 max-w-3xl">
          <div className="inline-flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-slateAccent" aria-hidden="true" />
            <InlineEditable
              textKey="home.eyebrow"
              as="span"
              className="tabular-num text-xs uppercase tracking-[0.18em] text-mist font-mono"
            />
          </div>

          <InlineEditable
            textKey="home.headline"
            as="h1"
            className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-charcoal leading-[1.15]"
          />

          <InlineEditable
            textKey="home.subheadline"
            as="p"
            multiline
            className="text-sm sm:text-base text-graphite max-w-[65ch] leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap lg:flex-col lg:items-end gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-mist tabular-num shrink-0">
          <span>{config.brandContact.coordinates}</span>
          <span>
            3D TO REALITY · {portfolioWorks.length} {lang === 'zh-CN' ? '套实景作品' : 'REAL WORKS'}
          </span>
        </div>
      </section>

      {/* Asymmetric Split Hero Showcase */}
      <section
        aria-label={lang === 'zh-CN' ? '核心服务视觉展示' : 'Core Services Showcase'}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {/* Left Frosted Pearl Card */}
        <div className="lg:col-span-5 glass-pearl-lg p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <span
                data-testid="hero-slide-counter"
                className="tabular-num text-sm font-semibold text-charcoal"
              >
                0{activeIndex + 1} <span className="text-mist font-normal">/ 0{HERO_SLIDES.length}</span>
              </span>

              <span className="glass-pill px-3 py-1 text-[11px] font-mono uppercase tracking-[0.14em] text-slateAccent">
                <InlineEditable textKey={activeSlide.badgeKey} as="span" />
              </span>
            </div>

            <div className="space-y-2.5 min-h-[112px]">
              <InlineEditable
                textKey={activeSlide.titleKey}
                as="h2"
                className="font-display text-2xl sm:text-3xl font-semibold text-charcoal"
              />
              <InlineEditable
                textKey={activeSlide.descKey}
                as="p"
                multiline
                className="text-sm text-graphite leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="hero-primary-cta"
                onClick={() => onNavigate(activeSlide.ctaPath)}
                className="btn-slate min-h-[44px] px-6 text-sm font-medium inline-flex items-center gap-2.5"
              >
                <InlineEditable textKey={activeSlide.ctaKey} as="span" />
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                data-testid="hero-secondary-cta"
                onClick={() => onNavigate(activeSlide.secondaryPath)}
                className="btn-glass min-h-[44px] px-5 text-xs sm:text-sm font-medium"
              >
                <InlineEditable textKey={activeSlide.secondaryKey} as="span" />
              </button>
            </div>
          </div>

          {/* Interactive 3-Pillar Selector + Autoplay & Arrow Controls */}
          <div className="space-y-4 pt-4 border-t border-mist/20">
            <div className="space-y-2" role="tablist" aria-label="Service Pillars">
              {HERO_SLIDES.map((slide, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`hero-pillar-tab-${index}`}
                    onClick={() => setActiveIndex(index)}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-ceramic text-charcoal shadow-sm border border-white'
                        : 'text-graphite hover:bg-ceramic/55 hover:text-charcoal'
                    }`}
                  >
                    <InlineEditable textKey={slide.selectorKey} as="span" />
                    <span
                      aria-hidden="true"
                      className={`h-1.5 rounded-full transition-all ${
                        isActive ? 'w-6 bg-slateAccent' : 'w-1.5 bg-mist/40'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                data-testid="hero-autoplay-toggle"
                onClick={() => setIsAutoplayPaused((prev) => !prev)}
                aria-label={
                  isAutoplayPaused
                    ? lang === 'zh-CN'
                      ? '恢复自动轮播'
                      : 'Resume autoplay'
                    : lang === 'zh-CN'
                      ? '暂停自动轮播'
                      : 'Pause autoplay'
                }
                className="btn-glass min-h-[44px] px-3.5 text-[11px] font-mono uppercase tracking-[0.16em] text-graphite inline-flex items-center gap-2"
              >
                {isAutoplayPaused ? (
                  <Play className="w-3.5 h-3.5 text-slateAccent" />
                ) : (
                  <Pause className="w-3.5 h-3.5 text-slateAccent" />
                )}
                <span className="tabular-num">
                  {isAutoplayPaused ? 'PAUSED' : 'AUTOPLAY'} · 0{activeIndex + 1}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="hero-prev-btn"
                  onClick={handlePrev}
                  aria-label={lang === 'zh-CN' ? '上一个服务展示' : 'Previous showcase slide'}
                  className="btn-glass h-11 w-11 min-h-[44px] min-w-[44px] inline-flex items-center justify-center"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  data-testid="hero-next-btn"
                  onClick={handleNext}
                  aria-label={lang === 'zh-CN' ? '下一个服务展示' : 'Next showcase slide'}
                  className="btn-glass h-11 w-11 min-h-[44px] min-w-[44px] inline-flex items-center justify-center"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Rounded Portfolio Visual Frame */}
        <div className="lg:col-span-7 relative rounded-glass-lg overflow-hidden border border-white/90 shadow-pearl-lg min-h-[340px] sm:min-h-[460px] lg:min-h-[540px] bg-ceramic/50">
          {activeWork && heroImageUrl && (
            <motion.img
              key={activeWork.id}
              src={heroImageUrl}
              alt={activeWork.title[lang]}
              initial={{ opacity: 0.45, scale: 1.015 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: ATELIER_EASE }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          {/* Top-right frosted badge */}
          <div className="absolute top-4 right-4 glass-pill px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-charcoal">
            3D TO REALITY · JB
          </div>

          {/* Bottom frosted metadata bar */}
          {activeWork && (
            <div className="absolute inset-x-4 bottom-4 glass-pill px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-medium text-charcoal truncate">
                  {activeWork.title[lang]}
                </p>
                <p className="tabular-num text-[11px] text-graphite truncate">
                  {activeWork.venue || 'Johor Bahru'}
                  {activeWork.widthFt && activeWork.heightFt
                    ? ` · ${activeWork.widthFt}×${activeWork.heightFt}ft`
                    : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/portfolio')}
                className="btn-slate min-h-[44px] px-4 text-xs font-medium shrink-0 inline-flex items-center gap-1.5"
              >
                <span className="tabular-num">
                  {portfolioWorks.length} {lang === 'zh-CN' ? '实景案例' : 'WORKS'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 4-Step JB Architectural Workflow Strip */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <InlineEditable
            textKey="home.workflowHeading"
            as="h2"
            className="font-display text-xl sm:text-2xl font-semibold text-charcoal"
          />
          <span className="tabular-num text-xs font-mono uppercase tracking-[0.18em] text-mist">
            JOHOR BAHRU WORKFLOW
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WORKFLOW_STEPS.map((step) => (
            <div key={step.num} className="glass-pearl p-5 sm:p-6 space-y-2.5">
              <span className="tabular-num inline-flex items-center rounded-full bg-glacial px-2.5 py-0.5 text-[11px] font-mono text-slateAccent">
                STEP {step.num}
              </span>
              <InlineEditable
                textKey={step.titleKey}
                as="h3"
                className="font-display text-base sm:text-lg font-semibold text-charcoal"
              />
              <InlineEditable
                textKey={step.descKey}
                as="p"
                multiline
                className="text-xs sm:text-sm text-graphite leading-relaxed"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Asymmetric Portfolio & Packages Preview Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Portfolio & 3D Compare Preview */}
        <div className="lg:col-span-7 glass-pearl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <InlineEditable
                textKey="home.previewPortfolioTag"
                as="span"
                className="text-[11px] font-mono uppercase tracking-[0.16em] text-mist"
              />
              <span className="glass-pill px-3 py-1 text-[11px] font-mono text-charcoal tabular-num">
                {portfolioWorks.length} WORKS · {comparePairs.length} 3D PAIRS
              </span>
            </div>

            <InlineEditable
              textKey="home.previewPortfolioTitle"
              as="h3"
              className="font-display text-2xl font-semibold text-charcoal"
            />
            <InlineEditable
              textKey="home.previewPortfolioDesc"
              as="p"
              multiline
              className="text-sm text-graphite leading-relaxed max-w-[65ch]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="relative rounded-glass-sm overflow-hidden border border-white/90 aspect-[16/10] bg-ceramic/50">
              {pairConceptUrl && (
                <img
                  src={pairConceptUrl}
                  alt={lang === 'zh-CN' ? '3D 提案效果图' : '3D Concept Render'}
                  className="w-full h-full object-cover"
                />
              )}
              <span className="absolute bottom-2.5 left-2.5 glass-pill px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-charcoal">
                3D CONCEPT
              </span>
            </div>
            <div className="relative rounded-glass-sm overflow-hidden border border-white/90 aspect-[16/10] bg-ceramic/50">
              {pairActualUrl && (
                <img
                  src={pairActualUrl}
                  alt={lang === 'zh-CN' ? '现场实景交付图' : 'Actual Ballroom Setup'}
                  className="w-full h-full object-cover"
                />
              )}
              <span className="absolute bottom-2.5 left-2.5 glass-pill px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-charcoal">
                REAL SETUP
              </span>
            </div>
          </div>

          <div>
            <button
              type="button"
              data-testid="home-preview-portfolio-btn"
              onClick={() => onNavigate('/portfolio')}
              className="btn-slate min-h-[44px] px-6 text-sm font-medium inline-flex items-center gap-2.5"
            >
              <InlineEditable textKey="home.ctaPortfolio" as="span" />
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Transparent RM Packages Preview */}
        <div className="lg:col-span-5 glass-pearl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <InlineEditable
                textKey="home.previewPackagesTag"
                as="span"
                className="text-[11px] font-mono uppercase tracking-[0.16em] text-mist"
              />
              <span className="glass-pill px-3 py-1 text-[11px] font-mono font-semibold text-charcoal tabular-num">
                {formatRm(minPackagePrice)}+
              </span>
            </div>

            <InlineEditable
              textKey="home.previewPackagesTitle"
              as="h3"
              className="font-display text-2xl font-semibold text-charcoal"
            />
            <InlineEditable
              textKey="home.previewPackagesDesc"
              as="p"
              multiline
              className="text-sm text-graphite leading-relaxed"
            />
          </div>

          <div className="relative rounded-glass-sm overflow-hidden border border-white/90 aspect-[16/10] bg-ceramic/50">
            {packagePreviewUrl && (
              <img
                src={packagePreviewUrl}
                alt={packagePreviewWork?.title[lang] ?? 'Package Showcase'}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 glass-pill px-3.5 py-1.5 flex items-center justify-between text-[11px]">
              <span className="font-medium text-charcoal">
                {lang === 'zh-CN' ? '配套 A / C / D · 19 项加购' : 'Packages A / C / D · 19 Add-ons'}
              </span>
              <span className="tabular-num font-mono text-slateAccent">
                {formatRm(minPackagePrice)}
              </span>
            </div>
          </div>

          <div>
            <button
              type="button"
              data-testid="home-preview-packages-btn"
              onClick={() => onNavigate('/packages')}
              className="btn-glass min-h-[44px] px-6 text-sm font-medium inline-flex items-center gap-2.5"
            >
              <InlineEditable textKey="home.ctaPackages" as="span" />
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
