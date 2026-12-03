import { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Lock,
  Plus,
  Ruler,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import { useResolvedMedia } from '../../hooks/useResolvedMedia';
import { calculateCarpetQuote } from '../../utils/carpetCalculator';
import { prepareAndStoreUpload } from '../../utils/mediaUpload';
import { formatRm } from '../../utils/whatsapp';
import { InlineEditable } from '../admin/InlineEditable';
import { InlineValue } from '../admin/InlineValue';
import type { MediaRef, SpecialServiceItem } from '../../types/atelier';

function ServicePhoto({ imageRef, alt }: { imageRef: MediaRef; alt: string }) {
  const url = useResolvedMedia(imageRef);
  if (!url) return <div className="w-full h-full bg-glacial/70" />;
  return <img src={url} alt={alt} className="w-full h-full object-cover" />;
}

function ServiceCard({
  service,
  lang,
  isAdmin,
  onAdd,
  onUpdate,
  onDelete,
  onUploadPhotos,
  onRemovePhoto,
}: {
  service: SpecialServiceItem;
  lang: 'zh-CN' | 'en';
  isAdmin: boolean;
  onAdd: (service: SpecialServiceItem, tierIndex: number) => void;
  onUpdate: (updater: (svc: SpecialServiceItem) => SpecialServiceItem) => Promise<void>;
  onDelete: () => Promise<void>;
  onUploadPhotos: (files: File[]) => Promise<void>;
  onRemovePhoto: (index: number) => Promise<void>;
}) {
  const [tierIdx, setTierIdx] = useState(0);
  const [added, setAdded] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);

  const safeTierIdx = service.tiers.length > 0 ? tierIdx % service.tiers.length : 0;
  const activeTier = service.tiers[safeTierIdx] ?? service.tiers[0];
  const images = service.images ?? [];
  const safeImgIdx = images.length > 0 ? imgIdx % images.length : 0;

  if (!activeTier) return null;

  return (
    <article
      data-testid={`service-card-${service.id}`}
      className="glass-pearl overflow-hidden flex flex-col justify-between"
    >
      {images.length > 0 && (
        <div className="relative aspect-[16/9] w-full bg-glacial/60 overflow-hidden">
          <ServicePhoto imageRef={images[safeImgIdx]} alt={service.name[lang]} />

          {images.length > 1 && (
            <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 glass-pill px-1.5 py-1">
              <button
                type="button"
                aria-label={lang === 'zh-CN' ? '上一张' : 'Previous'}
                onClick={() => setImgIdx((prev) => (prev - 1 + images.length) % images.length)}
                className="h-7 w-7 rounded-full inline-flex items-center justify-center hover:bg-ceramic text-charcoal"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="tabular-num text-[11px] font-mono text-charcoal px-1">
                {safeImgIdx + 1}/{images.length}
              </span>
              <button
                type="button"
                aria-label={lang === 'zh-CN' ? '下一张' : 'Next'}
                onClick={() => setImgIdx((prev) => (prev + 1) % images.length)}
                className="h-7 w-7 rounded-full inline-flex items-center justify-center hover:bg-ceramic text-charcoal"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                void onRemovePhoto(safeImgIdx);
                setImgIdx(0);
              }}
              aria-label={lang === 'zh-CN' ? '删除当前照片' : 'Remove photo'}
              className="absolute top-2.5 right-2.5 min-h-[36px] px-3 rounded-full glass-pill text-[11px] font-medium text-charcoal inline-flex items-center gap-1 hover:bg-ceramic"
            >
              <Trash2 className="w-3 h-3" />
              <span>{lang === 'zh-CN' ? '删图' : 'Remove'}</span>
            </button>
          )}
        </div>
      )}

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-0">
              <span className="glass-pill px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slateAccent inline-flex items-center gap-1.5">
                {service.group === 'instant_print' ? (
                  <Camera className="w-3 h-3" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                <span>{service.group === 'instant_print' ? 'INSTANT PRINT' : 'CEREMONY FX'}</span>
              </span>

              <InlineValue
                as="h3"
                value={service.name[lang]}
                label={lang === 'zh-CN' ? '修改服务名称' : 'Edit Service Title'}
                onSave={(next) =>
                  onUpdate((svc) => ({
                    ...svc,
                    name: { ...svc.name, [lang]: next.trim() || svc.name[lang] },
                  }))
                }
                className="font-display text-lg sm:text-xl font-semibold text-charcoal pt-1 block"
              />
            </div>

            <InlineValue
              as="span"
              inputType="number"
              value={String(activeTier.priceRm)}
              displayValue={formatRm(activeTier.priceRm)}
              label={lang === 'zh-CN' ? '修改当前档位价格 (RM)' : 'Edit Tier Price (RM)'}
              onSave={(next) => {
                const num = Number(next);
                if (!Number.isFinite(num) || num < 0) return;
                return onUpdate((svc) => ({
                  ...svc,
                  tiers: svc.tiers.map((t, idx) =>
                    idx === safeTierIdx ? { ...t, priceRm: num } : t
                  ),
                }));
              }}
              className="tabular-num font-mono text-lg font-semibold text-charcoal shrink-0"
            />
          </div>

          <InlineValue
            as="p"
            multiline
            value={service.summary[lang]}
            label={lang === 'zh-CN' ? '修改服务简介' : 'Edit Service Description'}
            onSave={(next) =>
              onUpdate((svc) => ({
                ...svc,
                summary: { ...svc.summary, [lang]: next },
              }))
            }
            className="text-xs sm:text-sm text-graphite leading-relaxed"
          />

          {/* Tier Selector Pills */}
          <div className="flex flex-wrap gap-2 pt-1 items-center">
            {service.tiers.map((tier, idx) => {
              const active = idx === safeTierIdx;
              return (
                <button
                  key={tier.id}
                  type="button"
                  data-testid={`service-tier-${tier.id}`}
                  onClick={() => setTierIdx(idx)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs transition-colors inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-slateAccent text-ceramic font-medium'
                      : 'bg-ceramic/80 text-charcoal border border-white hover:bg-ceramic'
                  }`}
                >
                  <span>{tier.label[lang]}</span>
                  <span className="tabular-num font-mono opacity-80">
                    {formatRm(tier.priceRm)}
                  </span>
                </button>
              );
            })}

            {isAdmin && (
              <button
                type="button"
                onClick={() =>
                  void onUpdate((svc) => ({
                    ...svc,
                    tiers: [
                      ...svc.tiers,
                      {
                        id: `tier-${Date.now()}`,
                        label: { 'zh-CN': '新增规格', en: 'New Tier' },
                        priceRm: 1000,
                      },
                    ],
                  }))
                }
                className="min-h-[36px] px-3 rounded-full btn-glass text-[11px] font-medium inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>{lang === 'zh-CN' ? '加档位' : 'Add Tier'}</span>
              </button>
            )}
          </div>

          {/* Admin inline editor for active tier label & note */}
          {isAdmin && (
            <div className="rounded-xl bg-alabaster/80 border border-white p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-mist">{lang === 'zh-CN' ? '当前档位名称:' : 'Tier:'}</span>
                <InlineValue
                  as="span"
                  value={activeTier.label[lang]}
                  label={lang === 'zh-CN' ? '修改档位名称' : 'Edit Tier Name'}
                  onSave={(next) =>
                    onUpdate((svc) => ({
                      ...svc,
                      tiers: svc.tiers.map((t, idx) =>
                        idx === safeTierIdx
                          ? { ...t, label: { ...t.label, [lang]: next.trim() || t.label[lang] } }
                          : t
                      ),
                    }))
                  }
                  className="font-medium text-charcoal"
                />
              </div>

              {service.tiers.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    void onUpdate((svc) => ({
                      ...svc,
                      tiers: svc.tiers.filter((_, idx) => idx !== safeTierIdx),
                    }));
                    setTierIdx(0);
                  }}
                  className="text-graphite hover:text-charcoal"
                >
                  {lang === 'zh-CN' ? '删此档位' : 'Remove Tier'}
                </button>
              )}
            </div>
          )}

          {(activeTier.note || isAdmin) && (
            <InlineValue
              as="p"
              value={activeTier.note?.[lang] ?? (lang === 'zh-CN' ? '添加档位备注...' : 'Add tier note...')}
              label={lang === 'zh-CN' ? '修改档位备注' : 'Edit Tier Note'}
              onSave={(next) =>
                onUpdate((svc) => ({
                  ...svc,
                  tiers: svc.tiers.map((t, idx) =>
                    idx === safeTierIdx
                      ? {
                          ...t,
                          note: {
                            'zh-CN': t.note?.['zh-CN'] ?? next,
                            en: t.note?.en ?? next,
                            [lang]: next,
                          },
                        }
                      : t
                  ),
                }))
              }
              className="text-[11px] text-mist"
            />
          )}
        </div>

        <div className="space-y-2">
          {isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-mist/15">
              <label className="min-h-[36px] px-3 rounded-full btn-glass text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{lang === 'zh-CN' ? '添加图片' : 'Add Photo'}</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length > 0) void onUploadPhotos(files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => void onDelete()}
                className="min-h-[36px] px-3 rounded-full bg-glacial/80 hover:bg-glacial text-[11px] font-medium text-charcoal inline-flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>{lang === 'zh-CN' ? '删除服务' : 'Delete Service'}</span>
              </button>
            </div>
          )}

          <button
            type="button"
            data-testid={`service-add-${service.id}`}
            onClick={() => {
              onAdd(service, safeTierIdx);
              setAdded(true);
              window.setTimeout(() => setAdded(false), 1500);
            }}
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
                  ? `加入 ${activeTier.label[lang]} 至询价清单`
                  : `Add ${activeTier.label[lang]} to Inquiry`}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}

export function SpecialServicesAndCarpet() {
  const { config, lang, isAdmin, saveConfig, putMediaBlob, addToInquiry, logVisitorAction } =
    useAtelier();
  const fxServices = useMemo(
    () => config.specialServices.filter((s) => s.group === 'fx'),
    [config.specialServices]
  );
  const printServices = useMemo(
    () => config.specialServices.filter((s) => s.group === 'instant_print'),
    [config.specialServices]
  );

  // Smart Carpet Budget Calculator State
  const [isVenueCarpetFloor, setIsVenueCarpetFloor] = useState<boolean>(false);
  const [withWoodSelected, setWithWoodSelected] = useState<boolean>(false);
  const [selectedLength, setSelectedLength] = useState<number>(
    config.carpetConfig.lengths[1] ?? config.carpetConfig.lengths[0] ?? 60
  );
  const [carpetAdded, setCarpetAdded] = useState(false);

  useEffect(() => {
    const lengths = config.carpetConfig.lengths;
    if (lengths.length > 0 && !lengths.includes(selectedLength)) {
      setSelectedLength(lengths[0]);
    }
  }, [config.carpetConfig.lengths, selectedLength]);

  const carpetResult = calculateCarpetQuote(
    {
      isVenueCarpetFloor,
      lengthFt: selectedLength,
      withWoodSelected,
    },
    config.carpetConfig
  );

  const handleAddService = (service: SpecialServiceItem, tierIndex: number) => {
    const tier = service.tiers[tierIndex] ?? service.tiers[0];
    if (!tier) return;
    addToInquiry({
      id: `${service.id}-${tier.id}`,
      type: service.group === 'instant_print' ? 'instant_print' : 'fx',
      title: `${service.name[lang]} · ${tier.label[lang]}`,
      detail: tier.note?.[lang] ?? service.summary[lang],
      priceText: formatRm(tier.priceRm),
      numericRm: tier.priceRm,
    });
    void logVisitorAction('add_service', `${service.name[lang]} (${tier.label[lang]})`);
  };

  const handleCreateService = (group: 'fx' | 'instant_print') => {
    const newSvc: SpecialServiceItem = {
      id: `svc-${Date.now()}`,
      group,
      name: {
        'zh-CN': group === 'fx' ? '全新特效服务' : '全新即时打印服务',
        en: group === 'fx' ? 'New Ceremony FX' : 'New Instant Print Package',
      },
      summary: {
        'zh-CN': '点击修改此项服务的详细说明与注意事项。',
        en: 'Click to edit service description and details.',
      },
      tiers: [
        {
          id: `tier-${Date.now()}`,
          label: { 'zh-CN': '标准方案', en: 'Standard Plan' },
          priceRm: 1200,
        },
      ],
      images: [],
    };
    return saveConfig((prev) => ({
      ...prev,
      specialServices: [...prev.specialServices, newSvc],
    }));
  };

  const updateService = (id: string, updater: (svc: SpecialServiceItem) => SpecialServiceItem) =>
    saveConfig((prev) => ({
      ...prev,
      specialServices: prev.specialServices.map((s) => (s.id === id ? updater(s) : s)),
    }));

  const deleteService = (id: string) =>
    saveConfig((prev) => ({
      ...prev,
      specialServices: prev.specialServices.filter((s) => s.id !== id),
    }));

  const uploadServicePhotos = async (id: string, files: File[]) => {
    const newRefs: MediaRef[] = [];
    for (const file of files) {
      newRefs.push(await prepareAndStoreUpload(file, putMediaBlob));
    }
    await updateService(id, (svc) => ({
      ...svc,
      images: [...(svc.images ?? []), ...newRefs],
    }));
  };

  const removeServicePhoto = (id: string, index: number) =>
    updateService(id, (svc) => ({
      ...svc,
      images: (svc.images ?? []).filter((_, idx) => idx !== index),
    }));

  const handleAddCarpetToInquiry = () => {
    const baseLabel = carpetResult.effectiveWithWood
      ? lang === 'zh-CN'
        ? `有木底 ${carpetResult.widthFt}ft`
        : `With Wood Base ${carpetResult.widthFt}ft`
      : lang === 'zh-CN'
        ? `无木底 ${carpetResult.widthFt}ft`
        : `No Wood Base ${carpetResult.widthFt}ft`;

    const floorLabel = carpetResult.isVenueCarpetFloor
      ? lang === 'zh-CN'
        ? '场地原为地毯地面(自动锁定木底)'
        : 'Carpeted venue floor (wood base locked)'
      : lang === 'zh-CN'
        ? '非地毯硬地面'
        : 'Hard venue floor';

    const title =
      lang === 'zh-CN'
        ? `走道白地毯预算 · ${carpetResult.lengthFt}ft (${baseLabel})`
        : `Aisle White Carpet · ${carpetResult.lengthFt}ft (${baseLabel})`;
    const detail = `${floorLabel} · ${carpetResult.areaSqft} sqft × RM ${carpetResult.ratePerSqft}/sqft`;

    addToInquiry({
      id: `carpet-${carpetResult.lengthFt}-${carpetResult.effectiveWithWood ? 'wood' : 'nowood'}`,
      type: 'carpet',
      title,
      detail,
      priceText: formatRm(carpetResult.totalRm),
      numericRm: carpetResult.totalRm,
    });
    void logVisitorAction('add_carpet_quote', `${title} — ${formatRm(carpetResult.totalRm)}`);
    setCarpetAdded(true);
    window.setTimeout(() => setCarpetAdded(false), 1600);
  };

  return (
    <div className="space-y-10" data-testid="special-services-panel">
      {/* 1. Ceremony Special Effects */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <InlineEditable
            textKey="services.fxHeading"
            as="h2"
            className="font-display text-2xl font-semibold text-charcoal"
          />
          {isAdmin && (
            <button
              type="button"
              onClick={() => void handleCreateService('fx')}
              className="btn-glass min-h-[38px] px-4 text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'zh-CN' ? '新增特效' : 'Add FX'}</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fxServices.map((svc) => (
            <ServiceCard
              key={svc.id}
              service={svc}
              lang={lang}
              isAdmin={isAdmin}
              onAdd={handleAddService}
              onUpdate={(updater) => updateService(svc.id, updater)}
              onDelete={() => deleteService(svc.id)}
              onUploadPhotos={(files) => uploadServicePhotos(svc.id, files)}
              onRemovePhoto={(idx) => removeServicePhoto(svc.id, idx)}
            />
          ))}
        </div>
      </div>

      {/* 2. Instant Print */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <InlineEditable
            textKey="services.ipHeading"
            as="h2"
            className="font-display text-2xl font-semibold text-charcoal"
          />
          {isAdmin && (
            <button
              type="button"
              onClick={() => void handleCreateService('instant_print')}
              className="btn-glass min-h-[38px] px-4 text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'zh-CN' ? '新增服务' : 'Add Service'}</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {printServices.map((svc) => (
            <ServiceCard
              key={svc.id}
              service={svc}
              lang={lang}
              isAdmin={isAdmin}
              onAdd={handleAddService}
              onUpdate={(updater) => updateService(svc.id, updater)}
              onDelete={() => deleteService(svc.id)}
              onUploadPhotos={(files) => uploadServicePhotos(svc.id, files)}
              onRemovePhoto={(idx) => removeServicePhoto(svc.id, idx)}
            />
          ))}
        </div>
      </div>

      {/* 3. Smart Carpet Budget Calculator */}
      <div data-testid="carpet-calculator" className="glass-pearl-lg p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="glass-pill px-3.5 py-1 text-[11px] font-mono uppercase tracking-[0.16em] text-slateAccent inline-flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5" />
              <span>CARPET ESTIMATOR</span>
            </span>
            <InlineEditable
              textKey="services.carpetHeading"
              as="h2"
              className="font-display text-2xl sm:text-3xl font-semibold text-charcoal pt-1"
            />
          </div>
          <div className="text-right">
            <p className="text-xs text-mist">
              {lang === 'zh-CN' ? '估算心理预算' : 'Estimated Budget'}
            </p>
            <p
              data-testid="carpet-total-rm"
              className="tabular-num font-mono text-2xl sm:text-3xl font-semibold text-charcoal"
            >
              {formatRm(carpetResult.totalRm)}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <InlineEditable
            textKey="services.carpetFloorQuestion"
            as="p"
            className="text-sm font-medium text-charcoal"
          />
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              data-testid="carpet-floor-yes"
              onClick={() => setIsVenueCarpetFloor(true)}
              className={`min-h-[44px] px-5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                isVenueCarpetFloor
                  ? 'bg-slateAccent text-ceramic shadow-sm'
                  : 'bg-ceramic/80 text-charcoal border border-white hover:bg-ceramic'
              }`}
            >
              {lang === 'zh-CN' ? '是 · 场地原本是地毯地面' : 'Yes · Carpeted Venue Floor'}
            </button>
            <button
              type="button"
              data-testid="carpet-floor-no"
              onClick={() => setIsVenueCarpetFloor(false)}
              className={`min-h-[44px] px-5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                !isVenueCarpetFloor
                  ? 'bg-slateAccent text-ceramic shadow-sm'
                  : 'bg-ceramic/80 text-charcoal border border-white hover:bg-ceramic'
              }`}
            >
              {lang === 'zh-CN' ? '否 · 硬地面 / 大理石 / 地砖' : 'No · Hard / Marble / Tile Floor'}
            </button>
          </div>
        </div>

        {carpetResult.lockedToWood && (
          <div
            data-testid="carpet-lock-notice"
            className="rounded-glass-sm bg-glacial/85 border border-white p-4 flex items-start gap-3"
          >
            <Lock className="w-4 h-4 text-slateAccent shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm text-charcoal leading-relaxed">
              <InlineEditable textKey="services.carpetYesLockReason" as="p" multiline />
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          <p className="text-sm font-medium text-charcoal">
            {lang === 'zh-CN' ? '地毯结构规格' : 'Carpet Base Specification'}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              data-testid="carpet-base-nowood"
              disabled={carpetResult.lockedToWood}
              onClick={() => setWithWoodSelected(false)}
              className={`min-h-[44px] px-5 rounded-full text-xs sm:text-sm font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                !carpetResult.effectiveWithWood
                  ? 'bg-slateAccent text-ceramic shadow-sm'
                  : 'bg-ceramic/80 text-charcoal border border-white hover:bg-ceramic'
              }`}
            >
              {lang === 'zh-CN'
                ? `无木底 (${config.carpetConfig.noWoodWidthFt}ft 宽 · RM ${config.carpetConfig.noWoodPerSqft.toFixed(2)}/sqft)`
                : `No Wood Base (${config.carpetConfig.noWoodWidthFt}ft · RM ${config.carpetConfig.noWoodPerSqft.toFixed(2)}/sqft)`}
            </button>
            <button
              type="button"
              data-testid="carpet-base-withwood"
              onClick={() => setWithWoodSelected(true)}
              className={`min-h-[44px] px-5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                carpetResult.effectiveWithWood
                  ? 'bg-slateAccent text-ceramic shadow-sm'
                  : 'bg-ceramic/80 text-charcoal border border-white hover:bg-ceramic'
              }`}
            >
              {lang === 'zh-CN'
                ? `有木底 (${config.carpetConfig.withWoodWidthFt}ft 宽 · RM ${config.carpetConfig.withWoodPerSqft.toFixed(2)}/sqft)`
                : `With Solid Wood Base (${config.carpetConfig.withWoodWidthFt}ft · RM ${config.carpetConfig.withWoodPerSqft.toFixed(2)}/sqft)`}
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-medium text-charcoal">
            {lang === 'zh-CN' ? '走道长度 (ft)' : 'Aisle Length (ft)'}
          </p>
          <div className="flex flex-wrap gap-2">
            {config.carpetConfig.lengths.map((len) => {
              const active = len === carpetResult.lengthFt;
              return (
                <button
                  key={len}
                  type="button"
                  data-testid={`carpet-len-${len}`}
                  onClick={() => setSelectedLength(len)}
                  className={`min-h-[44px] px-5 rounded-full tabular-num text-xs sm:text-sm font-medium transition-colors ${
                    active
                      ? 'bg-slateAccent text-ceramic shadow-sm'
                      : 'bg-ceramic/80 text-charcoal border border-white hover:bg-ceramic'
                  }`}
                >
                  {len} ft
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-mist/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-mist">
              {lang === 'zh-CN' ? '预算计算公式' : 'Calculation Formula'}
            </p>
            <p
              data-testid="carpet-formula-text"
              className="tabular-num font-mono text-xs sm:text-sm text-charcoal"
            >
              {carpetResult.lengthFt}ft × {carpetResult.widthFt}ft = {carpetResult.areaSqft} sqft × RM{' '}
              {carpetResult.ratePerSqft.toFixed(2)}/sqft = {formatRm(carpetResult.totalRm)}
            </p>
          </div>

          <button
            type="button"
            data-testid="carpet-add-inquiry"
            onClick={handleAddCarpetToInquiry}
            className="btn-slate min-h-[46px] px-6 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 shrink-0"
          >
            {carpetAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>
              {carpetAdded
                ? lang === 'zh-CN'
                  ? '已加入地毯预算'
                  : 'Carpet Quote Added'
                : lang === 'zh-CN'
                  ? '将地毯预算加入询价清单'
                  : 'Add Carpet Quote to Inquiry'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
