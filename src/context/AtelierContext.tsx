import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';
import { PRESET_COMPARE_PAIRS } from '../data/presetComparePairs';
import { PRESET_PORTFOLIO_WORKS } from '../data/presetPortfolio';
import { indexedDbAdapter } from '../storage/IndexedDbAdapter';
import type { StorageAdapter } from '../storage/StorageAdapter';
import type {
  ComparePair,
  InquiryItem,
  Lang,
  MediaMeta,
  MediaRef,
  PortfolioWork,
  SiteConfig,
  VisitorLog,
} from '../types/atelier';

const LANG_STORAGE_KEY = 'ultimate_atelier_lang';
const CART_STORAGE_KEY = 'ultimate_atelier_inquiry_cart';
const ENTRANCE_SESSION_KEY = 'ultimate_entrance_seen';
const ADMIN_SESSION_KEY = 'ultimate_admin_session';
const VISITOR_SESSION_KEY = 'ultimate_atelier_visitor';

export interface CurrentVisitor {
  name: string;
  email: string;
}

export interface UnlockPricingInput {
  name: string;
  email: string;
  source: 'gis' | 'fallback_ua' | 'manual';
  inAppBrowser?: string | null;
  action?: string;
  quote?: string;
}

export interface AtelierContextValue {
  isReady: boolean;
  storageError: string | null;
  storageMode: 'indexeddb' | 'supabase';
  lang: Lang;
  setLang: (lang: Lang) => void;
  config: SiteConfig;
  updateTexts: (key: string, value: string, targetLang?: Lang) => Promise<void>;
  saveConfig: (next: SiteConfig | ((prev: SiteConfig) => SiteConfig)) => Promise<void>;
  portfolioWorks: PortfolioWork[];
  upsertPortfolioWorks: (works: PortfolioWork[]) => Promise<void>;
  deletePortfolioWork: (id: string) => Promise<void>;
  comparePairs: ComparePair[];
  upsertComparePairs: (pairs: ComparePair[]) => Promise<void>;
  deleteComparePair: (id: string) => Promise<void>;
  putMediaBlob: (blob: Blob, meta: MediaMeta, explicitId?: string) => Promise<MediaRef>;
  resolveMediaUrl: (ref: MediaRef) => Promise<string>;
  releaseMediaUrl: (ref: MediaRef) => void;
  visitorLogs: VisitorLog[];
  currentVisitor: CurrentVisitor | null;
  unlockedPricing: boolean;
  unlockPricing: (input: UnlockPricingInput) => Promise<VisitorLog>;
  logVisitorAction: (action: string, quote: string) => Promise<void>;
  showEntrance: boolean;
  setShowEntrance: (show: boolean) => void;
  dismissEntrance: () => void;
  replayEntrance: () => void;
  isAdmin: boolean;
  loginAdmin: (password: string) => boolean;
  logoutAdmin: () => void;
  inquiryCart: InquiryItem[];
  addToInquiry: (item: Omit<InquiryItem, 'quantity'> & { quantity?: number }) => void;
  removeFromInquiry: (id: string) => void;
  updateInquiryQuantity: (id: string, quantity: number) => void;
  clearInquiry: () => void;
  exportBackupJson: () => Promise<string>;
  importBackupJson: (json: string) => Promise<void>;
  resetAllToDefaults: () => Promise<void>;
}

const AtelierContext = createContext<AtelierContextValue | null>(null);

function readInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'zh-CN') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'zh-CN';
}

function readInitialCart(): InquiryItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InquiryItem[]) : [];
  } catch {
    return [];
  }
}

function readInitialShowEntrance(): boolean {
  try {
    return sessionStorage.getItem(ENTRANCE_SESSION_KEY) !== '1';
  } catch {
    return true;
  }
}

function readInitialAdmin(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function readInitialVisitor(): CurrentVisitor | null {
  try {
    const raw = sessionStorage.getItem(VISITOR_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CurrentVisitor>;
    if (typeof parsed.name === 'string' && typeof parsed.email === 'string') {
      return { name: parsed.name, email: parsed.email };
    }
  } catch {
    // Ignore
  }
  return null;
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function postSheetsWebhook(
  webhookUrl: string,
  payload: { name: string; email: string; action: string; quote: string }
): Promise<boolean> {
  if (!webhookUrl || typeof fetch !== 'function') {
    return false;
  }

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    return true;
  } catch {
    return false;
  }
}

export function AtelierProvider({
  children,
  adapter = indexedDbAdapter,
}: {
  children: React.ReactNode;
  adapter?: StorageAdapter;
}) {
  const [isReady, setIsReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [lang, setLangState] = useState<Lang>(readInitialLang);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const configRef = useRef<SiteConfig>(DEFAULT_SITE_CONFIG);
  const configDirtyRef = useRef(false);
  const [portfolioWorks, setPortfolioWorks] = useState<PortfolioWork[]>(PRESET_PORTFOLIO_WORKS);
  const [comparePairs, setComparePairs] = useState<ComparePair[]>(PRESET_COMPARE_PAIRS);
  const [visitorLogs, setVisitorLogs] = useState<VisitorLog[]>([]);
  const [currentVisitor, setCurrentVisitor] = useState<CurrentVisitor | null>(readInitialVisitor);
  const [showEntrance, setShowEntranceState] = useState<boolean>(readInitialShowEntrance);
  const [isAdmin, setIsAdmin] = useState<boolean>(readInitialAdmin);
  const [inquiryCart, setInquiryCart] = useState<InquiryItem[]>(readInitialCart);

  const hydrateFromAdapter = useCallback(async () => {
    await adapter.init();
    const [loadedConfig, loadedWorks, loadedPairs, loadedLogs] = await Promise.all([
      adapter.getSiteConfig(),
      adapter.getPortfolioWorks(),
      adapter.getComparePairs(),
      adapter.getVisitorLogs(),
    ]);
    if (!configDirtyRef.current) {
      configRef.current = loadedConfig;
      setConfig(loadedConfig);
    }
    setPortfolioWorks(loadedWorks);
    setComparePairs(loadedPairs);
    setVisitorLogs(loadedLogs);
  }, [adapter]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await hydrateFromAdapter();
        if (!cancelled) {
          setStorageError(null);
          setIsReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          setStorageError(err instanceof Error ? err.message : 'Storage initialization error');
          setIsReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrateFromAdapter]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(inquiryCart));
    } catch {
      // Ignore
    }
  }, [inquiryCart]);

  const setLang = useCallback((nextLang: Lang) => {
    setLangState(nextLang);
  }, []);

  const saveConfig = useCallback(
    async (next: SiteConfig | ((prev: SiteConfig) => SiteConfig)) => {
      configDirtyRef.current = true;
      const resolved = typeof next === 'function' ? next(configRef.current) : next;
      configRef.current = resolved;
      setConfig(resolved);
      await adapter.saveSiteConfig(resolved);
    },
    [adapter]
  );

  const updateTexts = useCallback(
    async (key: string, value: string, targetLang?: Lang) => {
      const effectiveLang = targetLang ?? lang;
      await saveConfig((prev) => {
        const existing = prev.texts[key] ?? { 'zh-CN': value, en: value };
        return {
          ...prev,
          texts: {
            ...prev.texts,
            [key]: {
              ...existing,
              [effectiveLang]: value,
            },
          },
        };
      });
    },
    [lang, saveConfig]
  );

  const upsertPortfolioWorks = useCallback(
    async (works: PortfolioWork[]) => {
      await adapter.upsertPortfolioWorks(works);
      const refreshed = await adapter.getPortfolioWorks();
      setPortfolioWorks(refreshed);
    },
    [adapter]
  );

  const deletePortfolioWork = useCallback(
    async (id: string) => {
      const target = portfolioWorks.find((w) => w.id === id);
      await adapter.deletePortfolioWork(id);
      if (target?.imageRef.startsWith('idb:')) {
        await adapter.deleteMediaBlob(target.imageRef);
      }
      setPortfolioWorks((prev) => prev.filter((w) => w.id !== id));
    },
    [adapter, portfolioWorks]
  );

  const upsertComparePairs = useCallback(
    async (pairs: ComparePair[]) => {
      await adapter.upsertComparePairs(pairs);
      const refreshed = await adapter.getComparePairs();
      setComparePairs(refreshed);
    },
    [adapter]
  );

  const deleteComparePair = useCallback(
    async (id: string) => {
      const target = comparePairs.find((p) => p.id === id);
      await adapter.deleteComparePair(id);
      if (target?.conceptRef.startsWith('idb:')) {
        await adapter.deleteMediaBlob(target.conceptRef);
      }
      if (target?.actualRef.startsWith('idb:')) {
        await adapter.deleteMediaBlob(target.actualRef);
      }
      setComparePairs((prev) => prev.filter((p) => p.id !== id));
    },
    [adapter, comparePairs]
  );

  const putMediaBlob = useCallback(
    (blob: Blob, meta: MediaMeta, explicitId?: string) => adapter.putMediaBlob(blob, meta, explicitId),
    [adapter]
  );

  const resolveMediaUrl = useCallback((ref: MediaRef) => adapter.resolveMediaUrl(ref), [adapter]);
  const releaseMediaUrl = useCallback((ref: MediaRef) => adapter.releaseMediaUrl(ref), [adapter]);

  const unlockPricing = useCallback(
    async (input: UnlockPricingInput): Promise<VisitorLog> => {
      const trimmedName = input.name.trim();
      const trimmedEmail = input.email.trim();
      const action = input.action ?? 'unlock_pricing';
      const quote = input.quote ?? 'Pricing Gate Unlocked';

      const visitor: CurrentVisitor = { name: trimmedName, email: trimmedEmail };
      setCurrentVisitor(visitor);
      try {
        sessionStorage.setItem(VISITOR_SESSION_KEY, JSON.stringify(visitor));
      } catch {
        // Ignore
      }

      const initialLog: VisitorLog = {
        id: createId('visitor'),
        name: trimmedName,
        email: trimmedEmail,
        source: input.source,
        inAppBrowser: input.inAppBrowser ?? null,
        action,
        quote,
        timestamp: new Date().toISOString(),
        syncedToSheets: false,
      };

      await adapter.appendVisitorLog(initialLog);
      setVisitorLogs((prev) => [initialLog, ...prev]);

      const synced = await postSheetsWebhook(config.authConfig.sheetsWebhookUrl, {
        name: trimmedName,
        email: trimmedEmail,
        action,
        quote,
      });

      if (synced) {
        const syncedLog: VisitorLog = { ...initialLog, syncedToSheets: true };
        await adapter.appendVisitorLog(syncedLog);
        setVisitorLogs((prev) => prev.map((item) => (item.id === syncedLog.id ? syncedLog : item)));
        return syncedLog;
      }

      return initialLog;
    },
    [adapter, config.authConfig.sheetsWebhookUrl]
  );

  const logVisitorAction = useCallback(
    async (action: string, quote: string) => {
      if (!currentVisitor) return;

      const log: VisitorLog = {
        id: createId('visitor'),
        name: currentVisitor.name,
        email: currentVisitor.email,
        source: 'manual',
        inAppBrowser: null,
        action,
        quote,
        timestamp: new Date().toISOString(),
        syncedToSheets: false,
      };

      await adapter.appendVisitorLog(log);
      setVisitorLogs((prev) => [log, ...prev]);

      const synced = await postSheetsWebhook(config.authConfig.sheetsWebhookUrl, {
        name: currentVisitor.name,
        email: currentVisitor.email,
        action,
        quote,
      });

      if (synced) {
        const syncedLog: VisitorLog = { ...log, syncedToSheets: true };
        await adapter.appendVisitorLog(syncedLog);
        setVisitorLogs((prev) => prev.map((item) => (item.id === syncedLog.id ? syncedLog : item)));
      }
    },
    [adapter, config.authConfig.sheetsWebhookUrl, currentVisitor]
  );

  const setShowEntrance = useCallback((show: boolean) => {
    setShowEntranceState(show);
    try {
      if (show) {
        sessionStorage.removeItem(ENTRANCE_SESSION_KEY);
      } else {
        sessionStorage.setItem(ENTRANCE_SESSION_KEY, '1');
      }
    } catch {
      // Ignore
    }
  }, []);

  const dismissEntrance = useCallback(() => {
    setShowEntrance(false);
  }, [setShowEntrance]);

  const replayEntrance = useCallback(() => {
    setShowEntrance(true);
  }, [setShowEntrance]);

  const loginAdmin = useCallback(
    (password: string): boolean => {
      if (password === config.adminPasswordHashOrPlain) {
        setIsAdmin(true);
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
        } catch {
          // Ignore
        }
        return true;
      }
      return false;
    },
    [config.adminPasswordHashOrPlain]
  );

  const logoutAdmin = useCallback(() => {
    setIsAdmin(false);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const addToInquiry = useCallback(
    (item: Omit<InquiryItem, 'quantity'> & { quantity?: number }) => {
      const qtyToAdd = Math.max(1, item.quantity ?? 1);
      setInquiryCart((prev) => {
        const existingIndex = prev.findIndex((x) => x.id === item.id);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + qtyToAdd,
          };
          return updated;
        }
        return [...prev, { ...item, quantity: qtyToAdd }];
      });
    },
    []
  );

  const removeFromInquiry = useCallback((id: string) => {
    setInquiryCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateInquiryQuantity = useCallback((id: string, quantity: number) => {
    if (quantity <= 0) {
      setInquiryCart((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setInquiryCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  }, []);

  const clearInquiry = useCallback(() => {
    setInquiryCart([]);
  }, []);

  const exportBackupJson = useCallback(() => adapter.exportBackupJson(), [adapter]);

  const importBackupJson = useCallback(
    async (json: string) => {
      configDirtyRef.current = false;
      await adapter.importBackupJson(json);
      await hydrateFromAdapter();
    },
    [adapter, hydrateFromAdapter]
  );

  const resetAllToDefaults = useCallback(async () => {
    configDirtyRef.current = false;
    await adapter.resetAllToDefaults();
    await hydrateFromAdapter();
  }, [adapter, hydrateFromAdapter]);

  const unlockedPricing = !config.authConfig.requireGmailForPricing || currentVisitor !== null;

  const value = useMemo<AtelierContextValue>(
    () => ({
      isReady,
      storageError,
      storageMode: adapter.mode,
      lang,
      setLang,
      config,
      updateTexts,
      saveConfig,
      portfolioWorks,
      upsertPortfolioWorks,
      deletePortfolioWork,
      comparePairs,
      upsertComparePairs,
      deleteComparePair,
      putMediaBlob,
      resolveMediaUrl,
      releaseMediaUrl,
      visitorLogs,
      currentVisitor,
      unlockedPricing,
      unlockPricing,
      logVisitorAction,
      showEntrance,
      setShowEntrance,
      dismissEntrance,
      replayEntrance,
      isAdmin,
      loginAdmin,
      logoutAdmin,
      inquiryCart,
      addToInquiry,
      removeFromInquiry,
      updateInquiryQuantity,
      clearInquiry,
      exportBackupJson,
      importBackupJson,
      resetAllToDefaults,
    }),
    [
      isReady,
      storageError,
      adapter.mode,
      lang,
      setLang,
      config,
      updateTexts,
      saveConfig,
      portfolioWorks,
      upsertPortfolioWorks,
      deletePortfolioWork,
      comparePairs,
      upsertComparePairs,
      deleteComparePair,
      putMediaBlob,
      resolveMediaUrl,
      releaseMediaUrl,
      visitorLogs,
      currentVisitor,
      unlockedPricing,
      unlockPricing,
      logVisitorAction,
      showEntrance,
      setShowEntrance,
      dismissEntrance,
      replayEntrance,
      isAdmin,
      loginAdmin,
      logoutAdmin,
      inquiryCart,
      addToInquiry,
      removeFromInquiry,
      updateInquiryQuantity,
      clearInquiry,
      exportBackupJson,
      importBackupJson,
      resetAllToDefaults,
    ]
  );

  return <AtelierContext.Provider value={value}>{children}</AtelierContext.Provider>;
}

export function useAtelier(): AtelierContextValue {
  const ctx = useContext(AtelierContext);
  if (!ctx) {
    throw new Error('useAtelier must be used inside <AtelierProvider>');
  }
  return ctx;
}
