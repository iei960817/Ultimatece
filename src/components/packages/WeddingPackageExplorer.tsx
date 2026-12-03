import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import { useResolvedMedia } from '../../hooks/useResolvedMedia';
import { prepareAndStoreUpload } from '../../utils/mediaUpload';
import { formatRm } from '../../utils/whatsapp';
import { InlineEditable } from '../admin/InlineEditable';
import { InlineValue } from '../admin/InlineValue';
import type { MediaRef, PackageDefinition, PackageItemKey } from '../../types/atelier';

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

  return <img src={url} alt={alt} className="w-full h-full object-cover" />;
}

export interface WeddingPackageExplorerProps {
  onOpenInquiry?: () => void;
}

export function WeddingPackageExplorer({ onOpenInquiry }: WeddingPackageExplorerProps) {
  const { config, lang, isAdmin, saveConfig, putMediaBlob, addToInquiry, logVisitorAction } =
    useAtelier();
  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    config.packages[config.packages.length - 1]?.id ?? 'D'
  );
  const [selectedItemKey, setSelectedItemKey] = useState<PackageItemKey>('roundStage');
  const [slideIdx, setSlideIdx] = useState(0);
  const [justAdded, setJustAdded] = useState(false);
  const [editScope, setEditScope] = useState<'shared' | 'override'>('shared');

  const activePkg = config.packages.find((p) => p.id === selectedPkgId) ?? config.packages[0];

  useEffect(() => {
    if (!activePkg) return;
    if (activePkg.id !== selectedPkgId) {
      setSelectedPkgId(activePkg.id);
    }
    if (!isAdmin && !activePkg.includedItems.includes(selectedItemKey)) {
      setSelectedItemKey(activePkg.includedItems[0] ?? 'backdrop');
    }
  }, [activePkg, selectedPkgId, isAdmin, selectedItemKey]);

  useEffect(() => {
    if (!activePkg) return;
    const hasOverride = Boolean(activePkg.itemOverrides[selectedItemKey]);
    setEditScope(hasOverride ? 'override' : 'shared');
  }, [activePkg?.id, selectedItemKey]);

  const handleSelectPackage = (pkgId: string) => {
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

  const safeSlideIdx = resolvedImages.length > 0 ? slideIdx % resolvedImages.length : 0;
  const currentImageRef = resolvedImages[safeSlideIdx] ?? '';
  const isItemIncluded = activePkg.includedItems.includes(selectedItemKey);

  // Admin Mutators
  const updateActivePackage = (updater: (pkg: PackageDefinition) => PackageDefinition) =>
    saveConfig((prev) => ({
      ...prev,
      packages: prev.packages.map((p) => (p.id === activePkg.id ? updater(p) : p)),
    }));

  const handleAddPackage = async () => {
    const newId = `pkg-${Date.now()}`;
    const newPkg: PackageDefinition = {
      id: newId,
      name: {
        'zh-CN': `新定制配套 ${config.packages.length + 1}`,
        en: `Custom Package ${config.packages.length + 1}`,
      },
      badge: { 'zh-CN': '自定义', en: 'Custom' },
      priceRm: 8800,
      subtitle: {
        'zh-CN': '点击修改此配套简介，或勾选下方包含的布置区域。',
        en: 'Click to edit package subtitle or toggle included zones below.',
      },
      includedItems: ['backdrop', 'reception'],
      upgradeNewItems: [],
      itemOverrides: {},
    };
    await saveConfig((prev) => ({
      ...prev,
      packages: [...prev.packages, newPkg],
    }));
    setSelectedPkgId(newId);
    setSelectedItemKey('backdrop');
    setSlideIdx(0);
  };

  const handleDeletePackage = async () => {
    if (config.packages.length <= 1) return;
    const remaining = config.packages.filter((p) => p.id !== activePkg.id);
    await saveConfig((prev) => ({
      ...prev,
      packages: remaining,
    }));
    if (remaining[0]) {
      setSelectedPkgId(remaining[0].id);
      setSlideIdx(0);
    }
  };

  const togglePackageItemFlag = (key: PackageItemKey, field: 'includedItems' | 'upgradeNewItems') => {
    void updateActivePackage((pkg) => {
      const list = pkg[field];
      const next = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
      return { ...pkg, [field]: next };
    });
  };

  const saveScopedItemTitle = async (nextVal: string) => {
    if (editScope === 'override') {
      await updateActivePackage((pkg) => {
        const cur = pkg.itemOverrides[selectedItemKey] ?? {};
        return {
          ...pkg,
          itemOverrides: {
            ...pkg.itemOverrides,
            [selectedItemKey]: {
              ...cur,
              title: {
                'zh-CN': cur.title?.['zh-CN'] ?? sharedAsset.title['zh-CN'],
                en: cur.title?.en ?? sharedAsset.title.en,
                [lang]: nextVal,
              },
            },
          },
        };
      });
    } else {
      await saveConfig((prev) => ({
        ...prev,
        sharedPackageItems: {
          ...prev.sharedPackageItems,
          [selectedItemKey]: {
            ...prev.sharedPackageItems[selectedItemKey],
            title: {
              ...prev.sharedPackageItems[selectedItemKey].title,
              [lang]: nextVal,
            },
          },
        },
      }));
    }
  };

  const saveScopedItemDesc = async (nextVal: string) => {
    if (editScope === 'override') {
      await updateActivePackage((pkg) => {
        const cur = pkg.itemOverrides[selectedItemKey] ?? {};
        return {
          ...pkg,
          itemOverrides: {
            ...pkg.itemOverrides,
            [selectedItemKey]: {
              ...cur,
              plainDesc: {
                'zh-CN': cur.plainDesc?.['zh-CN'] ?? sharedAsset.plainDesc['zh-CN'],
                en: cur.plainDesc?.en ?? sharedAsset.plainDesc.en,
                [lang]: nextVal,
              },
            },
          },
        };
      });
    } else {
      await saveConfig((prev) => ({
        ...prev,
        sharedPackageItems: {
          ...prev.sharedPackageItems,
          [selectedItemKey]: {
            ...prev.sharedPackageItems[selectedItemKey],
            plainDesc: {
              ...prev.sharedPackageItems[selectedItemKey].plainDesc,
              [lang]: nextVal,
            },
          },
        },
      }));
    }
  };

  const saveScopedImages = async (nextImages: MediaRef[]) => {
    if (editScope === 'override') {
      await updateActivePackage((pkg) => {
        const cur = pkg.itemOverrides[selectedItemKey] ?? {};
        return {
          ...pkg,
          itemOverrides: {
            ...pkg.itemOverrides,
            [selectedItemKey]: {
              ...cur,
              images: nextImages,
            },
          },
        };
      });
    } else {
      await saveConfig((prev) => ({
        ...prev,
        sharedPackageItems: {
          ...prev.sharedPackageItems,
          [selectedItemKey]: {
            ...prev.sharedPackageItems[selectedItemKey],
            images: nextImages,
          },
        },
      }));
    }
  };

  const handleAddItemPhotos = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    const newRefs: MediaRef[] = [];
    for (const file of files) {
      newRefs.push(await prepareAndStoreUpload(file, putMediaBlob));
    }
    const baseImages =
      editScope === 'override'
        ? overrideAsset?.images && overrideAsset.images.length > 0
          ? overrideAsset.images
          : sharedAsset.images
        : sharedAsset.images;
    const nextImages = [...baseImages, ...newRefs];
    await saveScopedImages(nextImages);
    setSlideIdx(baseImages.length);
    event.target.value = '';
  };

  const handleReplaceCurrentPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const newRef = await prepareAndStoreUpload(file, putMediaBlob);
    const baseImages = [...resolvedImages];
    if (baseImages.length === 0) {
      await saveScopedImages([newRef]);
      setSlideIdx(0);
    } else {
      baseImages[safeSlideIdx] = newRef;
      await saveScopedImages(baseImages);
    }
    event.target.value = '';
  };

  const handleDeleteCurrentPhoto = async () => {
    if (resolvedImages.length === 0) return;
    const nextImages = resolvedImages.filter((_, idx) => idx !== safeSlideIdx);
    await saveScopedImages(nextImages);
    setSlideIdx(0);
  };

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
    void logVisitorAction(
      'add_package_inquiry',
      `${activePkg.name[lang]} (${formatRm(activePkg.priceRm)})`
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div className="space-y-6" data-testid="wedding-package-explorer">
      {/* Package Tier Switcher + Admin Add Package */}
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
              <span className="tabular-num font-mono opacity-85">{formatRm(pkg.priceRm)}</span>
            </button>
          );
        })}

        {isAdmin && (
          <button
            type="button"
            data-testid="admin-add-package-btn"
            onClick={() => void handleAddPackage()}
            className="min-h-[44px] px-4 rounded-full btn-glass text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'zh-CN' ? '新增配套' : 'Add Package'}</span>
          </button>
        )}
      </div>

      {/* Unified Split Showcase Container */}
      <div className="glass-pearl-lg overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        {/* Left Checklist Column on Desktop */}
        <div className="md:col-span-5 order-2 md:order-1 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <InlineValue
                  as="h2"
                  testId="active-package-title"
                  value={activePkg.name[lang]}
                  label={lang === 'zh-CN' ? '修改配套名称' : 'Edit Package Name'}
                  onSave={(next) =>
                    updateActivePackage((pkg) => ({
                      ...pkg,
                      name: { ...pkg.name, [lang]: next.trim() || pkg.name[lang] },
                    }))
                  }
                  className="font-display text-2xl sm:text-3xl font-semibold text-charcoal"
                />

                <InlineValue
                  as="span"
                  inputType="number"
                  testId="active-package-price"
                  value={String(activePkg.priceRm)}
                  displayValue={formatRm(activePkg.priceRm)}
                  label={lang === 'zh-CN' ? '修改配套价钱 (RM)' : 'Edit Package Price (RM)'}
                  onSave={(next) => {
                    const num = Number(next);
                    if (!Number.isFinite(num) || num < 0) return;
                    return updateActivePackage((pkg) => ({ ...pkg, priceRm: num }));
                  }}
                  className="tabular-num font-mono text-xl sm:text-2xl font-semibold text-charcoal"
                />
              </div>

              <InlineValue
                as="p"
                multiline
                testId="active-package-subtitle"
                value={activePkg.subtitle[lang]}
                label={lang === 'zh-CN' ? '修改配套简介' : 'Edit Package Subtitle'}
                onSave={(next) =>
                  updateActivePackage((pkg) => ({
                    ...pkg,
                    subtitle: { ...pkg.subtitle, [lang]: next },
                  }))
                }
                className="text-xs sm:text-sm text-graphite leading-relaxed"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <InlineEditable
                  textKey="packages.selectHint"
                  as="p"
                  className="text-[11px] font-medium text-mist"
                />

                {isAdmin && config.packages.length > 1 && (
                  <button
                    type="button"
                    data-testid="admin-delete-package-btn"
                    onClick={() => void handleDeletePackage()}
                    className="inline-flex items-center gap-1 rounded-full bg-glacial/80 hover:bg-glacial px-2.5 py-1 text-[11px] font-medium text-charcoal"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{lang === 'zh-CN' ? '删除此配套' : 'Delete Package'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Interactive 5-Item Checklist */}
            <ul
              className="space-y-2"
              role="listbox"
              aria-label={lang === 'zh-CN' ? '配套包含项目' : 'Package items'}
            >
              {(isAdmin
                ? PACKAGE_ITEM_ORDER
                : PACKAGE_ITEM_ORDER.filter((key) => activePkg.includedItems.includes(key))
              ).map((key) => {
                const itemShared = config.sharedPackageItems[key];
                const itemOv = activePkg.itemOverrides[key];
                const itemTitle = itemOv?.title?.[lang] || itemShared.title[lang];
                const included = activePkg.includedItems.includes(key);
                const upgradeNew = activePkg.upgradeNewItems.includes(key);
                const isSelected = selectedItemKey === key;

                return (
                  <li key={key} className="space-y-1">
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
                        {!included && isAdmin && (
                          <span
                            data-testid={`pkg-unincluded-badge-${key}`}
                            className="rounded-full bg-ceramic/80 px-2.5 py-0.5 text-[10px] font-medium text-graphite"
                          >
                            {lang === 'zh-CN' ? '未包含 · 前台已隐藏' : 'Excluded · Hidden on Site'}
                          </span>
                        )}
                        {isSelected && <ChevronRight className="w-3.5 h-3.5 text-slateAccent" />}
                      </div>
                    </button>

                    {/* Admin per-item inclusion & upgrade tag toggles */}
                    {isAdmin && (
                      <div className="flex items-center gap-1.5 pl-4 text-[11px]">
                        <button
                          type="button"
                          data-testid={`admin-toggle-include-${key}`}
                          onClick={() => togglePackageItemFlag(key, 'includedItems')}
                          className={`rounded-full px-2.5 py-0.5 transition-colors ${
                            included
                              ? 'bg-slateAccent text-ceramic'
                              : 'bg-ceramic/80 text-graphite border border-mist/25'
                          }`}
                        >
                          {included
                            ? lang === 'zh-CN'
                              ? '已包含'
                              : 'Included'
                            : lang === 'zh-CN'
                              ? '设为包含'
                              : 'Set Included'}
                        </button>
                        <button
                          type="button"
                          data-testid={`admin-toggle-upgrade-${key}`}
                          onClick={() => togglePackageItemFlag(key, 'upgradeNewItems')}
                          className={`rounded-full px-2.5 py-0.5 transition-colors ${
                            upgradeNew
                              ? 'bg-glacial text-slateAccent font-medium'
                              : 'bg-ceramic/80 text-graphite border border-mist/25'
                          }`}
                        >
                          {upgradeNew
                            ? lang === 'zh-CN'
                              ? '升级新增: 开'
                              : 'Upgrade Tag: ON'
                            : lang === 'zh-CN'
                              ? '标为升级新增'
                              : 'Mark Upgrade'}
                        </button>
                      </div>
                    )}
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
                    ? `已加入 ${activePkg.name[lang]}`
                    : `Added ${activePkg.name[lang]}`
                  : lang === 'zh-CN'
                    ? `将「${activePkg.name[lang]}」加入询价清单`
                    : `Add ${activePkg.name[lang]} to Inquiry`}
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

        {/* Right Visual Stage with Left-Edge Feathered Mask */}
        <div className="md:col-span-7 order-1 md:order-2 relative min-h-[360px] sm:min-h-[440px] md:min-h-[540px] flex flex-col justify-between overflow-hidden">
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

          {/* Top Bar: Admin Photo/Scope Controls OR Upsell Notice */}
          <div className="relative z-10 p-4 sm:p-6 flex flex-wrap items-start justify-between gap-2">
            {isAdmin ? (
              <div
                data-testid="admin-pkg-photo-bar"
                className="glass-pill p-1.5 flex flex-wrap items-center gap-1.5 bg-ceramic/90"
              >
                <button
                  type="button"
                  onClick={() =>
                    setEditScope((prev) => (prev === 'shared' ? 'override' : 'shared'))
                  }
                  className={`min-h-[34px] px-3 rounded-full text-[11px] font-medium transition-colors ${
                    editScope === 'override'
                      ? 'bg-slateAccent text-ceramic'
                      : 'bg-glacial text-charcoal'
                  }`}
                >
                  {editScope === 'override'
                    ? lang === 'zh-CN'
                      ? '编辑范围：仅当前配套'
                      : 'Scope: This Package Only'
                    : lang === 'zh-CN'
                      ? '编辑范围：全配套共用'
                      : 'Scope: Shared Library'}
                </button>

                <label className="min-h-[34px] px-3 rounded-full bg-ceramic border border-mist/25 hover:bg-white text-[11px] font-medium text-charcoal inline-flex items-center gap-1 cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{lang === 'zh-CN' ? '添加图片' : 'Add Photo'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    data-testid="admin-pkg-add-photo"
                    onChange={(e) => void handleAddItemPhotos(e)}
                    className="sr-only"
                  />
                </label>

                {resolvedImages.length > 0 && (
                  <>
                    <label className="min-h-[34px] px-3 rounded-full bg-ceramic border border-mist/25 hover:bg-white text-[11px] font-medium text-charcoal inline-flex items-center gap-1 cursor-pointer">
                      <RefreshCw className="w-3 h-3" />
                      <span>{lang === 'zh-CN' ? '替换当前图' : 'Replace'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        data-testid="admin-pkg-replace-photo"
                        onChange={(e) => void handleReplaceCurrentPhoto(e)}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      data-testid="admin-pkg-delete-photo"
                      onClick={() => void handleDeleteCurrentPhoto()}
                      className="min-h-[34px] px-3 rounded-full bg-ceramic border border-mist/25 hover:bg-white text-[11px] font-medium text-charcoal inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{lang === 'zh-CN' ? '删图' : 'Remove'}</span>
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div />
            )}

            {!isItemIncluded && (
              <div
                data-testid="package-upsell-banner"
                className="glass-pill px-4 py-1.5 text-[11px] font-medium text-charcoal inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-slateAccent" />
                <span>
                  {lang === 'zh-CN'
                    ? '此区域未含于当前档位，可升级或单独加购'
                    : 'Previewing upgrade item — available in higher tiers or add-ons'}
                </span>
              </div>
            )}
          </div>

          {/* Bottom Frosted Explanation Bar (Inline Editable in Admin Mode) */}
          <div className="relative z-10 m-4 sm:m-6 mt-auto p-4 sm:p-5 rounded-glass bg-ceramic/85 backdrop-blur-xl border border-white/95 shadow-pearl space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 flex-1 min-w-0">
                <InlineValue
                  as="h3"
                  testId="package-preview-title"
                  value={resolvedTitle}
                  label={
                    editScope === 'override'
                      ? lang === 'zh-CN'
                        ? '修改当前配套此区域名称'
                        : 'Edit Item Title (This Package)'
                      : lang === 'zh-CN'
                        ? '修改共用区域名称'
                        : 'Edit Shared Item Title'
                  }
                  onSave={saveScopedItemTitle}
                  className="font-display text-base sm:text-lg font-semibold text-charcoal"
                />
                <InlineValue
                  as="p"
                  multiline
                  testId="package-preview-desc"
                  value={resolvedDesc}
                  label={
                    editScope === 'override'
                      ? lang === 'zh-CN'
                        ? '修改当前配套此区域说明'
                        : 'Edit Item Explanation (This Package)'
                      : lang === 'zh-CN'
                        ? '修改共用区域说明'
                        : 'Edit Shared Item Explanation'
                  }
                  onSave={saveScopedItemDesc}
                  className="text-xs sm:text-sm text-graphite leading-relaxed"
                />
              </div>

              {resolvedImages.length > 1 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="package-photo-prev"
                    aria-label={lang === 'zh-CN' ? '上一张参考图' : 'Previous photo'}
                    onClick={() =>
                      setSlideIdx(
                        (prev) => (prev - 1 + resolvedImages.length) % resolvedImages.length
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
                    onClick={() => setSlideIdx((prev) => (prev + 1) % resolvedImages.length)}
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
