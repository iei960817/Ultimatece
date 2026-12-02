import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAtelier } from '../context/AtelierContext';
import { InlineEditable } from '../components/admin/InlineEditable';
import { PricingGate } from '../components/packages/PricingGate';
import { WeddingPackageExplorer } from '../components/packages/WeddingPackageExplorer';
import { AddonsCatalog } from '../components/packages/AddonsCatalog';
import { SpecialServicesAndCarpet } from '../components/packages/SpecialServicesAndCarpet';

type PackagesSubTab = 'wedding' | 'addons' | 'services';

export interface PackagesPageProps {
  onOpenInquiry?: () => void;
}

export function PackagesPage({ onOpenInquiry }: PackagesPageProps) {
  const { lang, currentVisitor, config } = useAtelier();
  const [subTab, setSubTab] = useState<PackagesSubTab>('wedding');

  return (
    <section
      data-testid="packages-page"
      className="max-w-atelier mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 space-y-6"
    >
      {/* Header + Sub-page Segmented Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="glass-pill px-3.5 py-1 text-[11px] font-mono uppercase tracking-[0.16em] text-slateAccent">
              RM PACKAGES & PRICING
            </span>
            {currentVisitor ? (
              <span
                data-testid="visitor-verified-chip"
                className="glass-pill px-3.5 py-1 text-[11px] text-graphite inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-slateAccent" />
                <span>{currentVisitor.email}</span>
              </span>
            ) : !config.authConfig.requireGmailForPricing ? (
              <span className="glass-pill px-3.5 py-1 text-[11px] text-graphite">
                {lang === 'zh-CN' ? '已开放免登录浏览' : 'Open Pricing Preview'}
              </span>
            ) : null}
          </div>

          <InlineEditable
            textKey="packages.heading"
            as="h1"
            className="font-display text-3xl sm:text-4xl font-semibold text-charcoal"
          />
        </div>

        {/* 3 Independent Sub-tabs */}
        <div
          className="glass-pill p-1.5 inline-flex flex-wrap items-center gap-1 self-start lg:self-auto"
          role="tablist"
          aria-label={lang === 'zh-CN' ? '配套子分页' : 'Packages Sub-tabs'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'wedding'}
            data-testid="packages-tab-wedding"
            onClick={() => setSubTab('wedding')}
            className={`min-h-[42px] px-4 sm:px-5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'wedding'
                ? 'bg-slateAccent text-ceramic shadow-sm'
                : 'text-graphite hover:text-charcoal'
            }`}
          >
            <InlineEditable textKey="packages.tabWedding" as="span" />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'addons'}
            data-testid="packages-tab-addons"
            onClick={() => setSubTab('addons')}
            className={`min-h-[42px] px-4 sm:px-5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'addons'
                ? 'bg-slateAccent text-ceramic shadow-sm'
                : 'text-graphite hover:text-charcoal'
            }`}
          >
            <InlineEditable textKey="packages.tabAddons" as="span" />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'services'}
            data-testid="packages-tab-services"
            onClick={() => setSubTab('services')}
            className={`min-h-[42px] px-4 sm:px-5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'services'
                ? 'bg-slateAccent text-ceramic shadow-sm'
                : 'text-graphite hover:text-charcoal'
            }`}
          >
            <InlineEditable textKey="packages.tabServices" as="span" />
          </button>
        </div>
      </div>

      {/* Gated Pricing Content */}
      <PricingGate>
        {subTab === 'wedding' ? (
          <WeddingPackageExplorer onOpenInquiry={onOpenInquiry} />
        ) : subTab === 'addons' ? (
          <AddonsCatalog />
        ) : (
          <SpecialServicesAndCarpet />
        )}
      </PricingGate>
    </section>
  );
}
