import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import { useResolvedMedia } from '../../hooks/useResolvedMedia';
import { parseNumericRm, prepareAndStoreUpload } from '../../utils/mediaUpload';
import { InlineValue } from '../admin/InlineValue';
import type { AddonItem, MediaRef } from '../../types/atelier';

function CardPhoto({
  imageRef,
  alt,
}: {
  imageRef: MediaRef;
  alt: string;
}) {
  const url = useResolvedMedia(imageRef);
  if (!url) return <div className="w-full h-full bg-glacial/70" />;
  return <img src={url} alt={alt} className="w-full h-full object-cover" />;
}

function AddonCard({
  addon,
  lang,
  isAdmin,
  isAdded,
  onAdd,
  onUpdate,
  onDelete,
  onUploadPhotos,
  onRemovePhoto,
}: {
  addon: AddonItem;
  lang: 'zh-CN' | 'en';
  isAdmin: boolean;
  isAdded: boolean;
  onAdd: () => void;
  onUpdate: (updater: (item: AddonItem) => AddonItem) => Promise<void>;
  onDelete: () => Promise<void>;
  onUploadPhotos: (files: File[]) => Promise<void>;
  onRemovePhoto: (index: number) => Promise<void>;
}) {
  const images = addon.images ?? [];
  const [imgIdx, setImgIdx] = useState(0);
  const safeIdx = images.length > 0 ? imgIdx % images.length : 0;

  return (
    <article
      data-testid={`addon-card-${addon.id}`}
      className="glass-pearl overflow-hidden flex flex-col justify-between"
    >
      {/* Optional Photo Strip */}
      {images.length > 0 && (
        <div className="relative aspect-[16/9] w-full bg-glacial/60 overflow-hidden">
          <CardPhoto imageRef={images[safeIdx]} alt={addon.name[lang]} />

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
                {safeIdx + 1}/{images.length}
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
              data-testid={`addon-delete-photo-${addon.id}`}
              onClick={() => {
                void onRemovePhoto(safeIdx);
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

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <span className="glass-pill px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-mist">
              <InlineValue
                as="span"
                value={addon.categoryLabel[lang]}
                label={lang === 'zh-CN' ? '修改项目分类标签' : 'Edit Category Label'}
                onSave={(next) =>
                  onUpdate((item) => ({
                    ...item,
                    categoryLabel: { ...item.categoryLabel, [lang]: next.trim() || item.categoryLabel[lang] },
                  }))
                }
              />
            </span>

            <InlineValue
              as="span"
              testId={`addon-price-${addon.id}`}
              value={addon.priceLabel[lang]}
              label={lang === 'zh-CN' ? '修改报价显示 (如 RM 1,800 或 需询价)' : 'Edit Price Display'}
              onSave={(next) => {
                const cleaned = next.trim() || addon.priceLabel[lang];
                const parsedRm = parseNumericRm(cleaned);
                return onUpdate((item) => ({
                  ...item,
                  priceLabel: { ...item.priceLabel, [lang]: cleaned },
                  priceRm: parsedRm,
                  unitType: parsedRm === null ? 'inquiry' : item.unitType === 'per_sqft' ? 'per_sqft' : 'fixed',
                }));
              }}
              className="tabular-num font-mono text-sm sm:text-base font-semibold text-charcoal"
            />
          </div>

          <InlineValue
            as="h3"
            testId={`addon-name-${addon.id}`}
            value={addon.name[lang]}
            label={lang === 'zh-CN' ? '修改附加项目名称' : 'Edit Add-on Title'}
            onSave={(next) =>
              onUpdate((item) => ({
                ...item,
                name: { ...item.name, [lang]: next.trim() || item.name[lang] },
              }))
            }
            className="font-display text-base sm:text-lg font-semibold text-charcoal"
          />

          <InlineValue
            as="p"
            multiline
            testId={`addon-note-${addon.id}`}
            value={addon.note[lang]}
            label={lang === 'zh-CN' ? '修改说明与规格备注' : 'Edit Add-on Note'}
            onSave={(next) =>
              onUpdate((item) => ({
                ...item,
                note: { ...item.note, [lang]: next },
              }))
            }
            className="text-xs sm:text-sm text-graphite leading-relaxed"
          />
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
                  data-testid={`addon-upload-photo-${addon.id}`}
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length > 0) {
                      void onUploadPhotos(files);
                    }
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                data-testid={`addon-delete-${addon.id}`}
                onClick={() => void onDelete()}
                className="min-h-[36px] px-3 rounded-full bg-glacial/80 hover:bg-glacial text-[11px] font-medium text-charcoal inline-flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>{lang === 'zh-CN' ? '删除项目' : 'Delete'}</span>
              </button>
            </div>
          )}

          <button
            type="button"
            data-testid={`addon-add-${addon.id}`}
            onClick={onAdd}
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
        </div>
      </div>
    </article>
  );
}

export function AddonsCatalog() {
  const { config, lang, isAdmin, saveConfig, putMediaBlob, addToInquiry, logVisitorAction } =
    useAtelier();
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

  const handleAddToCart = (addon: AddonItem) => {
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

  const handleCreateAddon = async () => {
    const activeCatObj = categories.find((c) => c.key === selectedCat);
    const newAddon: AddonItem = {
      id: `addon-${Date.now()}`,
      category: activeCatObj ? activeCatObj.key : 'custom_addon',
      categoryLabel: activeCatObj
        ? { 'zh-CN': activeCatObj.label, en: activeCatObj.label }
        : { 'zh-CN': 'CUSTOM 新增项目', en: 'CUSTOM ADD-ON' },
      name: { 'zh-CN': '全新附加布置项目', en: 'New Custom Add-on Item' },
      note: { 'zh-CN': '点击此处修改尺寸、材质或服务说明', en: 'Click to edit dimensions or specifications' },
      priceLabel: { 'zh-CN': 'RM 800', en: 'RM 800' },
      priceRm: 800,
      unitType: 'fixed',
      images: [],
    };
    await saveConfig((prev) => ({
      ...prev,
      addons: [newAddon, ...prev.addons],
    }));
  };

  const updateAddon = (id: string, updater: (item: AddonItem) => AddonItem) =>
    saveConfig((prev) => ({
      ...prev,
      addons: prev.addons.map((item) => (item.id === id ? updater(item) : item)),
    }));

  const deleteAddon = (id: string) =>
    saveConfig((prev) => ({
      ...prev,
      addons: prev.addons.filter((item) => item.id !== id),
    }));

  const uploadAddonPhotos = async (id: string, files: File[]) => {
    const newRefs: MediaRef[] = [];
    for (const file of files) {
      newRefs.push(await prepareAndStoreUpload(file, putMediaBlob));
    }
    await updateAddon(id, (item) => ({
      ...item,
      images: [...(item.images ?? []), ...newRefs],
    }));
  };

  const removeAddonPhoto = (id: string, index: number) =>
    updateAddon(id, (item) => ({
      ...item,
      images: (item.images ?? []).filter((_, idx) => idx !== index),
    }));

  return (
    <div className="space-y-6" data-testid="addons-catalog-panel">
      {/* Category Filter Pills + Admin Add */}
      <div className="glass-pearl p-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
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
            {lang === 'zh-CN'
              ? `全部附加项目 (${config.addons.length})`
              : `All Add-ons (${config.addons.length})`}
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

        {isAdmin && (
          <button
            type="button"
            data-testid="admin-add-addon-btn"
            onClick={() => void handleCreateAddon()}
            className="btn-slate min-h-[38px] px-4 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'zh-CN' ? '新增附加项目' : 'New Add-on'}</span>
          </button>
        )}
      </div>

      {/* Add-on Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleAddons.map((addon) => (
          <AddonCard
            key={addon.id}
            addon={addon}
            lang={lang}
            isAdmin={isAdmin}
            isAdded={addedId === addon.id}
            onAdd={() => handleAddToCart(addon)}
            onUpdate={(updater) => updateAddon(addon.id, updater)}
            onDelete={() => deleteAddon(addon.id)}
            onUploadPhotos={(files) => uploadAddonPhotos(addon.id, files)}
            onRemovePhoto={(idx) => removeAddonPhoto(addon.id, idx)}
          />
        ))}
      </div>
    </div>
  );
}
