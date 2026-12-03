import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Layers,
  Maximize2,
  Plus,
  RotateCw,
  Rows2,
  X,
} from 'lucide-react';
import { useResolvedMedia } from '../../hooks/useResolvedMedia';
import type { ComparePair, Lang } from '../../types/atelier';

type ViewMode = 'compare' | 'stack' | '3d' | 'actual';

interface CompareStageCanvasProps {
  pair: ComparePair;
  lang: Lang;
  mode: ViewMode;
  position: number;
  onChangePosition: (pos: number) => void;
  isFullscreen?: boolean;
  rotated?: boolean;
  onToggleFullscreen?: () => void;
}

function CompareStageCanvas({
  pair,
  lang,
  mode,
  position,
  onChangePosition,
  isFullscreen = false,
  rotated = false,
  onToggleFullscreen,
}: CompareStageCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const conceptUrl = useResolvedMedia(pair.conceptRef);
  const actualUrl = useResolvedMedia(pair.actualRef);

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      // When stage container is rotated +90deg clockwise, visual left->right maps to screen top->bottom (clientY)
      const pct = rotated
        ? ((clientY - rect.top) / rect.height) * 100
        : ((clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      onChangePosition(clamped);
    },
    [onChangePosition, rotated]
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'compare') return;
    if ((event.target as HTMLElement | null)?.closest('button')) return;
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromPointer(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || mode !== 'compare') return;
    updateFromPointer(event.clientX, event.clientY);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  // Top-Bottom Stack Mode (uncropped side-by-side vertically for phones)
  if (mode === 'stack') {
    return (
      <div
        data-testid={isFullscreen ? 'compare-stack-fullscreen' : 'compare-stack-stage'}
        className={`grid gap-2.5 sm:gap-4 ${
          isFullscreen ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-glass-sm sm:rounded-glass bg-glacial/60">
          {conceptUrl ? (
            <img
              src={conceptUrl}
              alt={`${pair.title[lang]} - 3D`}
              className="w-full h-full object-contain bg-alabaster/70"
            />
          ) : null}
          <span className="absolute top-2.5 left-2.5 glass-pill px-2.5 py-1 text-[10px] sm:text-[11px] font-medium text-charcoal">
            {lang === 'zh-CN' ? '3D 概念图' : '3D Concept'}
          </span>
        </div>

        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-glass-sm sm:rounded-glass bg-glacial/60">
          {actualUrl ? (
            <img
              src={actualUrl}
              alt={`${pair.title[lang]} - Realized`}
              className="w-full h-full object-contain bg-alabaster/70"
            />
          ) : null}
          <span className="absolute top-2.5 left-2.5 glass-pill px-2.5 py-1 text-[10px] sm:text-[11px] font-medium text-charcoal">
            {lang === 'zh-CN' ? '实景现场' : 'Realized Venue'}
          </span>
        </div>
      </div>
    );
  }

  const effectiveClipPercent =
    mode === '3d' ? 100 : mode === 'actual' ? 0 : position;

  const imgFitClass = isFullscreen ? 'object-contain bg-alabaster/90' : 'object-cover';

  return (
    <div
      ref={stageRef}
      data-testid={isFullscreen ? 'compare-stage-fullscreen' : 'compare-stage'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative w-full overflow-hidden rounded-glass-sm sm:rounded-glass bg-glacial/60 select-none ${
        mode === 'compare' ? 'cursor-ew-resize touch-none' : 'cursor-default'
      } ${
        rotated
          ? 'w-full h-full'
          : isFullscreen
            ? 'aspect-[16/10] max-h-[64vh] mx-auto'
            : 'aspect-[16/10] sm:aspect-[16/9]'
      }`}
    >
      {/* Underlying Realized Photo */}
      {actualUrl ? (
        <img
          src={actualUrl}
          alt={`${pair.title[lang]} - ${lang === 'zh-CN' ? '实景现场' : 'Realized'}`}
          className={`absolute inset-0 w-full h-full pointer-events-none ${imgFitClass}`}
          draggable={false}
        />
      ) : (
        <div className="absolute inset-0 bg-glacial/80" />
      )}

      {/* Overlying Clipped 3D Concept Photo */}
      {conceptUrl ? (
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - effectiveClipPercent}% 0 0)` }}
        >
          <img
            src={conceptUrl}
            alt={`${pair.title[lang]} - ${lang === 'zh-CN' ? '3D 概念图' : '3D Concept'}`}
            className={`w-full h-full ${imgFitClass}`}
            draggable={false}
          />
        </div>
      ) : null}

      {/* Top Corner Badges (Compact on mobile so wide stages stay clear) */}
      <div className="absolute top-2.5 left-2.5 right-2.5 sm:top-4 sm:left-4 sm:right-4 z-20 flex items-center justify-between gap-1.5 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1.5">
          {mode !== 'actual' && (
            <span className="glass-pill px-2 py-0.5 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-[11px] font-medium text-charcoal">
              {lang === 'zh-CN' ? '3D 概念图' : '3D Concept'}
            </span>
          )}
          {pair.dimensionsLabel && (
            <span className="hidden sm:inline-flex glass-pill px-3 py-1.5 text-[11px] font-mono text-graphite tabular-num">
              {pair.dimensionsLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          {mode !== '3d' && (
            <span className="glass-pill px-2 py-0.5 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-[11px] font-medium text-charcoal">
              {lang === 'zh-CN' ? '实景现场' : 'Realized'}
            </span>
          )}
          {!isFullscreen && onToggleFullscreen && (
            <button
              type="button"
              data-testid="compare-fullscreen-btn"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onToggleFullscreen();
              }}
              aria-label={lang === 'zh-CN' ? '全屏对比查看' : 'Fullscreen comparison'}
              className="h-9 w-9 sm:min-h-[44px] sm:min-w-[44px] rounded-full glass-pill inline-flex items-center justify-center text-charcoal hover:bg-ceramic transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Center Vertical Hairline & Frosted Drag Handle */}
      {mode === 'compare' && (
        <div
          className="absolute inset-y-0 z-10 pointer-events-none"
          style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
        >
          <div className="h-full w-px bg-white/95 shadow-[0_0_12px_rgba(20,21,24,0.2)] mx-auto" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-9 w-9 sm:h-11 sm:w-11 rounded-full bg-ceramic/90 backdrop-blur-xl border border-white shadow-pearl flex items-center justify-center text-charcoal">
            <ChevronLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5 -mr-0.5" />
            <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 -ml-0.5" />
          </div>
        </div>
      )}
    </div>
  );
}

function FilmstripThumb({
  pair,
  lang,
  active,
  onSelect,
}: {
  pair: ComparePair;
  lang: Lang;
  active: boolean;
  onSelect: () => void;
}) {
  const actualUrl = useResolvedMedia(pair.actualRef);
  return (
    <button
      type="button"
      data-testid={`compare-pair-btn-${pair.id}`}
      onClick={onSelect}
      className={`min-h-[44px] rounded-glass-sm p-2.5 text-left transition-all flex items-center gap-3 border ${
        active
          ? 'bg-ceramic border-slateAccent/30 shadow-pearl'
          : 'bg-ceramic/55 border-white/80 hover:bg-ceramic/85'
      }`}
    >
      <div className="w-16 h-12 rounded-xl overflow-hidden bg-glacial shrink-0">
        {actualUrl && (
          <img
            src={actualUrl}
            alt={pair.title[lang]}
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="min-w-0 pr-2">
        <p className="text-xs sm:text-sm font-medium text-charcoal truncate">
          {pair.title[lang]}
        </p>
        <p className="text-[11px] text-graphite truncate mt-0.5">
          {pair.venue || pair.subtitle[lang]}
        </p>
      </div>
    </button>
  );
}

export interface CompareSliderProps {
  pairs: ComparePair[];
  lang: Lang;
  onAddRefToInquiry?: (pair: ComparePair) => void;
}

export function CompareSlider({ pairs, lang, onAddRefToInquiry }: CompareSliderProps) {
  const [selectedId, setSelectedId] = useState<string>(pairs[0]?.id ?? '');
  const [mode, setMode] = useState<ViewMode>('compare');
  const [position, setPosition] = useState<number>(50);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [landscapeRotated, setLandscapeRotated] = useState(false);

  const activePair = pairs.find((p) => p.id === selectedId) ?? pairs[0];

  useEffect(() => {
    if (!pairs.some((p) => p.id === selectedId) && pairs[0]) {
      setSelectedId(pairs[0].id);
    }
  }, [pairs, selectedId]);

  useEffect(() => {
    if (!fullscreenOpen) {
      setLandscapeRotated(false);
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFullscreenOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenOpen]);

  if (!activePair) {
    return (
      <div className="glass-pearl p-10 text-center space-y-2">
        <Layers className="w-6 h-6 text-mist mx-auto" />
        <p className="text-sm font-medium text-charcoal">
          {lang === 'zh-CN' ? '暂无 3D 与实景对比案例' : 'No 3D vs Real comparison pairs yet'}
        </p>
        <p className="text-xs text-graphite">
          {lang === 'zh-CN'
            ? '管理员可在后台抽屉中成对上传 3D 效果图与现场实景图。'
            : 'Admins can upload paired 3D renders and realized venue photos from the Studio Drawer.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6" data-testid="compare-slider-panel">
      {/* Main Frosted Showcase */}
      <div className="glass-pearl-lg p-3.5 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-0.5 sm:space-y-1">
            <h2
              data-testid="compare-active-title"
              className="font-display text-lg sm:text-2xl font-semibold text-charcoal"
            >
              {activePair.title[lang]}
            </h2>
            <p className="text-xs sm:text-sm text-graphite">
              {activePair.subtitle[lang]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher including Top/Bottom Stack for vertical mobile clarity */}
            <div className="glass-pill p-1 inline-flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
              {(
                [
                  { id: 'compare', labelZh: '滑杆对比', labelEn: 'Slider', icon: <Columns2 className="w-3 h-3" /> },
                  { id: 'stack', labelZh: '上下对照', labelEn: 'Stack', icon: <Rows2 className="w-3 h-3" /> },
                  { id: '3d', labelZh: '仅看 3D', labelEn: '3D', icon: null },
                  { id: 'actual', labelZh: '仅看实景', labelEn: 'Real', icon: null },
                ] as const
              ).map((item) => {
                const isActive = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`compare-mode-${item.id}`}
                    onClick={() => setMode(item.id)}
                    className={`min-h-[34px] sm:min-h-[38px] px-3 sm:px-3.5 rounded-full text-[11px] sm:text-xs font-medium inline-flex items-center gap-1 shrink-0 transition-colors ${
                      isActive
                        ? 'bg-slateAccent text-ceramic'
                        : 'text-graphite hover:text-charcoal'
                    }`}
                  >
                    {item.icon}
                    <span>{lang === 'zh-CN' ? item.labelZh : item.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {onAddRefToInquiry && (
              <button
                type="button"
                onClick={() => onAddRefToInquiry(activePair)}
                className="btn-glass min-h-[38px] sm:min-h-[44px] px-3.5 sm:px-4 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'zh-CN' ? '加入参考清单' : 'Save Ref'}</span>
              </button>
            )}
          </div>
        </div>

        <CompareStageCanvas
          pair={activePair}
          lang={lang}
          mode={mode}
          position={position}
          onChangePosition={setPosition}
          onToggleFullscreen={() => setFullscreenOpen(true)}
        />

        {/* Accessible Range Scrubber */}
        {mode === 'compare' && (
          <div className="flex items-center gap-3 sm:gap-4 px-1">
            <span className="text-[11px] sm:text-xs font-medium text-graphite shrink-0">
              {lang === 'zh-CN' ? '3D 概念' : '3D'}
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={position}
              data-testid="compare-slider-input"
              aria-label={lang === 'zh-CN' ? '3D 与实景对比滑杆' : '3D vs Realized slider'}
              onChange={(event) => setPosition(Number(event.target.value))}
              className="w-full accent-slateAccent cursor-pointer"
            />
            <span className="text-[11px] sm:text-xs font-medium text-graphite shrink-0">
              {lang === 'zh-CN' ? '实景' : 'Real'}
            </span>
            <span className="tabular-num text-[11px] sm:text-xs font-mono text-mist w-9 text-right shrink-0">
              {position}%
            </span>
          </div>
        )}
      </div>

      {/* Horizontal Filmstrip of Available Pairs */}
      {pairs.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-mist">
            {lang === 'zh-CN'
              ? `全部对比案例 (${pairs.length})`
              : `ALL COMPARISON CASES (${pairs.length})`}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pairs.map((pair) => (
              <FilmstripThumb
                key={pair.id}
                pair={pair}
                lang={lang}
                active={pair.id === activePair.id}
                onSelect={() => {
                  setSelectedId(pair.id);
                  setPosition(50);
                  setMode('compare');
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox (Uncropped Fit + Mobile 90° Landscape Cinema Toggle) */}
      {fullscreenOpen && (
        <div
          className="fixed inset-0 z-[70] bg-charcoal/40 backdrop-blur-xl flex items-center justify-center p-2.5 sm:p-8"
          role="dialog"
          aria-modal="true"
          data-testid="compare-fullscreen-modal"
          onClick={() => setFullscreenOpen(false)}
        >
          <div
            className="glass-pearl-lg bg-ceramic/95 w-full max-w-6xl max-h-[94vh] p-4 sm:p-6 pb-8 sm:pb-6 space-y-4 flex flex-col overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="font-display text-base sm:text-xl font-semibold text-charcoal truncate">
                  {activePair.title[lang]}
                </h3>
                <p className="text-[11px] sm:text-xs text-graphite truncate">
                  {activePair.subtitle[lang]}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Switch between Slider & Stack inside fullscreen */}
                <button
                  type="button"
                  onClick={() => {
                    setLandscapeRotated(false);
                    setMode((prev) => (prev === 'stack' ? 'compare' : 'stack'));
                  }}
                  className="min-h-[40px] px-3 rounded-full btn-glass text-xs font-medium inline-flex items-center gap-1.5"
                >
                  {mode === 'stack' ? <Columns2 className="w-3.5 h-3.5" /> : <Rows2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {mode === 'stack'
                      ? lang === 'zh-CN'
                        ? '滑杆对比'
                        : 'Slider'
                      : lang === 'zh-CN'
                        ? '上下对照'
                        : 'Stack'}
                  </span>
                </button>

                {/* 90-degree Landscape Cinema Toggle for Phones */}
                <button
                  type="button"
                  data-testid="compare-rotate-btn"
                  onClick={() => {
                    setMode('compare');
                    setLandscapeRotated((prev) => !prev);
                  }}
                  className={`min-h-[40px] px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    landscapeRotated ? 'btn-slate' : 'btn-glass'
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>
                    {landscapeRotated
                      ? lang === 'zh-CN'
                        ? '还原竖屏'
                        : 'Portrait'
                      : lang === 'zh-CN'
                        ? '横屏大图'
                        : '90° Wide'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="compare-fullscreen-close"
                  onClick={() => setFullscreenOpen(false)}
                  aria-label={lang === 'zh-CN' ? '关闭全屏对比' : 'Close fullscreen comparison'}
                  className="min-h-[40px] min-w-[40px] rounded-full btn-glass inline-flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {landscapeRotated ? (
              <div
                data-testid="compare-rotated-wrapper"
                className="flex-1 min-h-[58vh] flex items-center justify-center overflow-hidden"
              >
                <div className="w-[min(68vh,680px)] h-[min(82vw,420px)] rotate-90 origin-center shrink-0">
                  <CompareStageCanvas
                    pair={activePair}
                    lang={lang}
                    mode="compare"
                    position={position}
                    onChangePosition={setPosition}
                    isFullscreen
                    rotated
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto no-scrollbar">
                <CompareStageCanvas
                  pair={activePair}
                  lang={lang}
                  mode={mode}
                  position={position}
                  onChangePosition={setPosition}
                  isFullscreen
                />
              </div>
            )}

            {mode === 'compare' && (
              <div className="flex items-center gap-3 shrink-0 pt-1">
                <span className="text-xs text-graphite">3D</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={position}
                  aria-label={lang === 'zh-CN' ? '全屏对比滑杆' : 'Fullscreen comparison slider'}
                  onChange={(event) => setPosition(Number(event.target.value))}
                  className="w-full accent-slateAccent cursor-pointer"
                />
                <span className="text-xs text-graphite">
                  {lang === 'zh-CN' ? '实景' : 'Real'}
                </span>
                <span className="tabular-num text-xs font-mono text-mist w-9 text-right">
                  {position}%
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
