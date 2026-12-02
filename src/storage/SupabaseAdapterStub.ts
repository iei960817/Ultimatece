import type {
  ComparePair,
  MediaMeta,
  MediaRef,
  PortfolioWork,
  SiteConfig,
  VisitorLog,
} from '../types/atelier';
import type { StorageAdapter, StoredMediaRecord } from './StorageAdapter';

export interface SupabaseAdapterConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  bucketName?: string;
}

export class SupabaseAdapterStub implements StorageAdapter {
  readonly mode = 'supabase' as const;
  readonly config: SupabaseAdapterConfig;

  constructor(config: SupabaseAdapterConfig) {
    this.config = {
      bucketName: 'atelier-media',
      ...config,
    };
  }

  private notConnected(store: string, target: string): never {
    throw new Error(
      `[SupabaseAdapterStub] Not yet connected: map ${store} to Supabase ${target} (url=${this.config.supabaseUrl})`
    );
  }

  async init(): Promise<void> {
    this.notConnected('init', 'client initialization & auth session check');
  }

  async getSiteConfig(): Promise<SiteConfig> {
    this.notConnected('kv_config', 'table site_config');
  }

  async saveSiteConfig(_config: SiteConfig): Promise<void> {
    this.notConnected('kv_config', 'table site_config');
  }

  async getPortfolioWorks(): Promise<PortfolioWork[]> {
    this.notConnected('portfolio_works', 'table portfolio_works');
  }

  async upsertPortfolioWorks(_works: PortfolioWork[]): Promise<void> {
    this.notConnected('portfolio_works', 'table portfolio_works');
  }

  async deletePortfolioWork(_id: string): Promise<void> {
    this.notConnected('portfolio_works', 'table portfolio_works');
  }

  async getComparePairs(): Promise<ComparePair[]> {
    this.notConnected('compare_pairs', 'table compare_pairs');
  }

  async upsertComparePairs(_pairs: ComparePair[]): Promise<void> {
    this.notConnected('compare_pairs', 'table compare_pairs');
  }

  async deleteComparePair(_id: string): Promise<void> {
    this.notConnected('compare_pairs', 'table compare_pairs');
  }

  async putMediaBlob(_blob: Blob, _meta: MediaMeta, _explicitId?: string): Promise<MediaRef> {
    this.notConnected('media_blobs', `storage bucket ${this.config.bucketName}`);
  }

  async getMediaBlob(_ref: MediaRef): Promise<StoredMediaRecord | null> {
    this.notConnected('media_blobs', `storage bucket ${this.config.bucketName}`);
  }

  async deleteMediaBlob(_ref: MediaRef): Promise<void> {
    this.notConnected('media_blobs', `storage bucket ${this.config.bucketName}`);
  }

  async resolveMediaUrl(_ref: MediaRef): Promise<string> {
    this.notConnected('media_blobs', `storage bucket ${this.config.bucketName} public/signed URL`);
  }

  releaseMediaUrl(_ref: MediaRef): void {
    // No-op for remote URLs
  }

  async appendVisitorLog(_log: VisitorLog): Promise<void> {
    this.notConnected('visitor_logs', 'table visitor_logs');
  }

  async getVisitorLogs(): Promise<VisitorLog[]> {
    this.notConnected('visitor_logs', 'table visitor_logs');
  }

  async exportBackupJson(): Promise<string> {
    this.notConnected('backup', 'tables + storage export');
  }

  async importBackupJson(_json: string): Promise<void> {
    this.notConnected('backup', 'tables + storage import');
  }

  async resetAllToDefaults(): Promise<void> {
    this.notConnected('reset', 'default seed RPC');
  }
}
