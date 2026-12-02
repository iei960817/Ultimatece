import type {
  ComparePair,
  MediaMeta,
  MediaRef,
  PortfolioWork,
  SiteConfig,
  VisitorLog,
} from '../types/atelier';

export interface StoredMediaRecord {
  id: string;
  blob: Blob;
  mime: string;
  width?: number;
  height?: number;
  bytes: number;
  originalName?: string;
  createdAt: string;
}

export interface StorageAdapter {
  readonly mode: 'indexeddb' | 'supabase';
  init(): Promise<void>;

  getSiteConfig(): Promise<SiteConfig>;
  saveSiteConfig(config: SiteConfig): Promise<void>;

  getPortfolioWorks(): Promise<PortfolioWork[]>;
  upsertPortfolioWorks(works: PortfolioWork[]): Promise<void>;
  deletePortfolioWork(id: string): Promise<void>;

  getComparePairs(): Promise<ComparePair[]>;
  upsertComparePairs(pairs: ComparePair[]): Promise<void>;
  deleteComparePair(id: string): Promise<void>;

  putMediaBlob(blob: Blob, meta: MediaMeta, explicitId?: string): Promise<MediaRef>;
  getMediaBlob(ref: MediaRef): Promise<StoredMediaRecord | null>;
  deleteMediaBlob(ref: MediaRef): Promise<void>;
  resolveMediaUrl(ref: MediaRef): Promise<string>;
  releaseMediaUrl(ref: MediaRef): void;

  appendVisitorLog(log: VisitorLog): Promise<void>;
  getVisitorLogs(): Promise<VisitorLog[]>;

  exportBackupJson(): Promise<string>;
  importBackupJson(json: string): Promise<void>;
  resetAllToDefaults(): Promise<void>;
}
