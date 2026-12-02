import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, Maximize2, Plus, X } from 'lucide-react';
import { useResolvedMedia } from '../../hooks/useResolvedMedia';
import type { ComparePair, Lang } from '../../types/atelier';

type ViewMode = 'compare' | '3d' | 'actual';

interface CompareStageCanvasProps {
  pair: ComparePair;
  lang: Lang;
  mode: ViewMode;
  position: number;
  onChangePosition: (pos: number) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

function CompareStageCanvas({
  pair,
  lang,
  mode,
  position,
  onChangePosition,
  isFullscreen = false,
  onToggleFullscreen,
}: CompareStageCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const conceptUrl = useResolvedMedia(pair.conceptRef);
  const actualUrl = useResolvedMedia(pair.actualRef);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      onChangePosition(clamped);
    },
    [onChangePosition]
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'compare') return;
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || mode !== 'compare') return;
    updateFromClientX(event.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const effectiveClipPercent =
    mode === '3d' ? 100 : mode === 'actual' ? 0 : position;

  return (
    <div
      ref={stageRef}
      data-testid={isFullscreen ? 'compare-stage-fullscreen' : 'compare-stage'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative w-full overflow-hidden rounded-glass bg-glacial/60 select-none ${
        mode === 'compare' ? 'cursor-ew-resize' : 'cursor-default'
      } ${isFullscreen ? 'h-[70vh] sm:h-[78vh]' : 'aspect-[16/10] sm:aspect-[16/9]'}`}
    >
      {/* Underlying Realized Photo */}
      {actualUrl ? (
        <img
          src={actualUrl}
          alt={`${pair.title[lang]} - ${lang === 'zh-CN' ? '实景现场' : 'Realized'}`}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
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
            className="w-full h-full object-cover"
            draggable={false}
          />
        </div>
      ) : null}

      {/* Top Corner Badges */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2">
          {mode !== 'actual' && (
            <span className="glass-pill px-3.5 py-1.5 text-[11px] font-medium text-charcoal">
              {lang === 'zh-CN' ? '3D 概念图' : '3D Concept'}
            </span>
          )}
          {pair.dimensionsLabel && (
            <span className="glass-pill px-3 py-1.5 text-[11px] font-mono text-graphite tabular-num">
              {pair.dimensionsLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {mode !== '3d' && (
            <span className="glass-pill px-3.5 py-1.5 text-[11px] font-medium text-charcoal">
              {lang === 'zh-CN' ? '实景现场' : 'Realized Venue'}
            </span>
          )}
          {!isFullscreen && onToggleFullscreen && (
            <button
              type="button"
              data-testid="compare-fullscreen-btn"
              onClick={(event) => {
                event.stopPropagation();
                onToggleFullscreen();
              }}
              aria-label={lang === 'zh-CN' ? '全屏对比查看' : 'Fullscreen comparison'}
              className="min-h-[44px] min-w-[44px] rounded-full glass-pill inline-flex items-center justify-center text-charcoal hover:bg-ceramic transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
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
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-ceramic/90 backdrop-blur-xl border border-white shadow-pearl flex items-center justify-center text-charcoal">
            <ChevronLeft className="w-3.5 h-3.5 -mr-0.5" />
            <ChevronRight className="w-3.5 h-3.5 -ml-0.5" />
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

  const activePair = pairs.find((p) => p.id === selectedId) ?? pairs[0];

  useEffect(() => {
    if (!pairs.some((p) => p.id === selectedId) && pairs[0]) {
      setSelectedId(pairs[0].id);
    }
  }, [pairs, selectedId]);

  useEffect(() => {
    if (!fullscreenOpen) return;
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
    <div className="space-y-6" data-testid="compare-slider-panel">
      {/* Main Frosted Showcase */}
      <div className="glass-pearl-lg p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2
              data-testid="compare-active-title"
              className="font-display text-xl sm:text-2xl font-semibold text-charcoal"
            >
              {activePair.title[lang]}
            </h2>
            <p className="text-xs sm:text-sm text-graphite">
              {activePair.subtitle[lang]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher */}
            <div className="glass-pill p-1 inline-flex items-center gap-1">
              {(
                [
                  { id: '3d', labelZh: '仅看 3D', labelEn: '3D Only' },
                  { id: 'compare', labelZh: '滑杆对比', labelEn: 'Split Slider' },
                  { id: 'actual', labelZh: '仅看实景', labelEn: 'Realized' },
                ] as const
              ).map((item) => {
                const isActive = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`compare-mode-${item.id}`}
                    onClick={() => setMode(item.id)}
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-slateAccent text-ceramic'
                        : 'text-graphite hover:text-charcoal'
                    }`}
                  >
                    {lang === 'zh-CN' ? item.labelZh : item.labelEn}
                  </button>
                );
              })}
            </div>

            {onAddRefToInquiry && (
              <button
                type="button"
                onClick={() => onAddRefToInquiry(activePair)}
                className="btn-glass min-h-[44px] px-4 text-xs font-medium inline-flex items-center gap-1.5"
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
          <div className="flex items-center gap-4 px-1">
            <span className="text-xs font-medium text-graphite shrink-0">
              {lang === 'zh-CN' ? '3D 概念' : '3D Concept'}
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
            <span className="text-xs font-medium text-graphite shrink-0">
              {lang === 'zh-CN' ? '实景现场' : 'Realized'}
            </span>
            <span className="tabular-num text-xs font-mono text-mist w-10 text-right shrink-0">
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

      {/* Fullscreen Lightbox */}
      {fullscreenOpen && (
        <div
          className="fixed inset-0 z-[70] bg-charcoal/35 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          data-testid="compare-fullscreen-modal"
          onClick={() => setFullscreenOpen(false)}
        >
          <div
            className="glass-pearl-lg bg-ceramic/95 w-full max-w-6xl p-4 sm:p-6 space-y-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-semibold text-charcoal">
                  {activePair.title[lang]}
                </h3>
                <p className="text-xs text-graphite">{activePair.subtitle[lang]}</p>
              </div>
              <button
                type="button"
                data-testid="compare-fullscreen-close"
                onClick={() => setFullscreenOpen(false)}
                aria-label={lang === 'zh-CN' ? '关闭全屏对比' : 'Close fullscreen comparison'}
                className="min-h-[44px] min-w-[44px] rounded-full btn-glass inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <CompareStageCanvas
              pair={activePair}
              lang={lang}
              mode={mode}
              position={position}
              onChangePosition={setPosition}
              isFullscreen
            />

            {mode === 'compare' && (
              <div className="flex items-center gap-4">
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
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
