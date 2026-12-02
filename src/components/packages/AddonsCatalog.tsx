import { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';

export function AddonsCatalog() {
  const { config, lang, addToInquiry, logVisitorAction } = useAtelier();
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [addedId, setAddedId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of config.addons) {
      if (!map.has(item.category)) {
        map.set(item.category, item.categoryLabel[lang]);
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [config.addons, lang]);

  const visibleAddons = useMemo(() => {
    if (selectedCat === 'ALL') return config.addons;
    return config.addons.filter((item) => item.category === selectedCat);
  }, [config.addons, selectedCat]);

  const handleAdd = (addon: (typeof config.addons)[number]) => {
    addToInquiry({
      id: addon.id,
      type: 'addon',
      title: addon.name[lang],
      detail: addon.note[lang],
      priceText: addon.priceLabel[lang],
      numericRm: addon.priceRm ?? undefined,
    });
    void logVisitorAction('add_addon', `${addon.name[lang]} (${addon.priceLabel[lang]})`);
    setAddedId(addon.id);
    window.setTimeout(() => {
      setAddedId((prev) => (prev === addon.id ? null : prev));
    }, 1500);
  };

  return (
    <div className="space-y-6" data-testid="addons-catalog-panel">
      {/* Category Filter Pills */}
      <div className="glass-pearl p-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="addon-cat-ALL"
          onClick={() => setSelectedCat('ALL')}
          className={`min-h-[38px] px-4 rounded-full text-xs font-medium transition-colors ${
            selectedCat === 'ALL'
              ? 'bg-slateAccent text-ceramic'
              : 'bg-ceramic/75 text-graphite hover:text-charcoal'
          }`}
        >
          {lang === 'zh-CN' ? `全部附加项目 (${config.addons.length})` : `All Add-ons (${config.addons.length})`}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.key}
            type="button"
            data-testid={`addon-cat-${cat.key}`}
            onClick={() => setSelectedCat(cat.key)}
            className={`min-h-[38px] px-4 rounded-full text-xs font-medium transition-colors ${
              selectedCat === cat.key
                ? 'bg-slateAccent text-ceramic'
                : 'bg-ceramic/75 text-graphite hover:text-charcoal'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Add-on Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleAddons.map((addon) => {
          const isAdded = addedId === addon.id;
          return (
            <article
              key={addon.id}
              data-testid={`addon-card-${addon.id}`}
              className="glass-pearl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span className="glass-pill px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-mist">
                    {addon.categoryLabel[lang]}
                  </span>
                  <span className="tabular-num font-mono text-sm sm:text-base font-semibold text-charcoal">
                    {addon.priceLabel[lang]}
                  </span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-semibold text-charcoal">
                  {addon.name[lang]}
                </h3>
                <p className="text-xs sm:text-sm text-graphite leading-relaxed">
                  {addon.note[lang]}
                </p>
              </div>

              <button
                type="button"
                data-testid={`addon-add-${addon.id}`}
                onClick={() => handleAdd(addon)}
                className={`min-h-[44px] w-full px-4 text-xs font-medium inline-flex items-center justify-center gap-1.5 ${
                  isAdded ? 'btn-slate' : 'btn-glass'
                }`}
              >
                {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>
                  {isAdded
                    ? lang === 'zh-CN'
                      ? '已加入询价清单'
                      : 'Added to Inquiry'
                    : lang === 'zh-CN'
                      ? '加入询价清单'
                      : 'Add to Inquiry'}
                </span>
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
