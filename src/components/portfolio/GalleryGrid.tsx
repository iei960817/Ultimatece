import { useEffect, useMemo, useState } from 'react';
import { Check, MapPin, Plus, RotateCcw, Search, Sparkles, X, ZoomIn } from 'lucide-react';
import { useResolvedMedia } from '../../hooks/useResolvedMedia';
import type { AreaCategory, Lang, PortfolioWork } from '../../types/atelier';

const AREA_CATEGORIES: AreaCategory[] = [
  '背景',
  '照片墙',
  '迎宾区',
  '互动区',
  '长桌',
  '走道',
  '舞台',
];

const AREA_EN: Record<AreaCategory, string> = {
  背景: 'Backdrop',
  照片墙: 'Memory Lane',
  迎宾区: 'Reception',
  互动区: 'Interactive',
  长桌: 'Long Table',
  走道: 'Walkway',
  舞台: 'Stage',
};

function WorkCard({
  work,
  lang,
  added,
  onOpenLightbox,
  onInquire,
}: {
  work: PortfolioWork;
  lang: Lang;
  added: boolean;
  onOpenLightbox: () => void;
  onInquire: () => void;
}) {
  const imgUrl = useResolvedMedia(work.imageRef);
  const dimLabel =
    work.widthFt !== null && work.heightFt !== null
      ? `${work.widthFt}×${work.heightFt}ft`
      : null;

  return (
    <article
      data-testid={`portfolio-card-${work.id}`}
      className="glass-pearl overflow-hidden flex flex-col justify-between group"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onOpenLightbox}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenLightbox();
          }
        }}
        className="relative aspect-[4/3] w-full overflow-hidden bg-glacial/60 cursor-pointer"
      >
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={work.title[lang]}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-atelier group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-glacial/80" />
        )}

        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5">
            {dimLabel && (
              <span className="glass-pill px-2.5 py-1 text-[11px] font-mono text-charcoal tabular-num">
                {dimLabel}
              </span>
            )}
            <span className="glass-pill px-2.5 py-1 text-[11px] font-medium text-charcoal">
              {lang === 'zh-CN' ? work.category : AREA_EN[work.category] ?? work.category}
            </span>
            {work.specialTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-slateAccent/88 text-ceramic px-2.5 py-1 text-[10px] font-medium"
              >
                {tag}
              </span>
            ))}
          </div>

          <span className="h-8 w-8 rounded-full glass-pill inline-flex items-center justify-center text-charcoal opacity-80 group-hover:opacity-100">
            <ZoomIn className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex flex-col gap-3 flex-1 justify-between">
        <div className="space-y-1.5">
          <h3 className="font-display text-base font-semibold text-charcoal leading-snug">
            {work.title[lang]}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-graphite">
            {work.venue && (
              <span className="inline-flex items-center gap-1 font-medium text-charcoal">
                <MapPin className="w-3 h-3 text-mist" />
                <span>{work.venue}</span>
              </span>
            )}
            {work.colors.slice(0, 3).map((c) => (
              <span
                key={c}
                className="rounded-full bg-glacial/80 px-2 py-0.5 text-[11px] text-graphite"
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          data-testid={`inquire-work-${work.id}`}
          onClick={onInquire}
          className={`min-h-[44px] w-full px-4 text-xs font-medium inline-flex items-center justify-center gap-1.5 ${
            added ? 'btn-slate' : 'btn-glass'
          }`}
        >
          {added ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>
            {added
              ? lang === 'zh-CN'
                ? '已加入询价清单'
                : 'Added to Inquiry'
              : lang === 'zh-CN'
                ? '问同款 · 加入清单'
                : 'Inquire Similar Style'}
          </span>
        </button>
      </div>
    </article>
  );
}

function WorkLightbox({
  work,
  lang,
  onClose,
  onInquire,
}: {
  work: PortfolioWork;
  lang: Lang;
  onClose: () => void;
  onInquire: () => void;
}) {
  const imgUrl = useResolvedMedia(work.imageRef);
  return (
    <div
      className="fixed inset-0 z-[70] bg-charcoal/35 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      data-testid="gallery-lightbox"
      onClick={onClose}
    >
      <div
        className="glass-pearl-lg bg-ceramic/95 w-full max-w-4xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-glacial/50 max-h-[68vh] flex items-center justify-center overflow-hidden">
          {imgUrl && (
            <img
              src={imgUrl}
              alt={work.title[lang]}
              className="w-full max-h-[68vh] object-contain"
            />
          )}
          <button
            type="button"
            data-testid="gallery-lightbox-close"
            onClick={onClose}
            aria-label={lang === 'zh-CN' ? '关闭大图' : 'Close preview'}
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] rounded-full btn-glass inline-flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-lg sm:text-xl font-semibold text-charcoal">
              {work.title[lang]}
            </h3>
            <p className="text-xs text-graphite">
              {[
                work.category,
                work.widthFt !== null && work.heightFt !== null
                  ? `${work.widthFt}×${work.heightFt}ft`
                  : null,
                work.venue || null,
                ...work.specialTags,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <button
            type="button"
            onClick={onInquire}
            className="btn-slate min-h-[44px] px-6 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'zh-CN' ? '问同款 · 加入清单' : 'Add Reference to Inquiry'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export interface GalleryGridProps {
  works: PortfolioWork[];
  lang: Lang;
  onInquireWork: (work: PortfolioWork) => void;
}

export function GalleryGrid({ works, lang, onInquireWork }: GalleryGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedColor, setSelectedColor] = useState<string>('ALL');
  const [selectedWidth, setSelectedWidth] = useState<number | null>(null);
  const [selectedHeight, setSelectedHeight] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lightboxWork, setLightboxWork] = useState<PortfolioWork | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const colorOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of works) {
      for (const c of w.colors) {
        counts.set(c, (counts.get(c) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([color]) => color);
  }, [works]);

  const widthOptions = useMemo(() => {
    const set = new Set<number>();
    works.forEach((w) => {
      if (typeof w.widthFt === 'number') set.add(w.widthFt);
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [works]);

  const heightOptions = useMemo(() => {
    const set = new Set<number>();
    works.forEach((w) => {
      if (typeof w.heightFt === 'number') set.add(w.heightFt);
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [works]);

  const quickVenueChips = useMemo(() => {
    const counts = new Map<string, number>();
    works.forEach((w) => {
      if (w.venue) counts.set(w.venue, (counts.get(w.venue) ?? 0) + 1);
    });
    const topVenues = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([venue]) => venue);
    return topVenues;
  }, [works]);

  const hasSpecialArch = useMemo(
    () => works.some((w) => w.specialTags.includes('拱门')),
    [works]
  );

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return works.filter((w) => {
      if (selectedCategory !== 'ALL' && w.category !== selectedCategory) return false;
      if (selectedColor !== 'ALL' && !w.colors.includes(selectedColor)) return false;
      if (selectedWidth !== null && w.widthFt !== selectedWidth) return false;
      if (selectedHeight !== null && w.heightFt !== selectedHeight) return false;
      if (q) {
        const haystack = [
          w.title['zh-CN'],
          w.title.en,
          w.venue,
          w.category,
          w.originalFilename,
          ...w.colors,
          ...w.specialTags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [works, selectedCategory, selectedColor, selectedWidth, selectedHeight, searchQuery]);

  const hasActiveFilter =
    selectedCategory !== 'ALL' ||
    selectedColor !== 'ALL' ||
    selectedWidth !== null ||
    selectedHeight !== null ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedCategory('ALL');
    setSelectedColor('ALL');
    setSelectedWidth(null);
    setSelectedHeight(null);
    setSearchQuery('');
  };

  useEffect(() => {
    if (!lightboxWork) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxWork(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxWork]);

  const handleInquire = (work: PortfolioWork) => {
    onInquireWork(work);
    setRecentlyAddedId(work.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === work.id ? null : prev));
    }, 1500);
  };

  return (
    <div className="space-y-6" data-testid="gallery-grid-panel">
      {/* 4D Filter + Venue Search Panel */}
      <div className="glass-pearl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-mist absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-testid="gallery-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'zh-CN'
                  ? '搜索新山酒楼场地 / 拱门 / 关键词 (如 Sutera, 拱门)...'
                  : 'Search JB venue, arch, or keyword (e.g. Sutera, Arch)...'
              }
              className="w-full min-h-[44px] rounded-full border border-white bg-ceramic/85 pl-11 pr-4 text-xs sm:text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/25"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="gallery-count"
              className="tabular-num text-xs font-mono text-graphite px-3 py-1.5 rounded-full bg-glacial/70"
            >
              {lang === 'zh-CN'
                ? `显示 ${filteredWorks.length} / ${works.length} 件实景作品`
                : `Showing ${filteredWorks.length} / ${works.length} setups`}
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                data-testid="gallery-reset-filters"
                onClick={resetFilters}
                className="btn-glass min-h-[40px] px-3.5 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'zh-CN' ? '重置筛选' : 'Reset'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Venue & Special Tag Chips */}
        {(quickVenueChips.length > 0 || hasSpecialArch) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-medium text-mist mr-1 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>{lang === 'zh-CN' ? '快捷直达:' : 'Quick:'}</span>
            </span>
            {hasSpecialArch && (
              <button
                type="button"
                data-testid="quick-chip-arch"
                onClick={() => setSearchQuery((prev) => (prev === '拱门' ? '' : '拱门'))}
                className={`min-h-[34px] px-3 rounded-full text-[11px] font-medium transition-colors ${
                  searchQuery.trim() === '拱门'
                    ? 'bg-slateAccent text-ceramic'
                    : 'bg-ceramic/80 text-charcoal border border-white hover:bg-ceramic'
                }`}
              >
                {lang === 'zh-CN' ? '特别标记 · 拱门' : 'Tag · Arch'}
              </button>
            )}
            {quickVenueChips.map((venue) => {
              const active = searchQuery.trim().toLowerCase() === venue.toLowerCase();
              return (
                <button
                  key={venue}
                  type="button"
                  onClick={() => setSearchQuery((prev) => (prev.trim().toLowerCase() === venue.toLowerCase() ? '' : venue))}
                  className={`min-h-[34px] px-3 rounded-full text-[11px] transition-colors ${
                    active
                      ? 'bg-slateAccent text-ceramic font-medium'
                      : 'bg-ceramic/75 text-graphite border border-white hover:text-charcoal'
                  }`}
                >
                  {venue}
                </button>
              );
            })}
          </div>
        )}

        {/* 4 Dimensions */}
        <div className="space-y-2.5 pt-2 border-t border-mist/15 text-xs">
          {/* 1. Area Category */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 shrink-0 font-medium text-mist">
              {lang === 'zh-CN' ? '区域分类' : 'Zone'}
            </span>
            <button
              type="button"
              data-testid="filter-cat-ALL"
              onClick={() => setSelectedCategory('ALL')}
              className={`min-h-[34px] px-3 rounded-full transition-colors ${
                selectedCategory === 'ALL'
                  ? 'bg-slateAccent text-ceramic font-medium'
                  : 'bg-ceramic/75 text-graphite hover:text-charcoal'
              }`}
            >
              {lang === 'zh-CN' ? '全部' : 'All'}
            </button>
            {AREA_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                data-testid={`filter-cat-${cat}`}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[34px] px-3 rounded-full transition-colors ${
                  selectedCategory === cat
                    ? 'bg-slateAccent text-ceramic font-medium'
                    : 'bg-ceramic/75 text-graphite hover:text-charcoal'
                }`}
              >
                {lang === 'zh-CN' ? cat : AREA_EN[cat]}
              </button>
            ))}
          </div>

          {/* 2. Split Compound Colors */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 shrink-0 font-medium text-mist">
              {lang === 'zh-CN' ? '花色主题' : 'Palette'}
            </span>
            <button
              type="button"
              data-testid="filter-color-ALL"
              onClick={() => setSelectedColor('ALL')}
              className={`min-h-[34px] px-3 rounded-full transition-colors ${
                selectedColor === 'ALL'
                  ? 'bg-slateAccent text-ceramic font-medium'
                  : 'bg-ceramic/75 text-graphite hover:text-charcoal'
              }`}
            >
              {lang === 'zh-CN' ? '全部' : 'All'}
            </button>
            {colorOptions.map((color) => (
              <button
                key={color}
                type="button"
                data-testid={`filter-color-${color}`}
                onClick={() => setSelectedColor(color)}
                className={`min-h-[34px] px-3 rounded-full transition-colors ${
                  selectedColor === color
                    ? 'bg-slateAccent text-ceramic font-medium'
                    : 'bg-ceramic/75 text-graphite hover:text-charcoal'
                }`}
              >
                {color}
              </button>
            ))}
          </div>

          {/* 3. Width */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 shrink-0 font-medium text-mist">
              {lang === 'zh-CN' ? '背景宽度' : 'Width'}
            </span>
            <button
              type="button"
              data-testid="filter-width-ALL"
              onClick={() => setSelectedWidth(null)}
              className={`min-h-[34px] px-3 rounded-full transition-colors ${
                selectedWidth === null
                  ? 'bg-slateAccent text-ceramic font-medium'
                  : 'bg-ceramic/75 text-graphite hover:text-charcoal'
              }`}
            >
              {lang === 'zh-CN' ? '全部' : 'All'}
            </button>
            {widthOptions.map((w) => (
              <button
                key={w}
                type="button"
                data-testid={`filter-width-${w}`}
                onClick={() => setSelectedWidth(w)}
                className={`min-h-[34px] px-3 rounded-full tabular-num transition-colors ${
                  selectedWidth === w
                    ? 'bg-slateAccent text-ceramic font-medium'
                    : 'bg-ceramic/75 text-graphite hover:text-charcoal'
                }`}
              >
                {w}ft
              </button>
            ))}
          </div>

          {/* 4. Height */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 shrink-0 font-medium text-mist">
              {lang === 'zh-CN' ? '背景高度' : 'Height'}
            </span>
            <button
              type="button"
              data-testid="filter-height-ALL"
              onClick={() => setSelectedHeight(null)}
              className={`min-h-[34px] px-3 rounded-full transition-colors ${
                selectedHeight === null
                  ? 'bg-slateAccent text-ceramic font-medium'
                  : 'bg-ceramic/75 text-graphite hover:text-charcoal'
              }`}
            >
              {lang === 'zh-CN' ? '全部' : 'All'}
            </button>
            {heightOptions.map((h) => (
              <button
                key={h}
                type="button"
                data-testid={`filter-height-${h}`}
                onClick={() => setSelectedHeight(h)}
                className={`min-h-[34px] px-3 rounded-full tabular-num transition-colors ${
                  selectedHeight === h
                    ? 'bg-slateAccent text-ceramic font-medium'
                    : 'bg-ceramic/75 text-graphite hover:text-charcoal'
                }`}
              >
                {h}ft
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filteredWorks.length === 0 ? (
        <div className="glass-pearl p-12 text-center space-y-3">
          <p className="text-sm font-medium text-charcoal">
            {lang === 'zh-CN'
              ? '当前筛选条件暂无匹配作品'
              : 'No setups match the selected filters'}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="btn-slate min-h-[44px] px-6 text-xs font-medium"
          >
            {lang === 'zh-CN' ? '查看全部实景作品' : 'Show All Works'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredWorks.map((work) => (
            <WorkCard
              key={work.id}
              work={work}
              lang={lang}
              added={recentlyAddedId === work.id}
              onOpenLightbox={() => setLightboxWork(work)}
              onInquire={() => handleInquire(work)}
            />
          ))}
        </div>
      )}

      {lightboxWork && (
        <WorkLightbox
          work={lightboxWork}
          lang={lang}
          onClose={() => setLightboxWork(null)}
          onInquire={() => {
            handleInquire(lightboxWork);
            setLightboxWork(null);
          }}
        />
      )}
    </div>
  );
}
