import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Database,
  Download,
  FolderKanban,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Settings,
  Sliders,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import { useResolvedMedia } from '../../hooks/useResolvedMedia';
import { pairCompareFiles, parsePortfolioFilename } from '../../utils/filenameParser';
import { convertImageToWebp } from '../../utils/webpConverter';
import type {
  AreaCategory,
  ComparePair,
  MediaRef,
  PackageItemKey,
  PortfolioWork,
  SiteConfig,
} from '../../types/atelier';

type AdminTab =
  | 'portfolio'
  | 'compare'
  | 'sharedItems'
  | 'pricing'
  | 'settings'
  | 'visitors'
  | 'backup';

const AREA_OPTIONS: AreaCategory[] = [
  '背景',
  '照片墙',
  '迎宾区',
  '互动区',
  '长桌',
  '走道',
  '舞台',
];

const PACKAGE_ITEM_KEYS: PackageItemKey[] = [
  'backdrop',
  'memoryLane',
  'walkway',
  'roundStage',
  'reception',
];

interface StagedPortfolioFile {
  tempId: string;
  file: File;
  previewUrl: string;
  category: AreaCategory;
  colorsText: string;
  widthFt: string;
  heightFt: string;
  venue: string;
  specialTagsText: string;
  titleZh: string;
  titleEn: string;
}

interface StagedComparePair {
  pairKey: string;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  conceptFile: File;
  actualFile: File;
}

async function prepareUploadBlob(file: File): Promise<{ blob: Blob; mime: string; width?: number; height?: number }> {
  try {
    const res = await convertImageToWebp(file);
    return { blob: res.blob, mime: res.mime, width: res.width, height: res.height };
  } catch {
    return { blob: file, mime: file.type || 'image/jpeg' };
  }
}

function SmallMediaThumb({ imageRef, alt }: { imageRef: MediaRef; alt: string }) {
  const url = useResolvedMedia(imageRef);
  return (
    <div className="w-14 h-12 rounded-xl overflow-hidden bg-glacial shrink-0">
      {url ? <img src={url} alt={alt} className="w-full h-full object-cover" /> : null}
    </div>
  );
}

export interface AdminStudioDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminStudioDrawer({ isOpen, onClose }: AdminStudioDrawerProps) {
  const {
    config,
    lang,
    saveConfig,
    portfolioWorks,
    upsertPortfolioWorks,
    deletePortfolioWork,
    comparePairs,
    upsertComparePairs,
    deleteComparePair,
    putMediaBlob,
    visitorLogs,
    exportBackupJson,
    importBackupJson,
    resetAllToDefaults,
  } = useAtelier();

  const [activeTab, setActiveTab] = useState<AdminTab>('portfolio');
  const [statusNotice, setStatusNotice] = useState<string>('');

  // Tab 1: Portfolio staging & search
  const [stagedWorks, setStagedWorks] = useState<StagedPortfolioFile[]>([]);
  const [workSearch, setWorkSearch] = useState('');
  const [savingBatch, setSavingBatch] = useState(false);

  // Tab 2: Compare staging
  const [stagedPairs, setStagedPairs] = useState<StagedComparePair[]>([]);
  const [unpairedNames, setUnpairedNames] = useState<string[]>([]);
  const [savingPairs, setSavingPairs] = useState(false);

  // Tab 3: Shared Package Item Library
  const [activeSharedKey, setActiveSharedKey] = useState<PackageItemKey>('backdrop');

  // Tab 4: Carpet config local draft
  const [carpetLengthsCsv, setCarpetLengthsCsv] = useState(
    config.carpetConfig.lengths.join(', ')
  );
  const [noWoodWidth, setNoWoodWidth] = useState(String(config.carpetConfig.noWoodWidthFt));
  const [noWoodRate, setNoWoodRate] = useState(String(config.carpetConfig.noWoodPerSqft));
  const [withWoodWidth, setWithWoodWidth] = useState(String(config.carpetConfig.withWoodWidthFt));
  const [withWoodRate, setWithWoodRate] = useState(String(config.carpetConfig.withWoodPerSqft));

  useEffect(() => {
    setCarpetLengthsCsv(config.carpetConfig.lengths.join(', '));
    setNoWoodWidth(String(config.carpetConfig.noWoodWidthFt));
    setNoWoodRate(String(config.carpetConfig.noWoodPerSqft));
    setWithWoodWidth(String(config.carpetConfig.withWoodWidthFt));
    setWithWoodRate(String(config.carpetConfig.withWoodPerSqft));
  }, [config.carpetConfig]);

  // Tab 7: Backup confirm
  const [confirmReset, setConfirmReset] = useState(false);

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? '' : prev));
    }, 2600);
  };

  const filteredExistingWorks = useMemo(() => {
    const q = workSearch.trim().toLowerCase();
    if (!q) return portfolioWorks;
    return portfolioWorks.filter((w) =>
      [w.title['zh-CN'], w.title.en, w.venue, w.category, ...w.colors, ...w.specialTags]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [portfolioWorks, workSearch]);

  if (!isOpen) {
    return null;
  }

  // Handlers for Tab 1: Portfolio Batch Upload
  const handlePortfolioFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    const nextStaged: StagedPortfolioFile[] = files.map((file, idx) => {
      const parsed = parsePortfolioFilename(file.name);
      const previewUrl =
        typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
          ? URL.createObjectURL(file)
          : '';
      return {
        tempId: `stage-${Date.now()}-${idx}`,
        file,
        previewUrl,
        category: parsed.category,
        colorsText: parsed.colors.join(', '),
        widthFt: parsed.widthFt !== null ? String(parsed.widthFt) : '',
        heightFt: parsed.heightFt !== null ? String(parsed.heightFt) : '',
        venue: parsed.venue,
        specialTagsText: parsed.specialTags.join(', '),
        titleZh: parsed.title['zh-CN'],
        titleEn: parsed.title.en,
      };
    });

    setStagedWorks((prev) => [...prev, ...nextStaged]);
    event.target.value = '';
  };

  const handleSaveStagedWorks = async () => {
    if (stagedWorks.length === 0) return;
    setSavingBatch(true);
    try {
      const created: PortfolioWork[] = [];
      for (const item of stagedWorks) {
        const prepared = await prepareUploadBlob(item.file);
        const mediaRef = await putMediaBlob(prepared.blob, {
          mime: prepared.mime,
          width: prepared.width,
          height: prepared.height,
          bytes: prepared.blob.size,
          originalName: item.file.name,
        });

        const colors = item.colorsText
          .split(/[,，/]/)
          .map((s) => s.trim())
          .filter(Boolean);
        const specialTags = item.specialTagsText
          .split(/[,，/]/)
          .map((s) => s.trim())
          .filter(Boolean);
        const wNum = Number(item.widthFt);
        const hNum = Number(item.heightFt);

        created.push({
          id: `work-upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: {
            'zh-CN': item.titleZh.trim() || item.file.name,
            en: item.titleEn.trim() || item.file.name,
          },
          originalFilename: item.file.name,
          category: item.category,
          colors,
          widthFt: item.widthFt.trim() && Number.isFinite(wNum) ? wNum : null,
          heightFt: item.heightFt.trim() && Number.isFinite(hNum) ? hNum : null,
          venue: item.venue.trim(),
          specialTags,
          imageRef: mediaRef,
          createdAt: new Date().toISOString(),
          isPreset: false,
        });

        if (item.previewUrl && typeof URL.revokeObjectURL === 'function') {
          URL.revokeObjectURL(item.previewUrl);
        }
      }

      await upsertPortfolioWorks(created);
      setStagedWorks([]);
      flashNotice(
        lang === 'zh-CN'
          ? `已压缩并入库 ${created.length} 张作品`
          : `Saved ${created.length} compressed portfolio item(s)`
      );
    } finally {
      setSavingBatch(false);
    }
  };

  // Handlers for Tab 2: 3D Compare Batch Upload
  const handleCompareFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    const fileMap = new Map<string, File>();
    files.forEach((f) => fileMap.set(f.name, f));

    const { pairs, unpaired } = pairCompareFiles(files.map((f) => f.name));
    const nextPairs: StagedComparePair[] = [];
    for (const p of pairs) {
      const cFile = p.conceptFile ? fileMap.get(p.conceptFile) : undefined;
      const aFile = p.actualFile ? fileMap.get(p.actualFile) : undefined;
      if (cFile && aFile) {
        nextPairs.push({
          pairKey: p.pairKey,
          titleZh: p.title['zh-CN'],
          titleEn: p.title.en,
          subtitleZh: p.subtitle['zh-CN'],
          subtitleEn: p.subtitle.en,
          conceptFile: cFile,
          actualFile: aFile,
        });
      }
    }

    setStagedPairs((prev) => [...prev, ...nextPairs]);
    setUnpairedNames(unpaired.map((u) => u.originalFilename));
    event.target.value = '';
  };

  const handleSaveStagedPairs = async () => {
    if (stagedPairs.length === 0) return;
    setSavingPairs(true);
    try {
      const created: ComparePair[] = [];
      for (const pair of stagedPairs) {
        const cPrep = await prepareUploadBlob(pair.conceptFile);
        const aPrep = await prepareUploadBlob(pair.actualFile);
        const conceptRef = await putMediaBlob(cPrep.blob, {
          mime: cPrep.mime,
          width: cPrep.width,
          height: cPrep.height,
          bytes: cPrep.blob.size,
          originalName: pair.conceptFile.name,
        });
        const actualRef = await putMediaBlob(aPrep.blob, {
          mime: aPrep.mime,
          width: aPrep.width,
          height: aPrep.height,
          bytes: aPrep.blob.size,
          originalName: pair.actualFile.name,
        });

        created.push({
          id: `compare-upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: { 'zh-CN': pair.titleZh, en: pair.titleEn },
          subtitle: { 'zh-CN': pair.subtitleZh, en: pair.subtitleEn },
          conceptRef,
          actualRef,
          createdAt: new Date().toISOString(),
          isPreset: false,
        });
      }
      await upsertComparePairs(created);
      setStagedPairs([]);
      setUnpairedNames([]);
      flashNotice(
        lang === 'zh-CN'
          ? `已入库 ${created.length} 组 3D 对比图`
          : `Saved ${created.length} 3D comparison pair(s)`
      );
    } finally {
      setSavingPairs(false);
    }
  };

  // Handlers for Tab 3: Shared Package Items
  const activeSharedItem = config.sharedPackageItems[activeSharedKey];
  const updateSharedItemField = async (
    patch: Partial<SiteConfig['sharedPackageItems'][PackageItemKey]>
  ) => {
    await saveConfig((prev) => ({
      ...prev,
      sharedPackageItems: {
        ...prev.sharedPackageItems,
        [activeSharedKey]: {
          ...prev.sharedPackageItems[activeSharedKey],
          ...patch,
        },
      },
    }));
  };

  const handleSharedItemPhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    const refs: MediaRef[] = [];
    for (const file of files) {
      const prep = await prepareUploadBlob(file);
      const ref = await putMediaBlob(prep.blob, {
        mime: prep.mime,
        width: prep.width,
        height: prep.height,
        bytes: prep.blob.size,
        originalName: file.name,
      });
      refs.push(ref);
    }
    await updateSharedItemField({
      images: [...activeSharedItem.images, ...refs],
    });
    event.target.value = '';
    flashNotice(lang === 'zh-CN' ? '素材库照片已更新' : 'Shared item photo added');
  };

  // Handlers for Tab 4: Carpet Config Save
  const handleSaveCarpetConfig = async () => {
    const parsedLengths = carpetLengthsCsv
      .split(/[,，\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    const lengths = parsedLengths.length > 0 ? parsedLengths : config.carpetConfig.lengths;

    await saveConfig((prev) => ({
      ...prev,
      carpetConfig: {
        lengths,
        noWoodWidthFt: Number(noWoodWidth) || prev.carpetConfig.noWoodWidthFt,
        noWoodPerSqft: Number(noWoodRate) || prev.carpetConfig.noWoodPerSqft,
        withWoodWidthFt: Number(withWoodWidth) || prev.carpetConfig.withWoodWidthFt,
        withWoodPerSqft: Number(withWoodRate) || prev.carpetConfig.withWoodPerSqft,
      },
    }));
    flashNotice(lang === 'zh-CN' ? '地毯计算器参数已保存' : 'Carpet calculator config saved');
  };

  // Handlers for Tab 6: Export Visitor CSV
  const handleExportVisitorsCsv = () => {
    const header = ['ID', 'Name', 'Email', 'Source', 'InAppBrowser', 'Action', 'Quote', 'SyncedToSheets', 'Timestamp'];
    const rows = visitorLogs.map((v) =>
      [v.id, v.name, v.email, v.source, v.inAppBrowser ?? '', v.action, v.quote, String(v.syncedToSheets), v.timestamp]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ultimate-visitors-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Handlers for Tab 7: Backup
  const handleExportBackup = async () => {
    const json = await exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ultimate-atelier-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashNotice(lang === 'zh-CN' ? '整站 JSON 备份已导出' : 'JSON backup exported');
  };

  const handleImportBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importBackupJson(text);
    event.target.value = '';
    flashNotice(lang === 'zh-CN' ? '备份已还原生效' : 'Backup restored successfully');
  };

  const tabs: Array<{ id: AdminTab; zh: string; en: string; icon: React.ReactNode }> = [
    { id: 'portfolio', zh: '作品图库', en: 'Portfolio', icon: <FolderKanban className="w-3.5 h-3.5" /> },
    { id: 'compare', zh: '3D 对比', en: '3D Pairs', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'sharedItems', zh: '共享素材库', en: 'Shared Items', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'pricing', zh: '配套与地毯', en: 'Pricing & Carpet', icon: <Database className="w-3.5 h-3.5" /> },
    { id: 'settings', zh: '门禁与顾问', en: 'Gate & Advisors', icon: <Settings className="w-3.5 h-3.5" /> },
    { id: 'visitors', zh: '访客看板', en: 'Visitors', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'backup', zh: '备份还原', en: 'Backup', icon: <Lock className="w-3.5 h-3.5" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-charcoal/25 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'zh-CN' ? '工作室管理抽屉' : 'Studio Management Drawer'}
      data-testid="admin-studio-drawer"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-3xl h-full bg-ceramic/94 backdrop-blur-2xl border-l border-white shadow-pearl-lg flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="p-5 sm:p-6 border-b border-mist/20 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-mist">
              ATELIER STUDIO MANAGER
            </p>
            <h2 className="font-display text-xl font-semibold text-charcoal">
              {lang === 'zh-CN' ? '后台内容、图库与访客管理' : 'Studio Content, Media & Visitor Manager'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {statusNotice && (
              <span
                data-testid="admin-status-notice"
                className="glass-pill px-3.5 py-1.5 text-xs font-medium text-charcoal inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5 text-slateAccent" />
                <span>{statusNotice}</span>
              </span>
            )}
            <button
              type="button"
              data-testid="admin-drawer-close"
              onClick={onClose}
              aria-label={lang === 'zh-CN' ? '关闭管理抽屉' : 'Close drawer'}
              className="min-h-[44px] min-w-[44px] rounded-full btn-glass inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 sm:px-6 py-3 border-b border-mist/15 flex flex-wrap gap-1.5 bg-alabaster/60">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`admin-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-slateAccent text-ceramic'
                    : 'bg-ceramic/80 text-graphite hover:text-charcoal'
                }`}
              >
                {tab.icon}
                <span>{lang === 'zh-CN' ? tab.zh : tab.en}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* 1. PORTFOLIO TAB */}
          {activeTab === 'portfolio' && (
            <div className="space-y-6">
              <div className="glass-pearl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-charcoal">
                      {lang === 'zh-CN'
                        ? '批量拖拽上传 + 文件名自动打标'
                        : 'Batch Upload + Filename Auto-Tagging'}
                    </h3>
                    <p className="text-xs text-graphite mt-0.5">
                      {lang === 'zh-CN'
                        ? '支持中英混写命名（例如：白色_20x10ft_Sutera Pekin_拱门.jpg），自动转 WebP 压缩存入本地数据库。'
                        : 'Supports mixed CN/EN filenames (e.g., white_20x10ft_Sutera_arch.jpg) with auto WebP compression.'}
                    </p>
                  </div>
                  <label className="btn-slate min-h-[42px] px-4 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{lang === 'zh-CN' ? '选择多张作品图' : 'Select Photos'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      data-testid="portfolio-batch-input"
                      onChange={handlePortfolioFilesSelected}
                      className="sr-only"
                    />
                  </label>
                </div>

                {stagedWorks.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-mist/20">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-charcoal">
                        {lang === 'zh-CN'
                          ? `待校对队列 (${stagedWorks.length})`
                          : `Staging Queue (${stagedWorks.length})`}
                      </p>
                      <button
                        type="button"
                        data-testid="portfolio-batch-save"
                        disabled={savingBatch}
                        onClick={handleSaveStagedWorks}
                        className="btn-slate min-h-[38px] px-4 text-xs font-medium disabled:opacity-60"
                      >
                        {savingBatch
                          ? lang === 'zh-CN'
                            ? '压缩保存中...'
                            : 'Saving...'
                          : lang === 'zh-CN'
                            ? '确认批量入库'
                            : 'Save Batch'}
                      </button>
                    </div>

                    <div className="space-y-3">
                      {stagedWorks.map((item, idx) => (
                        <div
                          key={item.tempId}
                          className="rounded-glass-sm bg-ceramic/85 border border-white p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono text-mist truncate">
                              {item.file.name}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setStagedWorks((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="text-xs text-graphite hover:text-charcoal"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                            <select
                              value={item.category}
                              onChange={(e) => {
                                const nextCat = e.target.value as AreaCategory;
                                setStagedWorks((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, category: nextCat } : row
                                  )
                                );
                              }}
                              className="min-h-[36px] rounded-xl border border-mist/30 bg-white px-2.5"
                            >
                              {AREA_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>

                            <input
                              type="text"
                              value={item.colorsText}
                              placeholder="色系 (白色, 青色)"
                              onChange={(e) =>
                                setStagedWorks((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, colorsText: e.target.value } : row
                                  )
                                )
                              }
                              className="min-h-[36px] rounded-xl border border-mist/30 bg-white px-2.5"
                            />

                            <input
                              type="text"
                              value={item.venue}
                              placeholder="酒楼 / 场地"
                              onChange={(e) =>
                                setStagedWorks((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, venue: e.target.value } : row
                                  )
                                )
                              }
                              className="min-h-[36px] rounded-xl border border-mist/30 bg-white px-2.5"
                            />

                            <input
                              type="number"
                              value={item.widthFt}
                              placeholder="宽 ft"
                              onChange={(e) =>
                                setStagedWorks((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, widthFt: e.target.value } : row
                                  )
                                )
                              }
                              className="min-h-[36px] rounded-xl border border-mist/30 bg-white px-2.5"
                            />

                            <input
                              type="number"
                              value={item.heightFt}
                              placeholder="高 ft"
                              onChange={(e) =>
                                setStagedWorks((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, heightFt: e.target.value } : row
                                  )
                                )
                              }
                              className="min-h-[36px] rounded-xl border border-mist/30 bg-white px-2.5"
                            />

                            <input
                              type="text"
                              value={item.specialTagsText}
                              placeholder="特别标记 (如 拱门)"
                              onChange={(e) =>
                                setStagedWorks((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, specialTagsText: e.target.value } : row
                                  )
                                )
                              }
                              className="min-h-[36px] rounded-xl border border-mist/30 bg-white px-2.5"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Existing Portfolio List */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-charcoal">
                    {lang === 'zh-CN'
                      ? `已入库作品 (${portfolioWorks.length})`
                      : `Published Works (${portfolioWorks.length})`}
                  </h3>
                  <input
                    type="text"
                    value={workSearch}
                    onChange={(e) => setWorkSearch(e.target.value)}
                    placeholder={lang === 'zh-CN' ? '筛选已入库作品...' : 'Filter works...'}
                    className="min-h-[36px] rounded-full border border-mist/30 bg-ceramic px-3.5 text-xs"
                  />
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {filteredExistingWorks.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-glass-sm bg-alabaster/85 border border-white p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SmallMediaThumb imageRef={w.imageRef} alt={w.title[lang]} />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-charcoal truncate">
                            {w.title[lang]}
                          </p>
                          <p className="text-[11px] text-graphite truncate">
                            {[
                              w.category,
                              w.widthFt && w.heightFt ? `${w.widthFt}×${w.heightFt}ft` : null,
                              w.venue,
                              ...w.specialTags,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void deletePortfolioWork(w.id)}
                        aria-label={`Delete ${w.title[lang]}`}
                        className="min-h-[38px] min-w-[38px] rounded-full btn-glass inline-flex items-center justify-center shrink-0 text-graphite hover:text-charcoal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. 3D COMPARE TAB */}
          {activeTab === 'compare' && (
            <div className="space-y-6">
              <div className="glass-pearl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-charcoal">
                      {lang === 'zh-CN'
                        ? '3D 与实景成对自动配对上传'
                        : 'Auto-Paired 3D & Realized Upload'}
                    </h3>
                    <p className="text-xs text-graphite mt-0.5">
                      {lang === 'zh-CN'
                        ? '同时选择文件名包含 _3D 与 _实景 的成对图片（如 案例C_3D.jpg + 案例C_实景.jpg），系统将自动配对。'
                        : 'Select files containing _3D and _actual/_实景 together to auto-pair them.'}
                    </p>
                  </div>
                  <label className="btn-slate min-h-[42px] px-4 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{lang === 'zh-CN' ? '选择对比文件' : 'Select Pairs'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      data-testid="compare-batch-input"
                      onChange={handleCompareFilesSelected}
                      className="sr-only"
                    />
                  </label>
                </div>

                {unpairedNames.length > 0 && (
                  <p className="text-xs text-charcoal bg-glacial/80 rounded-xl px-3.5 py-2">
                    {lang === 'zh-CN'
                      ? `未配对文件: ${unpairedNames.join(', ')}`
                      : `Unpaired files: ${unpairedNames.join(', ')}`}
                  </p>
                )}

                {stagedPairs.length > 0 && (
                  <div className="space-y-2.5">
                    {stagedPairs.map((pair, idx) => (
                      <div
                        key={pair.pairKey + idx}
                        className="rounded-glass-sm bg-ceramic p-3 border border-white flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-charcoal">{pair.titleZh}</p>
                          <p className="text-mist">
                            {pair.conceptFile.name} + {pair.actualFile.name}
                          </p>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      disabled={savingPairs}
                      onClick={handleSaveStagedPairs}
                      className="btn-slate min-h-[40px] px-5 text-xs font-medium"
                    >
                      {savingPairs
                        ? lang === 'zh-CN'
                          ? '正在保存...'
                          : 'Saving...'
                        : lang === 'zh-CN'
                          ? `确认导入 ${stagedPairs.length} 组对比`
                          : `Save ${stagedPairs.length} Pair(s)`}
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-base font-semibold text-charcoal">
                  {lang === 'zh-CN'
                    ? `现有对比案例 (${comparePairs.length})`
                    : `Existing Compare Pairs (${comparePairs.length})`}
                </h3>
                {comparePairs.map((pair) => (
                  <div
                    key={pair.id}
                    className="rounded-glass-sm bg-alabaster/85 border border-white p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SmallMediaThumb imageRef={pair.actualRef} alt={pair.title[lang]} />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-charcoal truncate">
                          {pair.title[lang]}
                        </p>
                        <p className="text-[11px] text-graphite truncate">{pair.subtitle[lang]}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteComparePair(pair.id)}
                      aria-label={`Delete ${pair.title[lang]}`}
                      className="min-h-[38px] min-w-[38px] rounded-full btn-glass inline-flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. SHARED PACKAGE ITEMS LIBRARY */}
          {activeTab === 'sharedItems' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-1.5">
                {PACKAGE_ITEM_KEYS.map((key) => {
                  const active = activeSharedKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveSharedKey(key)}
                      className={`min-h-[38px] px-4 rounded-full text-xs font-medium ${
                        active
                          ? 'bg-slateAccent text-ceramic'
                          : 'bg-alabaster text-graphite hover:text-charcoal'
                      }`}
                    >
                      {config.sharedPackageItems[key].title[lang]}
                    </button>
                  );
                })}
              </div>

              <div className="glass-pearl p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-medium text-graphite">中文名称</label>
                    <input
                      type="text"
                      value={activeSharedItem.title['zh-CN']}
                      onChange={(e) =>
                        void updateSharedItemField({
                          title: { ...activeSharedItem.title, 'zh-CN': e.target.value },
                        })
                      }
                      className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-medium text-graphite">English Title</label>
                    <input
                      type="text"
                      value={activeSharedItem.title.en}
                      onChange={(e) =>
                        void updateSharedItemField({
                          title: { ...activeSharedItem.title, en: e.target.value },
                        })
                      }
                      className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-medium text-graphite">中文通俗解释</label>
                    <textarea
                      rows={3}
                      value={activeSharedItem.plainDesc['zh-CN']}
                      onChange={(e) =>
                        void updateSharedItemField({
                          plainDesc: { ...activeSharedItem.plainDesc, 'zh-CN': e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-mist/30 bg-ceramic p-3"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-medium text-graphite">English Explanation</label>
                    <textarea
                      rows={3}
                      value={activeSharedItem.plainDesc.en}
                      onChange={(e) =>
                        void updateSharedItemField({
                          plainDesc: { ...activeSharedItem.plainDesc, en: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-mist/30 bg-ceramic p-3"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-charcoal">
                      {lang === 'zh-CN'
                        ? `共享实景参考图 (${activeSharedItem.images.length})`
                        : `Shared Reference Photos (${activeSharedItem.images.length})`}
                    </p>
                    <label className="btn-glass min-h-[38px] px-3.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{lang === 'zh-CN' ? '添加图片' : 'Add Photo'}</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleSharedItemPhotoUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {activeSharedItem.images.map((ref, idx) => (
                      <div
                        key={`${ref}-${idx}`}
                        className="relative rounded-xl bg-alabaster p-1.5 border border-white flex items-center gap-2"
                      >
                        <SmallMediaThumb imageRef={ref} alt={activeSharedItem.title[lang]} />
                        <button
                          type="button"
                          onClick={() =>
                            void updateSharedItemField({
                              images: activeSharedItem.images.filter((_, i) => i !== idx),
                            })
                          }
                          aria-label="Remove photo"
                          className="h-7 w-7 rounded-full bg-ceramic hover:bg-white inline-flex items-center justify-center text-graphite"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. PRICING & CARPET TAB */}
          {activeTab === 'pricing' && (
            <div className="space-y-6">
              {/* Packages */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-charcoal">
                    {lang === 'zh-CN' ? '婚礼配套管理' : 'Wedding Packages'}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      void saveConfig((prev) => ({
                        ...prev,
                        packages: [
                          ...prev.packages,
                          {
                            id: `pkg-${Date.now()}`,
                            name: {
                              'zh-CN': `新定制配套 ${prev.packages.length + 1}`,
                              en: `Custom Package ${prev.packages.length + 1}`,
                            },
                            priceRm: 8800,
                            subtitle: {
                              'zh-CN': '自定义婚礼布置方案',
                              en: 'Custom wedding styling package',
                            },
                            includedItems: ['backdrop', 'reception'],
                            upgradeNewItems: [],
                            itemOverrides: {},
                          },
                        ],
                      }))
                    }
                    className="btn-slate min-h-[36px] px-3.5 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'zh-CN' ? '新增配套' : 'Add Package'}</span>
                  </button>
                </div>
                {config.packages.map((pkg) => (
                  <div key={pkg.id} className="glass-pearl p-4 space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={pkg.name['zh-CN']}
                        onChange={(e) =>
                          void saveConfig((prev) => ({
                            ...prev,
                            packages: prev.packages.map((p) =>
                              p.id === pkg.id
                                ? { ...p, name: { ...p.name, 'zh-CN': e.target.value } }
                                : p
                            ),
                          }))
                        }
                        className="min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3 font-medium"
                      />
                      <input
                        type="text"
                        value={pkg.name.en}
                        onChange={(e) =>
                          void saveConfig((prev) => ({
                            ...prev,
                            packages: prev.packages.map((p) =>
                              p.id === pkg.id
                                ? { ...p, name: { ...p.name, en: e.target.value } }
                                : p
                            ),
                          }))
                        }
                        className="min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3"
                      />
                      <div className="relative flex items-center gap-1.5">
                        <span className="absolute left-3 text-mist font-mono">RM</span>
                        <input
                          type="number"
                          value={pkg.priceRm}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            void saveConfig((prev) => ({
                              ...prev,
                              packages: prev.packages.map((p) =>
                                p.id === pkg.id ? { ...p, priceRm: val } : p
                              ),
                            }));
                          }}
                          className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic pl-10 pr-3 font-mono"
                        />
                        {config.packages.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              void saveConfig((prev) => ({
                                ...prev,
                                packages: prev.packages.filter((p) => p.id !== pkg.id),
                              }))
                            }
                            aria-label={`Delete ${pkg.name[lang]}`}
                            className="min-h-[38px] min-w-[38px] rounded-full btn-glass inline-flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-1">
                      {PACKAGE_ITEM_KEYS.map((key) => {
                        const checked = pkg.includedItems.includes(key);
                        return (
                          <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                void saveConfig((prev) => ({
                                  ...prev,
                                  packages: prev.packages.map((p) => {
                                    if (p.id !== pkg.id) return p;
                                    const nextIncluded = checked
                                      ? p.includedItems.filter((k) => k !== key)
                                      : [...p.includedItems, key];
                                    return { ...p, includedItems: nextIncluded };
                                  }),
                                }))
                              }
                            />
                            <span>{config.sharedPackageItems[key].title[lang]}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Carpet Calculator Parameters */}
              <div className="glass-pearl p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-charcoal">
                    {lang === 'zh-CN' ? '智能地毯预算参数' : 'Carpet Calculator Parameters'}
                  </h3>
                  <button
                    type="button"
                    data-testid="admin-save-carpet-btn"
                    onClick={() => void handleSaveCarpetConfig()}
                    className="btn-slate min-h-[38px] px-4 text-xs font-medium"
                  >
                    {lang === 'zh-CN' ? '保存地毯参数' : 'Save Carpet Config'}
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="font-medium text-graphite">
                    {lang === 'zh-CN' ? '可选长度列表 (ft，逗号分隔)' : 'Length Options (ft, comma-separated)'}
                  </label>
                  <input
                    type="text"
                    data-testid="admin-carpet-lengths-input"
                    value={carpetLengthsCsv}
                    onChange={(e) => setCarpetLengthsCsv(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3 font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-graphite">无木底宽度 (ft)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={noWoodWidth}
                      onChange={(e) => setNoWoodWidth(e.target.value)}
                      className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-graphite">无木底 RM/sqft</label>
                    <input
                      type="number"
                      step="0.1"
                      value={noWoodRate}
                      onChange={(e) => setNoWoodRate(e.target.value)}
                      className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-graphite">有木底宽度 (ft)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={withWoodWidth}
                      onChange={(e) => setWithWoodWidth(e.target.value)}
                      className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-graphite">有木底 RM/sqft</label>
                    <input
                      type="number"
                      step="0.1"
                      value={withWoodRate}
                      onChange={(e) => setWithWoodRate(e.target.value)}
                      className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3 font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5. SETTINGS & SALES ADVISORS TAB */}
          {activeTab === 'settings' && (
            <div className="space-y-6 text-xs">
              {/* Auth Gate Toggle */}
              <div className="glass-pearl p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-charcoal">
                      {lang === 'zh-CN' ? '配套页 Gmail 登录门槛' : 'Pricing Page Gmail Gate'}
                    </h3>
                    <p className="text-graphite mt-0.5">
                      {lang === 'zh-CN'
                        ? '开启时访客需 Google 登录或登记 Gmail 解锁价目；关闭后直接开放浏览。'
                        : 'When enabled, visitors unlock pricing via Google Sign-In or Name + Gmail.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={config.authConfig.requireGmailForPricing}
                    data-testid="admin-toggle-gmail-gate"
                    onClick={() =>
                      void saveConfig((prev) => ({
                        ...prev,
                        authConfig: {
                          ...prev.authConfig,
                          requireGmailForPricing: !prev.authConfig.requireGmailForPricing,
                        },
                      }))
                    }
                    className={`min-h-[40px] px-4 rounded-full font-medium transition-colors shrink-0 ${
                      config.authConfig.requireGmailForPricing
                        ? 'bg-slateAccent text-ceramic'
                        : 'bg-glacial text-charcoal'
                    }`}
                  >
                    {config.authConfig.requireGmailForPricing
                      ? lang === 'zh-CN'
                        ? '已开启门槛'
                        : 'Gate ON'
                      : lang === 'zh-CN'
                        ? '已关闭门槛'
                        : 'Gate OFF'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div className="space-y-1">
                    <label className="font-medium text-graphite">Google OAuth Client ID</label>
                    <input
                      type="text"
                      value={config.authConfig.googleClientId}
                      onChange={(e) =>
                        void saveConfig((prev) => ({
                          ...prev,
                          authConfig: { ...prev.authConfig, googleClientId: e.target.value },
                        }))
                      }
                      className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-medium text-graphite">Google Sheets Webhook URL</label>
                    <input
                      type="text"
                      value={config.authConfig.sheetsWebhookUrl}
                      onChange={(e) =>
                        void saveConfig((prev) => ({
                          ...prev,
                          authConfig: { ...prev.authConfig, sheetsWebhookUrl: e.target.value },
                        }))
                      }
                      className="w-full min-h-[38px] rounded-xl border border-mist/30 bg-ceramic px-3 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Sales Advisors CRUD */}
              <div className="glass-pearl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-charcoal">
                      {lang === 'zh-CN'
                        ? 'Sales WhatsApp 顾问配置'
                        : 'Sales WhatsApp Advisors'}
                    </h3>
                    <p className="text-graphite mt-0.5">
                      {lang === 'zh-CN'
                        ? '仅 1 位启用时直接跳转 WhatsApp；多位启用时自动弹出顾问选择框。'
                        : 'Direct WhatsApp launch with 1 active advisor; pops advisor picker when 2+ active.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="admin-add-advisor-btn"
                    onClick={() =>
                      void saveConfig((prev) => ({
                        ...prev,
                        salesAdvisors: [
                          ...prev.salesAdvisors,
                          {
                            id: `advisor-${Date.now()}`,
                            name: `JB Advisor ${prev.salesAdvisors.length + 1}`,
                            role: { 'zh-CN': '资深婚礼顾问', en: 'Senior Wedding Advisor' },
                            whatsappNumber: '60183804928',
                            active: true,
                          },
                        ],
                      }))
                    }
                    className="btn-slate min-h-[38px] px-4 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'zh-CN' ? '新增顾问' : 'Add Advisor'}</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {config.salesAdvisors.map((advisor) => (
                    <div
                      key={advisor.id}
                      className="rounded-glass-sm bg-alabaster/80 border border-white p-3.5 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={advisor.name}
                          placeholder="顾问名称"
                          onChange={(e) =>
                            void saveConfig((prev) => ({
                              ...prev,
                              salesAdvisors: prev.salesAdvisors.map((a) =>
                                a.id === advisor.id ? { ...a, name: e.target.value } : a
                              ),
                            }))
                          }
                          className="min-h-[36px] rounded-xl border border-mist/30 bg-ceramic px-3 font-medium"
                        />
                        <input
                          type="text"
                          value={advisor.role['zh-CN']}
                          placeholder="中文职衔"
                          onChange={(e) =>
                            void saveConfig((prev) => ({
                              ...prev,
                              salesAdvisors: prev.salesAdvisors.map((a) =>
                                a.id === advisor.id
                                  ? { ...a, role: { ...a.role, 'zh-CN': e.target.value } }
                                  : a
                              ),
                            }))
                          }
                          className="min-h-[36px] rounded-xl border border-mist/30 bg-ceramic px-3"
                        />
                        <input
                          type="text"
                          value={advisor.whatsappNumber}
                          placeholder="60183804928"
                          onChange={(e) =>
                            void saveConfig((prev) => ({
                              ...prev,
                              salesAdvisors: prev.salesAdvisors.map((a) =>
                                a.id === advisor.id
                                  ? { ...a, whatsappNumber: e.target.value }
                                  : a
                              ),
                            }))
                          }
                          className="min-h-[36px] rounded-xl border border-mist/30 bg-ceramic px-3 font-mono"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={advisor.active}
                            onChange={() =>
                              void saveConfig((prev) => ({
                                ...prev,
                                salesAdvisors: prev.salesAdvisors.map((a) =>
                                  a.id === advisor.id ? { ...a, active: !a.active } : a
                                ),
                              }))
                            }
                          />
                          <span>{lang === 'zh-CN' ? '启用接待' : 'Active'}</span>
                        </label>
                        {config.salesAdvisors.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              void saveConfig((prev) => ({
                                ...prev,
                                salesAdvisors: prev.salesAdvisors.filter(
                                  (a) => a.id !== advisor.id
                                ),
                              }))
                            }
                            className="text-graphite hover:text-charcoal inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{lang === 'zh-CN' ? '移除' : 'Remove'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. VISITORS DASHBOARD TAB */}
          {activeTab === 'visitors' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-charcoal">
                    {lang === 'zh-CN'
                      ? `访客记录看板 (${visitorLogs.length})`
                      : `Visitor Access Logs (${visitorLogs.length})`}
                  </h3>
                  <p className="text-xs text-graphite">
                    {lang === 'zh-CN'
                      ? '记录通过 Google 登录或快速通道解锁配套的客户信息与同步状态。'
                      : 'Tracks Gmail unlocks and Google Sheets webhook sync status.'}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="admin-export-csv-btn"
                  disabled={visitorLogs.length === 0}
                  onClick={handleExportVisitorsCsv}
                  className="btn-glass min-h-[40px] px-4 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'zh-CN' ? '导出 CSV' : 'Export CSV'}</span>
                </button>
              </div>

              {visitorLogs.length === 0 ? (
                <div className="glass-pearl p-8 text-center text-xs text-graphite">
                  {lang === 'zh-CN' ? '暂无访客解锁记录' : 'No visitor unlock records yet'}
                </div>
              ) : (
                <div className="space-y-2" data-testid="visitor-logs-list">
                  {visitorLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-glass-sm bg-alabaster/85 border border-white p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-charcoal">
                          {log.name} · <span className="font-mono">{log.email}</span>
                        </p>
                        <p className="text-graphite">
                          {log.action} · {log.source}
                          {log.inAppBrowser ? ` (${log.inAppBrowser})` : ''}
                        </p>
                      </div>
                      <div className="text-right space-y-0.5 shrink-0">
                        <span className="inline-block rounded-full bg-glacial px-2.5 py-0.5 text-[10px] font-medium text-slateAccent">
                          {log.syncedToSheets
                            ? lang === 'zh-CN'
                              ? '已同步 Sheets'
                              : 'Synced'
                            : lang === 'zh-CN'
                              ? '本地已记录'
                              : 'Logged Locally'}
                        </span>
                        <p className="text-[10px] font-mono text-mist">
                          {new Date(log.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 7. BACKUP & RESET TAB */}
          {activeTab === 'backup' && (
            <div className="glass-pearl p-5 space-y-5 text-xs">
              <div className="space-y-1">
                <h3 className="font-display text-base font-semibold text-charcoal">
                  {lang === 'zh-CN'
                    ? '整站数据与高清图库备份'
                    : 'Full Studio JSON Backup & Restore'}
                </h3>
                <p className="text-graphite leading-relaxed">
                  {lang === 'zh-CN'
                    ? '导出包含全站中英文案、配套报价、52+ 作品图库（含自上传 WebP）与访客记录的完整 JSON 文件，换设备或上线云端时可一键导入还原。'
                    : 'Exports all bilingual copy, RM packages, uploaded WebP media blobs, and visitor logs into one portable JSON envelope.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  data-testid="admin-export-backup-btn"
                  onClick={() => void handleExportBackup()}
                  className="btn-slate min-h-[42px] px-5 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'zh-CN' ? '导出整站 JSON 备份' : 'Export JSON Backup'}</span>
                </button>

                <label className="btn-glass min-h-[42px] px-5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'zh-CN' ? '导入 JSON 备份还原' : 'Import JSON Backup'}</span>
                  <input
                    type="file"
                    accept="application/json"
                    data-testid="admin-import-backup-input"
                    onChange={(e) => void handleImportBackup(e)}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-mist/20 space-y-2.5">
                <p className="font-medium text-charcoal">
                  {lang === 'zh-CN' ? '重置为出厂预置数据' : 'Factory Reset'}
                </p>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="btn-glass min-h-[40px] px-4 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'zh-CN' ? '恢复出厂默认' : 'Reset to Defaults'}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void resetAllToDefaults();
                        setConfirmReset(false);
                        flashNotice(lang === 'zh-CN' ? '已恢复出厂设置' : 'Reset complete');
                      }}
                      className="btn-slate min-h-[40px] px-4 text-xs font-medium"
                    >
                      {lang === 'zh-CN' ? '确认重置' : 'Confirm Reset'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="btn-glass min-h-[40px] px-4 text-xs font-medium"
                    >
                      {lang === 'zh-CN' ? '取消' : 'Cancel'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
