import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  LayoutGrid,
  MapPin,
  Plus,
  RotateCcw,
  Rows2,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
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

const COLOR_SWATCH_MAP: Record<string, string> = {
  白色: '#FFFFFF',
  青色: '#88B09E',
  粉色: '#E8B4C2',
  香槟色: '#D8C3A5',
  红色: '#B84A54',
  蓝色: '#5D84B1',
  雾蓝色: '#8CA6B5',
  紫色: '#9D85B6',
  星空: '#2D3A54',
  黄色: '#E2CF6B',
  柠檬黄: '#D8D46C',
  橙色: '#D98254',
  褐色: '#8C6B53',
  秋色: '#B8724B',
  彩色: 'linear-gradient(135deg,#E8B4C2,#88B09E,#5D84B1)',
  金色: '#C7A96D',
  黑色: '#22252A',
};

function WorkCard({
  work,
  lang,
  added,
  compactMobile,
  onOpenLightbox,
  onInquire,
}: {
  work: PortfolioWork;
  lang: Lang;
  added: boolean;
  compactMobile: boolean;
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
        className={`relative w-full overflow-hidden bg-glacial/60 cursor-pointer ${
          compactMobile ? 'aspect-[4/4.2] sm:aspect-[4/3]' : 'aspect-[4/3]'
        }`}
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

        <div className="absolute top-2 left-2 right-2 sm:top-3 sm:left-3 sm:right-3 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1">
            {dimLabel && (
              <span className="glass-pill px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-mono text-charcoal tabular-num">
                {dimLabel}
              </span>
            )}
            <span
              className={`glass-pill px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-medium text-charcoal ${
                compactMobile ? 'hidden sm:inline-flex' : 'inline-flex'
              }`}
            >
              {lang === 'zh-CN' ? work.category : AREA_EN[work.category] ?? work.category}
            </span>
            {work.specialTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-slateAccent/88 text-ceramic px-2 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-medium"
              >
                {tag}
              </span>
            ))}
          </div>

          <span className="h-7 w-7 sm:h-8 sm:w-8 rounded-full glass-pill inline-flex items-center justify-center text-charcoal opacity-80 group-hover:opacity-100">
            <ZoomIn className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
        </div>
      </div>

      <div
        className={`flex flex-col flex-1 justify-between ${
          compactMobile ? 'p-2.5 sm:p-5 gap-2 sm:gap-3' : 'p-4 sm:p-5 gap-3'
        }`}
      >
        <div className="space-y-1">
          <h3
            className={`font-display font-semibold text-charcoal leading-snug ${
              compactMobile ? 'text-xs sm:text-base line-clamp-1 sm:line-clamp-2' : 'text-base'
            }`}
          >
            {work.title[lang]}
          </h3>
          <div className="flex flex-wrap items-center gap-1 text-[10px] sm:text-xs text-graphite">
            {work.venue && (
              <span className="inline-flex items-center gap-1 font-medium text-charcoal truncate">
                <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-mist shrink-0" />
                <span className="truncate">{work.venue}</span>
              </span>
            )}
            {work.colors.slice(0, 3).map((c) => (
              <span
                key={c}
                className={`rounded-full bg-glacial/80 px-2 py-0.5 text-[10px] sm:text-[11px] text-graphite ${
                  compactMobile ? 'hidden sm:inline-block' : 'inline-block'
                }`}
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
          className={`w-full font-medium inline-flex items-center justify-center gap-1.5 ${
            compactMobile
              ? 'min-h-[36px] sm:min-h-[44px] px-2.5 sm:px-4 text-[11px] sm:text-xs'
              : 'min-h-[44px] px-4 text-xs'
          } ${added ? 'btn-slate' : 'btn-glass'}`}
        >
          {added ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
          <span>
            {added
              ? lang === 'zh-CN'
                ? '已加清单'
                : 'Added'
              : lang === 'zh-CN'
                ? compactMobile
                  ? '问同款'
                  : '问同款 · 加入清单'
                : 'Inquire'}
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
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileCols, setMobileCols] = useState<1 | 2>(2);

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
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([venue]) => venue);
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

  const activeFilterCount =
    (selectedCategory !== 'ALL' ? 1 : 0) +
    (selectedColor !== 'ALL' ? 1 : 0) +
    (selectedWidth !== null ? 1 : 0) +
    (selectedHeight !== null ? 1 : 0) +
    (searchQuery.trim().length > 0 ? 1 : 0);

  const hasActiveFilter = activeFilterCount > 0;

  const resetFilters = () => {
    setSelectedCategory('ALL');
    setSelectedColor('ALL');
    setSelectedWidth(null);
    setSelectedHeight(null);
    setSearchQuery('');
  };

  useEffect(() => {
    if (!lightboxWork && !mobileFilterOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxWork(null);
        setMobileFilterOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxWork, mobileFilterOpen]);

  const handleInquire = (work: PortfolioWork) => {
    onInquireWork(work);
    setRecentlyAddedId(work.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === work.id ? null : prev));
    }, 1500);
  };

  return (
    <div className="space-y-4 sm:space-y-6" data-testid="gallery-grid-panel">
      {/* MOBILE COMPACT TOOLBAR (< md): Scheme A — Search + Filter Drawer + Col Toggle + Single Color Row */}
      <div className="md:hidden space-y-2.5">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-mist absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-testid="mobile-gallery-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'zh-CN' ? '搜酒楼 / 拱门 (如 Sutera)...' : 'Search venue or Arch...'
              }
              className="w-full min-h-[42px] rounded-full border border-white bg-ceramic/90 pl-9 pr-3 text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/25"
            />
          </div>

          <button
            type="button"
            data-testid="mobile-filter-open-btn"
            onClick={() => setMobileFilterOpen(true)}
            className="min-h-[42px] px-3.5 rounded-full btn-slate text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{lang === 'zh-CN' ? '筛选' : 'Filter'}</span>
            {activeFilterCount > 0 && (
              <span className="h-4 min-w-[16px] px-1 rounded-full bg-ceramic text-charcoal text-[10px] font-bold inline-flex items-center justify-center tabular-num">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="mobile-cols-toggle"
            onClick={() => setMobileCols((prev) => (prev === 2 ? 1 : 2))}
            aria-label={
              mobileCols === 2
                ? lang === 'zh-CN'
                  ? '切换为单列大图'
                  : 'Switch to 1 column'
                : lang === 'zh-CN'
                  ? '切换为双列画册'
                  : 'Switch to 2 columns'
            }
            className="min-h-[42px] w-[42px] rounded-full btn-glass inline-flex items-center justify-center shrink-0"
          >
            {mobileCols === 2 ? <Rows2 className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
          </button>
        </div>

        {/* Single Horizontal Swipeable Color Swatch Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => setSelectedColor('ALL')}
            className={`min-h-[34px] px-3 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors ${
              selectedColor === 'ALL'
                ? 'bg-slateAccent text-ceramic shadow-sm'
                : 'glass-pill text-charcoal'
            }`}
          >
            <span>{lang === 'zh-CN' ? '全部色系' : 'All Colors'}</span>
          </button>
          {colorOptions.map((color) => {
            const active = selectedColor === color;
            const swatch = COLOR_SWATCH_MAP[color];
            return (
              <button
                key={color}
                type="button"
                onClick={() => setSelectedColor(active ? 'ALL' : color)}
                className={`min-h-[34px] px-3 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                  active
                    ? 'bg-slateAccent text-ceramic shadow-sm'
                    : 'glass-pill text-charcoal'
                }`}
              >
                {swatch && (
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-charcoal/15 shrink-0"
                    style={{ background: swatch }}
                  />
                )}
                <span>{color}</span>
              </button>
            );
          })}
        </div>

        {/* Compact Status & Removable Active Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="tabular-num font-mono text-graphite">
            {lang === 'zh-CN'
              ? `显示 ${filteredWorks.length} / ${works.length} 套实景`
              : `${filteredWorks.length} / ${works.length} setups`}
          </span>

          {hasActiveFilter && (
            <div className="flex flex-wrap items-center justify-end gap-1">
              {selectedCategory !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className="px-2.5 py-1 rounded-full bg-ceramic border border-white text-charcoal inline-flex items-center gap-1"
                >
                  <span>{selectedCategory}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedColor !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedColor('ALL')}
                  className="px-2.5 py-1 rounded-full bg-ceramic border border-white text-charcoal inline-flex items-center gap-1"
                >
                  <span>{selectedColor}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedWidth !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedWidth(null)}
                  className="px-2.5 py-1 rounded-full bg-ceramic border border-white text-charcoal inline-flex items-center gap-1 tabular-num"
                >
                  <span>{selectedWidth}ft</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedHeight !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedHeight(null)}
                  className="px-2.5 py-1 rounded-full bg-ceramic border border-white text-charcoal inline-flex items-center gap-1 tabular-num"
                >
                  <span>{selectedHeight}ft</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-1 rounded-full bg-slateAccent text-ceramic"
              >
                {lang === 'zh-CN' ? '重置' : 'Reset'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* DESKTOP 4D FILTER PANEL (md+): Preserves full 4-row quick filtering */}
      <div className="hidden md:block glass-pearl p-5 sm:p-6 space-y-4">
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
                  onClick={() =>
                    setSearchQuery((prev) =>
                      prev.trim().toLowerCase() === venue.toLowerCase() ? '' : venue
                    )
                  }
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
            {colorOptions.map((color) => {
              const swatch = COLOR_SWATCH_MAP[color];
              return (
                <button
                  key={color}
                  type="button"
                  data-testid={`filter-color-${color}`}
                  onClick={() => setSelectedColor(color)}
                  className={`min-h-[34px] px-3 rounded-full inline-flex items-center gap-1.5 transition-colors ${
                    selectedColor === color
                      ? 'bg-slateAccent text-ceramic font-medium'
                      : 'bg-ceramic/75 text-graphite hover:text-charcoal'
                  }`}
                >
                  {swatch && (
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-charcoal/15 shrink-0"
                      style={{ background: swatch }}
                    />
                  )}
                  <span>{color}</span>
                </button>
              );
            })}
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

      {/* Results Grid (Mobile defaults to 2-column Lookbook, Desktop 3-column) */}
      {filteredWorks.length === 0 ? (
        <div className="glass-pearl p-10 sm:p-12 text-center space-y-3">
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
        <div
          data-testid="gallery-cards-grid"
          className={
            mobileCols === 2
              ? 'grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5'
          }
        >
          {filteredWorks.map((work) => (
            <WorkCard
              key={work.id}
              work={work}
              lang={lang}
              added={recentlyAddedId === work.id}
              compactMobile={mobileCols === 2}
              onOpenLightbox={() => setLightboxWork(work)}
              onInquire={() => handleInquire(work)}
            />
          ))}
        </div>
      )}

      {/* Mobile Frosted iOS Bottom Sheet Filter Drawer */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-[70] bg-charcoal/30 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'zh-CN' ? '全部筛选条件' : 'All Gallery Filters'}
          data-testid="mobile-filter-sheet"
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="w-full max-h-[84vh] bg-ceramic/95 backdrop-blur-2xl rounded-t-[28px] border-t border-white shadow-pearl-lg flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-3 pb-3 border-b border-mist/15 flex items-center justify-between relative">
              <div className="w-10 h-1 rounded-full bg-mist/40 absolute left-1/2 -translate-x-1/2 top-2" />
              <span className="text-sm font-semibold text-charcoal">
                {lang === 'zh-CN' ? '全部筛选条件' : 'Filter Setups'}
              </span>
              <button
                type="button"
                data-testid="mobile-filter-close-btn"
                onClick={() => setMobileFilterOpen(false)}
                aria-label={lang === 'zh-CN' ? '关闭筛选' : 'Close filters'}
                className="min-h-[38px] min-w-[38px] rounded-full btn-glass inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-xs">
              {/* Zone */}
              <div className="space-y-2">
                <p className="font-semibold text-graphite">
                  {lang === 'zh-CN' ? '区域分类' : 'Zone'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('ALL')}
                    className={`min-h-[36px] px-3.5 rounded-full font-medium ${
                      selectedCategory === 'ALL'
                        ? 'bg-slateAccent text-ceramic'
                        : 'bg-alabaster text-charcoal'
                    }`}
                  >
                    {lang === 'zh-CN' ? '全部' : 'All'}
                  </button>
                  {AREA_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[36px] px-3.5 rounded-full font-medium ${
                        selectedCategory === cat
                          ? 'bg-slateAccent text-ceramic'
                          : 'bg-alabaster text-charcoal'
                      }`}
                    >
                      {lang === 'zh-CN' ? cat : AREA_EN[cat]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors */}
              <div className="space-y-2">
                <p className="font-semibold text-graphite">
                  {lang === 'zh-CN' ? '花色主题' : 'Color Palette'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedColor('ALL')}
                    className={`min-h-[36px] px-3.5 rounded-full font-medium ${
                      selectedColor === 'ALL'
                        ? 'bg-slateAccent text-ceramic'
                        : 'bg-alabaster text-charcoal'
                    }`}
                  >
                    {lang === 'zh-CN' ? '全部' : 'All'}
                  </button>
                  {colorOptions.map((color) => {
                    const swatch = COLOR_SWATCH_MAP[color];
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`min-h-[36px] px-3.5 rounded-full font-medium inline-flex items-center gap-1.5 ${
                          selectedColor === color
                            ? 'bg-slateAccent text-ceramic'
                            : 'bg-alabaster text-charcoal'
                        }`}
                      >
                        {swatch && (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-charcoal/15 shrink-0"
                            style={{ background: swatch }}
                          />
                        )}
                        <span>{color}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Width */}
              <div className="space-y-2">
                <p className="font-semibold text-graphite">
                  {lang === 'zh-CN' ? '背景宽度 (ft)' : 'Width (ft)'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedWidth(null)}
                    className={`min-h-[36px] px-3.5 rounded-full font-medium ${
                      selectedWidth === null
                        ? 'bg-slateAccent text-ceramic'
                        : 'bg-alabaster text-charcoal'
                    }`}
                  >
                    {lang === 'zh-CN' ? '全部' : 'All'}
                  </button>
                  {widthOptions.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setSelectedWidth(w)}
                      className={`min-h-[36px] px-3.5 rounded-full tabular-num font-medium ${
                        selectedWidth === w
                          ? 'bg-slateAccent text-ceramic'
                          : 'bg-alabaster text-charcoal'
                      }`}
                    >
                      {w}ft
                    </button>
                  ))}
                </div>
              </div>

              {/* Height */}
              <div className="space-y-2">
                <p className="font-semibold text-graphite">
                  {lang === 'zh-CN' ? '背景高度 (ft)' : 'Height (ft)'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedHeight(null)}
                    className={`min-h-[36px] px-3.5 rounded-full font-medium ${
                      selectedHeight === null
                        ? 'bg-slateAccent text-ceramic'
                        : 'bg-alabaster text-charcoal'
                    }`}
                  >
                    {lang === 'zh-CN' ? '全部' : 'All'}
                  </button>
                  {heightOptions.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setSelectedHeight(h)}
                      className={`min-h-[36px] px-3.5 rounded-full tabular-num font-medium ${
                        selectedHeight === h
                          ? 'bg-slateAccent text-ceramic'
                          : 'bg-alabaster text-charcoal'
                      }`}
                    >
                      {h}ft
                    </button>
                  ))}
                </div>
              </div>

              {/* Venues & Arch */}
              {(quickVenueChips.length > 0 || hasSpecialArch) && (
                <div className="space-y-2">
                  <p className="font-semibold text-graphite">
                    {lang === 'zh-CN' ? '新山场地与特别标记' : 'JB Venues & Special Tags'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {hasSpecialArch && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery((prev) => (prev === '拱门' ? '' : '拱门'))}
                        className={`min-h-[36px] px-3.5 rounded-full font-medium ${
                          searchQuery.trim() === '拱门'
                            ? 'bg-slateAccent text-ceramic'
                            : 'bg-alabaster text-charcoal'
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
                          onClick={() =>
                            setSearchQuery((prev) =>
                              prev.trim().toLowerCase() === venue.toLowerCase() ? '' : venue
                            )
                          }
                          className={`min-h-[36px] px-3.5 rounded-full font-medium ${
                            active
                              ? 'bg-slateAccent text-ceramic'
                              : 'bg-alabaster text-charcoal'
                          }`}
                        >
                          {venue}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-mist/15 bg-ceramic/90 flex items-center gap-2.5">
              <button
                type="button"
                onClick={resetFilters}
                className="btn-glass min-h-[44px] px-5 text-xs font-medium"
              >
                {lang === 'zh-CN' ? '重置全部' : 'Reset'}
              </button>
              <button
                type="button"
                data-testid="mobile-filter-apply-btn"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 btn-slate min-h-[44px] text-xs font-medium tabular-num"
              >
                {lang === 'zh-CN'
                  ? `查看 ${filteredWorks.length} 件作品`
                  : `Show ${filteredWorks.length} Setups`}
              </button>
            </div>
          </div>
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
