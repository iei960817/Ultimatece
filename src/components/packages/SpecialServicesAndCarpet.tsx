import { useEffect, useMemo, useState } from 'react';
import { Camera, Check, Lock, Plus, Ruler, Sparkles } from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import { calculateCarpetQuote } from '../../utils/carpetCalculator';
import { formatRm } from '../../utils/whatsapp';
import { InlineEditable } from '../admin/InlineEditable';
import type { SpecialServiceItem } from '../../types/atelier';

function ServiceCard({
  service,
  lang,
  onAdd,
}: {
  service: SpecialServiceItem;
  lang: 'zh-CN' | 'en';
  onAdd: (service: SpecialServiceItem, tierIndex: number) => void;
}) {
  const [tierIdx, setTierIdx] = useState(0);
  const [added, setAdded] = useState(false);
  const activeTier = service.tiers[tierIdx] ?? service.tiers[0];

  if (!activeTier) return null;

  return (
    <article
      data-testid={`service-card-${service.id}`}
      className="glass-pearl p-5 sm:p-6 flex flex-col justify-between gap-5"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="glass-pill px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slateAccent inline-flex items-center gap-1.5">
              {service.group === 'instant_print' ? (
                <Camera className="w-3 h-3" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>
                {service.group === 'instant_print'
                  ? 'INSTANT PRINT'
                  : 'CEREMONY FX'}
              </span>
            </span>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-charcoal pt-1">
              {service.name[lang]}
            </h3>
          </div>
          <span className="tabular-num font-mono text-lg font-semibold text-charcoal shrink-0">
            {formatRm(activeTier.priceRm)}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-graphite leading-relaxed">
          {service.summary[lang]}
        </p>

        {/* Tier Selector Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {service.tiers.map((tier, idx) => {
            const active = idx === tierIdx;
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
        </div>

        {activeTier.note && (
          <p className="text-[11px] text-mist">{activeTier.note[lang]}</p>
        )}
      </div>

      <button
        type="button"
        data-testid={`service-add-${service.id}`}
        onClick={() => {
          onAdd(service, tierIdx);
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
    </article>
  );
}

export function SpecialServicesAndCarpet() {
  const { config, lang, addToInquiry, logVisitorAction } = useAtelier();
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
        <InlineEditable
          textKey="services.fxHeading"
          as="h2"
          className="font-display text-2xl font-semibold text-charcoal"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fxServices.map((svc) => (
            <ServiceCard key={svc.id} service={svc} lang={lang} onAdd={handleAddService} />
          ))}
        </div>
      </div>

      {/* 2. Instant Print */}
      <div className="space-y-4">
        <InlineEditable
          textKey="services.ipHeading"
          as="h2"
          className="font-display text-2xl font-semibold text-charcoal"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {printServices.map((svc) => (
            <ServiceCard key={svc.id} service={svc} lang={lang} onAdd={handleAddService} />
          ))}
        </div>
      </div>

      {/* 3. Smart Carpet Budget Calculator */}
      <div
        data-testid="carpet-calculator"
        className="glass-pearl-lg p-6 sm:p-8 space-y-6"
      >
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

        {/* Step 1: Venue Floor Question */}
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

        {/* Lock Reason Notice when carpeted venue floor is Yes */}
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

        {/* Step 2: Base Structure Selection */}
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

        {/* Step 3: Length Pills */}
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

        {/* Formula Summary & CTA */}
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
