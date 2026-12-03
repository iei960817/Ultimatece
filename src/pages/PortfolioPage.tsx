import { useState } from 'react';
import { useAtelier } from '../context/AtelierContext';
import { InlineEditable } from '../components/admin/InlineEditable';
import { CompareSlider } from '../components/portfolio/CompareSlider';
import { GalleryGrid } from '../components/portfolio/GalleryGrid';
import type { ComparePair, PortfolioWork } from '../types/atelier';

type PortfolioSubTab = 'compare' | 'gallery';

export function PortfolioPage() {
  const { lang, comparePairs, portfolioWorks, addToInquiry } = useAtelier();
  const [subTab, setSubTab] = useState<PortfolioSubTab>('compare');

  const handleInquireWork = (work: PortfolioWork) => {
    const dim =
      work.widthFt !== null && work.heightFt !== null
        ? `${work.widthFt}×${work.heightFt}ft`
        : '';
    addToInquiry({
      id: `portfolio-${work.id}`,
      type: 'portfolio_ref',
      title: work.title[lang],
      detail: [work.category, dim, work.venue, ...work.specialTags].filter(Boolean).join(' · '),
      priceText: lang === 'zh-CN' ? '问同款报价' : 'Request Similar Quote',
    });
  };

  const handleInquireCompare = (pair: ComparePair) => {
    addToInquiry({
      id: `compare-${pair.id}`,
      type: 'portfolio_ref',
      title: pair.title[lang],
      detail: pair.venue || pair.subtitle[lang],
      priceText: lang === 'zh-CN' ? '问同款 3D 定制' : 'Request 3D Quote',
    });
  };

  return (
    <section
      data-testid="portfolio-page"
      className="max-w-atelier mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-6 pb-16 space-y-4 sm:space-y-6"
    >
      {/* Header + 2 Independent Sub-tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4">
        <div className="space-y-1.5 sm:space-y-2 max-w-2xl">
          <span className="glass-pill px-3 py-0.5 sm:px-3.5 sm:py-1 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.16em] text-slateAccent inline-block">
            PORTFOLIO ARCHIVE
          </span>
          <InlineEditable
            textKey="portfolio.heading"
            as="h1"
            className="font-display text-2xl sm:text-4xl font-semibold text-charcoal"
          />
          <InlineEditable
            textKey={subTab === 'compare' ? 'portfolio.compareHint' : 'portfolio.gallerySub'}
            as="p"
            className="text-xs sm:text-sm text-graphite leading-relaxed"
          />
        </div>

        {/* Independent Sub-tab Switcher */}
        <div
          className="glass-pill p-1.5 inline-flex items-center gap-1 self-start lg:self-auto"
          role="tablist"
          aria-label={lang === 'zh-CN' ? '作品子分页' : 'Portfolio Sub-tabs'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'compare'}
            data-testid="portfolio-tab-compare"
            onClick={() => setSubTab('compare')}
            className={`min-h-[42px] px-5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'compare'
                ? 'bg-slateAccent text-ceramic shadow-sm'
                : 'text-graphite hover:text-charcoal'
            }`}
          >
            <InlineEditable textKey="portfolio.tabCompare" as="span" />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'gallery'}
            data-testid="portfolio-tab-gallery"
            onClick={() => setSubTab('gallery')}
            className={`min-h-[42px] px-5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'gallery'
                ? 'bg-slateAccent text-ceramic shadow-sm'
                : 'text-graphite hover:text-charcoal'
            }`}
          >
            <InlineEditable textKey="portfolio.tabGallery" as="span" />
            <span className="ml-1.5 tabular-num text-[11px] opacity-75">
              ({portfolioWorks.length})
            </span>
          </button>
        </div>
      </div>

      {/* Render strictly one sub-tab at a time */}
      {subTab === 'compare' ? (
        <CompareSlider
          pairs={comparePairs}
          lang={lang}
          onAddRefToInquiry={handleInquireCompare}
        />
      ) : (
        <GalleryGrid
          works={portfolioWorks}
          lang={lang}
          onInquireWork={handleInquireWork}
        />
      )}
    </section>
  );
}
