import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import { useResolvedMedia } from '../../hooks/useResolvedMedia';
import { formatRm } from '../../utils/whatsapp';
import { InlineEditable } from '../admin/InlineEditable';
import type { MediaRef, PackageItemKey } from '../../types/atelier';

const PACKAGE_ITEM_ORDER: PackageItemKey[] = [
  'backdrop',
  'memoryLane',
  'walkway',
  'roundStage',
  'reception',
];

function FeatheredPackagePhoto({
  imageRef,
  alt,
}: {
  imageRef: MediaRef;
  alt: string;
}) {
  const url = useResolvedMedia(imageRef);

  if (!url) {
    return <div className="w-full h-full bg-glacial/70" />;
  }

  return (
    <img
      src={url}
      alt={alt}
      className="w-full h-full object-cover"
    />
  );
}

export interface WeddingPackageExplorerProps {
  onOpenInquiry?: () => void;
}

export function WeddingPackageExplorer({ onOpenInquiry }: WeddingPackageExplorerProps) {
  const { config, lang, addToInquiry, logVisitorAction } = useAtelier();
  const [selectedPkgId, setSelectedPkgId] = useState<'A' | 'C' | 'D'>(
    config.packages[config.packages.length - 1]?.id ?? 'D'
  );
  const [selectedItemKey, setSelectedItemKey] = useState<PackageItemKey>('roundStage');
  const [slideIdx, setSlideIdx] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  const activePkg =
    config.packages.find((p) => p.id === selectedPkgId) ?? config.packages[0];

  // Ensure valid default item selection when active package loads
  useEffect(() => {
    if (!activePkg) return;
    if (!PACKAGE_ITEM_ORDER.includes(selectedItemKey)) {
      setSelectedItemKey(activePkg.includedItems[0] ?? 'backdrop');
    }
  }, [activePkg, selectedItemKey]);

  const handleSelectPackage = (pkgId: 'A' | 'C' | 'D') => {
    setSelectedPkgId(pkgId);
    setSlideIdx(0);
    const nextPkg = config.packages.find((p) => p.id === pkgId);
    if (nextPkg && !nextPkg.includedItems.includes(selectedItemKey)) {
      setSelectedItemKey(nextPkg.includedItems[0] ?? 'backdrop');
    }
  };

  const handleSelectItem = (key: PackageItemKey) => {
    setSelectedItemKey(key);
    setSlideIdx(0);
  };

  if (!activePkg) {
    return null;
  }

  const sharedAsset = config.sharedPackageItems[selectedItemKey];
  const overrideAsset = activePkg.itemOverrides[selectedItemKey];
  const resolvedTitle = overrideAsset?.title?.[lang] || sharedAsset.title[lang];
  const resolvedDesc = overrideAsset?.plainDesc?.[lang] || sharedAsset.plainDesc[lang];
  const resolvedImages =
    overrideAsset?.images && overrideAsset.images.length > 0
      ? overrideAsset.images
      : sharedAsset.images;

  const safeSlideIdx =
    resolvedImages.length > 0 ? slideIdx % resolvedImages.length : 0;
  const currentImageRef = resolvedImages[safeSlideIdx] ?? '';
  const isItemIncluded = activePkg.includedItems.includes(selectedItemKey);

  const handleAddPackageToInquiry = () => {
    const includedNames = activePkg.includedItems
      .map((k) => {
        const ov = activePkg.itemOverrides[k];
        return ov?.title?.[lang] || config.sharedPackageItems[k].title[lang];
      })
      .join(' + ');

    addToInquiry({
      id: `package-${activePkg.id}`,
      type: 'package',
      title: activePkg.name[lang],
      detail: includedNames,
      priceText: formatRm(activePkg.priceRm),
      numericRm: activePkg.priceRm,
    });
    void logVisitorAction('add_package_inquiry', `${activePkg.name[lang]} (${formatRm(activePkg.priceRm)})`);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div className="space-y-6" data-testid="wedding-package-explorer">
      {/* Package Tier Switcher (A / C / D) */}
      <div className="flex flex-wrap items-center gap-2.5">
        {config.packages.map((pkg) => {
          const active = pkg.id === activePkg.id;
          return (
            <button
              key={pkg.id}
              type="button"
              data-testid={`package-tier-${pkg.id}`}
              onClick={() => handleSelectPackage(pkg.id)}
              className={`min-h-[44px] px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-all inline-flex items-center gap-2 ${
                active
                  ? 'bg-slateAccent text-ceramic shadow-pearl'
                  : 'glass-pill text-charcoal hover:bg-ceramic'
              }`}
            >
              <span>{pkg.name[lang]}</span>
              <span className="tabular-num font-mono opacity-85">
                {formatRm(pkg.priceRm)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Unified Split Showcase Container (No hard dividing seam; mobile stacks visual stage first) */}
      <div className="glass-pearl-lg overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        {/* Left Checklist Column on Desktop (Order 2 on mobile so feathered photo leads) */}
        <div className="md:col-span-5 order-2 md:order-1 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  data-testid="active-package-title"
                  className="font-display text-2xl sm:text-3xl font-semibold text-charcoal"
                >
                  {activePkg.name[lang]}
                </h2>
                <span
                  data-testid="active-package-price"
                  className="tabular-num font-mono text-xl sm:text-2xl font-semibold text-charcoal"
                >
                  {formatRm(activePkg.priceRm)}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-graphite leading-relaxed">
                {activePkg.subtitle[lang]}
              </p>
              <InlineEditable
                textKey="packages.selectHint"
                as="p"
                className="text-[11px] font-medium text-mist"
              />
            </div>

            {/* Interactive 5-Item Checklist */}
            <ul className="space-y-2" role="listbox" aria-label={lang === 'zh-CN' ? '配套包含项目' : 'Package items'}>
              {PACKAGE_ITEM_ORDER.map((key) => {
                const itemShared = config.sharedPackageItems[key];
                const itemOv = activePkg.itemOverrides[key];
                const itemTitle = itemOv?.title?.[lang] || itemShared.title[lang];
                const included = activePkg.includedItems.includes(key);
                const upgradeNew = activePkg.upgradeNewItems.includes(key);
                const isSelected = selectedItemKey === key;

                return (
                  <li key={key}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-testid={`pkg-item-${key}`}
                      onClick={() => handleSelectItem(key)}
                      className={`w-full min-h-[48px] px-4 py-2.5 rounded-glass-sm text-left transition-all flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-ceramic shadow-pearl border border-white text-charcoal'
                          : included
                            ? 'bg-ceramic/40 hover:bg-ceramic/75 text-charcoal border border-transparent'
                            : 'bg-glacial/35 hover:bg-glacial/65 text-mist border border-dashed border-mist/35'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            isSelected
                              ? 'bg-slateAccent'
                              : included
                                ? 'bg-charcoal/35'
                                : 'bg-mist/50'
                          }`}
                        />
                        <span
                          className={`text-xs sm:text-sm truncate ${
                            isSelected
                              ? 'font-semibold text-charcoal'
                              : included
                                ? 'font-medium text-charcoal'
                                : 'font-normal text-graphite/70'
                          }`}
                        >
                          {itemTitle}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {upgradeNew && (
                          <span
                            data-testid={`pkg-upgrade-badge-${key}`}
                            className="rounded-full bg-glacial px-2.5 py-0.5 text-[10px] font-medium text-slateAccent"
                          >
                            <InlineEditable textKey="packages.upgradeBadge" as="span" />
                          </span>
                        )}
                        {!included && (
                          <span
                            data-testid={`pkg-unincluded-badge-${key}`}
                            className="rounded-full bg-ceramic/80 px-2.5 py-0.5 text-[10px] font-medium text-graphite"
                          >
                            {lang === 'zh-CN' ? '未包含 · 可预览' : 'Add-on Preview'}
                          </span>
                        )}
                        {isSelected && <ChevronRight className="w-3.5 h-3.5 text-slateAccent" />}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              data-testid="package-add-inquiry-btn"
              onClick={handleAddPackageToInquiry}
              className="flex-1 btn-slate min-h-[46px] px-5 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              {justAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>
                {justAdded
                  ? lang === 'zh-CN'
                    ? `已加入 ${activePkg.id} 配套`
                    : `Package ${activePkg.id} Added`
                  : lang === 'zh-CN'
                    ? `将配套 ${activePkg.id} 加入询价清单`
                    : `Add Package ${activePkg.id} to Inquiry`}
              </span>
            </button>

            {onOpenInquiry && (
              <button
                type="button"
                onClick={onOpenInquiry}
                className="btn-glass min-h-[46px] px-4 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{lang === 'zh-CN' ? '查看清单' : 'View List'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Visual Stage with Left-Edge Feathered Mask (Bottom-Edge on Mobile) */}
        <div className="md:col-span-7 order-1 md:order-2 relative min-h-[340px] sm:min-h-[420px] md:min-h-[520px] flex flex-col justify-end overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activePkg.id}-${selectedItemKey}-${safeSlideIdx}`}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 package-feather-mask"
            >
              <FeatheredPackagePhoto imageRef={currentImageRef} alt={resolvedTitle} />
            </motion.div>
          </AnimatePresence>

          {/* Upsell Flag when clicking unincluded item */}
          {!isItemIncluded && (
            <div
              data-testid="package-upsell-banner"
              className="relative z-10 m-4 sm:m-6 mb-auto self-end glass-pill px-4 py-1.5 text-[11px] font-medium text-charcoal inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-slateAccent" />
              <span>
                {lang === 'zh-CN'
                  ? '此区域未含于当前档位，可升级配套 C/D 或单独加购'
                  : 'Previewing upgrade item — included in higher tiers or available as an add-on'}
              </span>
            </div>
          )}

          {/* Frosted Plain-Language Explanation Bar + Multi-Photo Controls */}
          <div className="relative z-10 m-4 sm:m-6 p-4 sm:p-5 rounded-glass bg-ceramic/85 backdrop-blur-xl border border-white/95 shadow-pearl space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3
                  data-testid="package-preview-title"
                  className="font-display text-base sm:text-lg font-semibold text-charcoal"
                >
                  {resolvedTitle}
                </h3>
                <p
                  data-testid="package-preview-desc"
                  className="text-xs sm:text-sm text-graphite leading-relaxed"
                >
                  {resolvedDesc}
                </p>
              </div>

              {resolvedImages.length > 1 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="package-photo-prev"
                    aria-label={lang === 'zh-CN' ? '上一张参考图' : 'Previous photo'}
                    onClick={() =>
                      setSlideIdx((prev) =>
                        (prev - 1 + resolvedImages.length) % resolvedImages.length
                      )
                    }
                    className="min-h-[38px] min-w-[38px] rounded-full btn-glass inline-flex items-center justify-center"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span
                    data-testid="package-photo-counter"
                    className="tabular-num text-[11px] font-mono text-graphite px-1.5"
                  >
                    {safeSlideIdx + 1} / {resolvedImages.length}
                  </span>
                  <button
                    type="button"
                    data-testid="package-photo-next"
                    aria-label={lang === 'zh-CN' ? '下一张参考图' : 'Next photo'}
                    onClick={() =>
                      setSlideIdx((prev) => (prev + 1) % resolvedImages.length)
                    }
                    className="min-h-[38px] min-w-[38px] rounded-full btn-glass inline-flex items-center justify-center"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
