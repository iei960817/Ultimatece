import { DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';
import { PRESET_COMPARE_PAIRS } from '../data/presetComparePairs';
import { PRESET_PORTFOLIO_WORKS } from '../data/presetPortfolio';
import type {
  BackupEnvelope,
  ComparePair,
  MediaMeta,
  MediaRef,
  PortfolioWork,
  SiteConfig,
  VisitorLog,
} from '../types/atelier';
import type { StorageAdapter, StoredMediaRecord } from './StorageAdapter';

const DB_NAME = 'ultimate_wedding_atelier_db';
const DB_VERSION = 1;

const STORE_KV = 'kv_config';
const STORE_WORKS = 'portfolio_works';
const STORE_COMPARE = 'compare_pairs';
const STORE_MEDIA = 'media_blobs';
const STORE_LOGS = 'visitor_logs';

const KEY_SITE_CONFIG = 'site_config';
const KEY_META_INITIALIZED = 'meta_initialized';

interface KvRecord<T = unknown> {
  key: string;
  value?: T;
  seededAt?: string;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function cloneJson<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

function mergeSiteConfig(stored?: Partial<SiteConfig> | null): SiteConfig {
  const base = cloneJson(DEFAULT_SITE_CONFIG);
  if (!stored) {
    return base;
  }

  return {
    ...base,
    ...stored,
    texts: {
      ...base.texts,
      ...(stored.texts ?? {}),
    },
    authConfig: {
      ...base.authConfig,
      ...(stored.authConfig ?? {}),
    },
    brandContact: {
      ...base.brandContact,
      ...(stored.brandContact ?? {}),
    },
    carpetConfig: {
      ...base.carpetConfig,
      ...(stored.carpetConfig ?? {}),
    },
    sharedPackageItems: {
      ...base.sharedPackageItems,
      ...(stored.sharedPackageItems ?? {}),
    },
    packages: Array.isArray(stored.packages) ? stored.packages : base.packages,
    addons: Array.isArray(stored.addons) ? stored.addons : base.addons,
    specialServices: Array.isArray(stored.specialServices)
      ? stored.specialServices
      : base.specialServices,
    salesAdvisors: Array.isArray(stored.salesAdvisors)
      ? stored.salesAdvisors
      : base.salesAdvisors,
  };
}

async function readBlobBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  if (typeof FileReader !== 'undefined') {
    return new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result instanceof ArrayBuffer) {
          resolve(reader.result);
        } else {
          reject(new Error('FileReader did not produce an ArrayBuffer'));
        }
      };
      reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'));
      reader.readAsArrayBuffer(blob);
    });
  }
  if (typeof Response !== 'undefined') {
    return new Response(blob).arrayBuffer();
  }
  throw new Error('No supported method to read Blob bytes');
}

async function blobToDataUrl(blob: Blob, fallbackMime = 'application/octet-stream'): Promise<string> {
  const buffer = await readBlobBuffer(blob);
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const slice = bytes.subarray(offset, offset + chunkSize);
    binary += String.fromCharCode(...slice);
  }

  const mime = blob.type || fallbackMime;
  return `data:${mime};base64,${btoa(binary)}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function validateRecordWithId(item: unknown, collectionName: string, index: number): void {
  if (!isPlainObject(item)) {
    throw new Error(`Invalid ${collectionName}[${index}] entry in backup: expected plain object`);
  }
  if (typeof item.id !== 'string' || item.id.trim().length === 0) {
    throw new Error(
      `Invalid ${collectionName}[${index}] entry in backup: missing non-empty string id`
    );
  }
}

function dataUrlToBytesAndBlob(
  dataUrl: string,
  fallbackMime = 'image/webp'
): { blob: Blob; bytes: Uint8Array<ArrayBuffer>; mime: string } {
  const match = dataUrl.match(/^data:([^;,]*)(?:;[^,]*)*;base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid media DataURL in backup envelope');
  }

  const mime = match[1] || fallbackMime;
  const binary = atob(match[2]);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return {
    blob: new Blob([bytes], { type: mime }),
    bytes,
    mime,
  };
}

function isFakeIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB.constructor?.name === 'FDBFactory';
}

interface InternalMediaRecord extends StoredMediaRecord {
  data?: Uint8Array | ArrayBuffer;
}

function normalizeMediaRecord(record: InternalMediaRecord): StoredMediaRecord {
  if (
    record.data &&
    (ArrayBuffer.isView(record.data) ||
      Object.prototype.toString.call(record.data) === '[object ArrayBuffer]')
  ) {
    const view =
      Object.prototype.toString.call(record.data) === '[object ArrayBuffer]'
        ? new Uint8Array(record.data as ArrayBuffer)
        : new Uint8Array(
            (record.data as ArrayBufferView).buffer,
            (record.data as ArrayBufferView).byteOffset,
            (record.data as ArrayBufferView).byteLength
          );
    const copy = new Uint8Array(new ArrayBuffer(view.byteLength));
    copy.set(view);
    return {
      ...record,
      blob: new Blob([copy], { type: record.mime || 'image/webp' }),
    };
  }
  return record;
}

function extractIdbKey(ref: MediaRef): string | null {
  if (ref.startsWith('idb:')) {
    const id = ref.slice(4).trim();
    return id || null;
  }
  return null;
}

function resolvePresetPath(ref: MediaRef): string {
  const rawPath = ref.slice('preset:'.length);
  const baseUrl =
    (typeof import.meta !== 'undefined' &&
      (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
    '/';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return `${normalizedBase}${normalizedPath}`;
}

export class IndexedDbAdapter implements StorageAdapter {
  readonly mode = 'indexeddb' as const;

  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;
  private storageEpoch = 0;
  private readonly mediaVersion = new Map<string, number>();
  private readonly blobUrlCache = new Map<string, { url: string; refCount: number }>();
  private readonly inFlightUrlPromises = new Map<string, Promise<string>>();

  private openDatabase(): Promise<IDBDatabase> {
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('IndexedDB is not available in this environment'));
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV, { keyPath: 'key' });
        }

        if (!db.objectStoreNames.contains(STORE_WORKS)) {
          const worksStore = db.createObjectStore(STORE_WORKS, { keyPath: 'id' });
          worksStore.createIndex('category', 'category', { unique: false });
          worksStore.createIndex('venue', 'venue', { unique: false });
          worksStore.createIndex('widthFt', 'widthFt', { unique: false });
          worksStore.createIndex('heightFt', 'heightFt', { unique: false });
          worksStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORE_COMPARE)) {
          const compareStore = db.createObjectStore(STORE_COMPARE, { keyPath: 'id' });
          compareStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORE_MEDIA)) {
          db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains(STORE_LOGS)) {
          const logsStore = db.createObjectStore(STORE_LOGS, { keyPath: 'id' });
          logsStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          if (this.db === db) {
            this.db = null;
            this.initPromise = null;
          }
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    });
  }

  close(): void {
    this.storageEpoch += 1;
    this.inFlightUrlPromises.clear();
    this.revokeAllCachedUrls();
    if (this.db) {
      this.db.close();
      this.db = null;
    }
    this.initPromise = null;
  }

  private bumpMediaVersion(ref: MediaRef): void {
    this.mediaVersion.set(ref, (this.mediaVersion.get(ref) ?? 0) + 1);
  }

  private evictCachedMediaRef(ref: MediaRef): void {
    this.bumpMediaVersion(ref);
    this.inFlightUrlPromises.delete(ref);
    const cached = this.blobUrlCache.get(ref);
    if (cached) {
      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(cached.url);
      }
      this.blobUrlCache.delete(ref);
    }
  }

  private async ensureDb(): Promise<IDBDatabase> {
    if (this.db) {
      return this.db;
    }
    await this.init();
    if (!this.db) {
      throw new Error('IndexedDB failed to initialize');
    }
    return this.db;
  }

  async init(): Promise<void> {
    if (this.db) {
      return;
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      const db = await this.openDatabase();
      this.db = db;

      const checkTx = db.transaction([STORE_KV], 'readonly');
      const kvStore = checkTx.objectStore(STORE_KV);
      const marker = await requestToPromise<KvRecord | undefined>(
        kvStore.get(KEY_META_INITIALIZED)
      );
      await transactionDone(checkTx);

      if (!marker) {
        const seedTx = db.transaction(
          [STORE_KV, STORE_WORKS, STORE_COMPARE],
          'readwrite'
        );
        const seedKv = seedTx.objectStore(STORE_KV);
        const seedWorks = seedTx.objectStore(STORE_WORKS);
        const seedCompare = seedTx.objectStore(STORE_COMPARE);

        seedKv.put({
          key: KEY_SITE_CONFIG,
          value: cloneJson(DEFAULT_SITE_CONFIG),
        });
        for (const work of PRESET_PORTFOLIO_WORKS) {
          seedWorks.put(cloneJson(work));
        }
        for (const pair of PRESET_COMPARE_PAIRS) {
          seedCompare.put(cloneJson(pair));
        }
        seedKv.put({
          key: KEY_META_INITIALIZED,
          seededAt: new Date().toISOString(),
        });

        await transactionDone(seedTx);
      }
    })();

    try {
      await this.initPromise;
    } catch (error) {
      this.initPromise = null;
      throw error;
    }
  }

  async getSiteConfig(): Promise<SiteConfig> {
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_KV], 'readonly');
    const record = await requestToPromise<KvRecord<SiteConfig> | undefined>(
      tx.objectStore(STORE_KV).get(KEY_SITE_CONFIG)
    );
    await transactionDone(tx);
    return mergeSiteConfig(record?.value);
  }

  async saveSiteConfig(config: SiteConfig): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_KV], 'readwrite');
    tx.objectStore(STORE_KV).put({
      key: KEY_SITE_CONFIG,
      value: cloneJson(config),
    });
    await transactionDone(tx);
  }

  async getPortfolioWorks(): Promise<PortfolioWork[]> {
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_WORKS], 'readonly');
    const works = await requestToPromise<PortfolioWork[]>(
      tx.objectStore(STORE_WORKS).getAll()
    );
    await transactionDone(tx);
    return works.sort((a, b) => a.id.localeCompare(b.id));
  }

  async upsertPortfolioWorks(works: PortfolioWork[]): Promise<void> {
    if (works.length === 0) return;
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_WORKS], 'readwrite');
    const store = tx.objectStore(STORE_WORKS);
    for (const work of works) {
      store.put(cloneJson(work));
    }
    await transactionDone(tx);
  }

  async deletePortfolioWork(id: string): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_WORKS], 'readwrite');
    tx.objectStore(STORE_WORKS).delete(id);
    await transactionDone(tx);
  }

  async getComparePairs(): Promise<ComparePair[]> {
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_COMPARE], 'readonly');
    const pairs = await requestToPromise<ComparePair[]>(
      tx.objectStore(STORE_COMPARE).getAll()
    );
    await transactionDone(tx);
    return pairs.sort((a, b) => a.id.localeCompare(b.id));
  }

  async upsertComparePairs(pairs: ComparePair[]): Promise<void> {
    if (pairs.length === 0) return;
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_COMPARE], 'readwrite');
    const store = tx.objectStore(STORE_COMPARE);
    for (const pair of pairs) {
      store.put(cloneJson(pair));
    }
    await transactionDone(tx);
  }

  async deleteComparePair(id: string): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_COMPARE], 'readwrite');
    tx.objectStore(STORE_COMPARE).delete(id);
    await transactionDone(tx);
  }

  async putMediaBlob(blob: Blob, meta: MediaMeta, explicitId?: string): Promise<MediaRef> {
    const id =
      explicitId ??
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `media_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);

    const ref: MediaRef = `idb:${id}`;
    this.evictCachedMediaRef(ref);

    const db = await this.ensureDb();
    const fakeData = isFakeIndexedDb() ? new Uint8Array(await readBlobBuffer(blob)) : undefined;

    const record: InternalMediaRecord = {
      id,
      blob,
      ...(fakeData ? { data: fakeData } : {}),
      mime: meta.mime || blob.type || 'image/webp',
      width: meta.width,
      height: meta.height,
      bytes: meta.bytes ?? blob.size,
      originalName: meta.originalName,
      createdAt: new Date().toISOString(),
    };

    const tx = db.transaction([STORE_MEDIA], 'readwrite');
    tx.objectStore(STORE_MEDIA).put(record);
    await transactionDone(tx);

    this.evictCachedMediaRef(ref);

    return ref;
  }

  async getMediaBlob(ref: MediaRef): Promise<StoredMediaRecord | null> {
    const id = extractIdbKey(ref);
    if (!id) {
      return null;
    }

    const db = await this.ensureDb();
    const tx = db.transaction([STORE_MEDIA], 'readonly');
    const record = await requestToPromise<InternalMediaRecord | undefined>(
      tx.objectStore(STORE_MEDIA).get(id)
    );
    await transactionDone(tx);
    return record ? normalizeMediaRecord(record) : null;
  }

  async deleteMediaBlob(ref: MediaRef): Promise<void> {
    const id = extractIdbKey(ref);
    if (!id) {
      return;
    }

    this.evictCachedMediaRef(ref);

    const db = await this.ensureDb();
    const tx = db.transaction([STORE_MEDIA], 'readwrite');
    tx.objectStore(STORE_MEDIA).delete(id);
    await transactionDone(tx);

    this.evictCachedMediaRef(ref);
  }

  async resolveMediaUrl(ref: MediaRef): Promise<string> {
    if (!ref) {
      return '';
    }
    if (ref.startsWith('preset:')) {
      return resolvePresetPath(ref);
    }
    if (
      ref.startsWith('data:') ||
      ref.startsWith('http://') ||
      ref.startsWith('https://') ||
      ref.startsWith('blob:') ||
      ref.startsWith('/')
    ) {
      return ref;
    }

    const id = extractIdbKey(ref);
    if (!id) {
      return ref;
    }

    const existing = this.blobUrlCache.get(ref);
    if (existing) {
      existing.refCount += 1;
      return existing.url;
    }

    const startStorageEpoch = this.storageEpoch;
    const startMediaEpoch = this.mediaVersion.get(ref) ?? 0;

    const inFlight = this.inFlightUrlPromises.get(ref);
    if (inFlight) {
      const url = await inFlight;
      if (
        this.storageEpoch !== startStorageEpoch ||
        (this.mediaVersion.get(ref) ?? 0) !== startMediaEpoch
      ) {
        return '';
      }
      const entry = this.blobUrlCache.get(ref);
      if (entry) {
        entry.refCount += 1;
      }
      return url;
    }

    const loadPromise = (async () => {
      const record = await this.getMediaBlob(ref);
      if (!record) {
        return '';
      }
      if (
        this.storageEpoch !== startStorageEpoch ||
        (this.mediaVersion.get(ref) ?? 0) !== startMediaEpoch
      ) {
        return '';
      }
      if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        const dataUrl = await blobToDataUrl(record.blob, record.mime);
        if (
          this.storageEpoch !== startStorageEpoch ||
          (this.mediaVersion.get(ref) ?? 0) !== startMediaEpoch
        ) {
          return '';
        }
        return dataUrl;
      }
      const url = URL.createObjectURL(record.blob);
      if (
        this.storageEpoch !== startStorageEpoch ||
        (this.mediaVersion.get(ref) ?? 0) !== startMediaEpoch
      ) {
        if (typeof URL.revokeObjectURL === 'function') {
          URL.revokeObjectURL(url);
        }
        return '';
      }
      this.blobUrlCache.set(ref, { url, refCount: 1 });
      return url;
    })();

    this.inFlightUrlPromises.set(ref, loadPromise);
    try {
      return await loadPromise;
    } finally {
      if (this.inFlightUrlPromises.get(ref) === loadPromise) {
        this.inFlightUrlPromises.delete(ref);
      }
    }
  }

  releaseMediaUrl(ref: MediaRef): void {
    if (!ref.startsWith('idb:')) {
      return;
    }
    const existing = this.blobUrlCache.get(ref);
    if (!existing) {
      return;
    }
    existing.refCount -= 1;
    if (existing.refCount <= 0) {
      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(existing.url);
      }
      this.blobUrlCache.delete(ref);
    }
  }

  async appendVisitorLog(log: VisitorLog): Promise<void> {
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_LOGS], 'readwrite');
    tx.objectStore(STORE_LOGS).put(cloneJson(log));
    await transactionDone(tx);
  }

  async getVisitorLogs(): Promise<VisitorLog[]> {
    const db = await this.ensureDb();
    const tx = db.transaction([STORE_LOGS], 'readonly');
    const logs = await requestToPromise<VisitorLog[]>(tx.objectStore(STORE_LOGS).getAll());
    await transactionDone(tx);
    return logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }

  async exportBackupJson(): Promise<string> {
    const db = await this.ensureDb();
    const tx = db.transaction(
      [STORE_KV, STORE_WORKS, STORE_COMPARE, STORE_MEDIA, STORE_LOGS],
      'readonly'
    );

    const [kvConfig, portfolioWorks, comparePairs, mediaRecords, visitorLogs] =
      await Promise.all([
        requestToPromise<KvRecord<SiteConfig> | undefined>(
          tx.objectStore(STORE_KV).get(KEY_SITE_CONFIG)
        ),
        requestToPromise<PortfolioWork[]>(tx.objectStore(STORE_WORKS).getAll()),
        requestToPromise<ComparePair[]>(tx.objectStore(STORE_COMPARE).getAll()),
        requestToPromise<InternalMediaRecord[]>(tx.objectStore(STORE_MEDIA).getAll()),
        requestToPromise<VisitorLog[]>(tx.objectStore(STORE_LOGS).getAll()),
      ]);

    await transactionDone(tx);

    const mediaBlobs = await Promise.all(
      mediaRecords.map(async (rawRecord) => {
        const record = normalizeMediaRecord(rawRecord);
        return {
          id: record.id,
          meta: {
            mime: record.mime,
            width: record.width,
            height: record.height,
            bytes: record.bytes,
            originalName: record.originalName,
          },
          dataUrl: await blobToDataUrl(record.blob, record.mime),
        };
      })
    );

    const envelope: BackupEnvelope = {
      app: 'ultimate-wedding-atelier',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      siteConfig: mergeSiteConfig(kvConfig?.value),
      portfolioWorks,
      comparePairs,
      visitorLogs,
      mediaBlobs,
    };

    return JSON.stringify(envelope, null, 2);
  }

  async importBackupJson(json: string): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error('Invalid backup JSON syntax');
    }

    if (!isPlainObject(parsed)) {
      throw new Error('Backup payload must be a JSON object');
    }

    const env = parsed as Partial<BackupEnvelope>;
    if (env.app !== 'ultimate-wedding-atelier') {
      throw new Error('Backup app identifier mismatch');
    }
    if (env.schemaVersion !== 1) {
      throw new Error(`Unsupported backup schemaVersion: ${String(env.schemaVersion)}`);
    }
    if (
      !isPlainObject(env.siteConfig) ||
      !Array.isArray(env.portfolioWorks) ||
      !Array.isArray(env.comparePairs) ||
      !Array.isArray(env.visitorLogs) ||
      !Array.isArray(env.mediaBlobs)
    ) {
      throw new Error('Backup envelope is missing required collections');
    }

    // Validate every record in every collection before opening IndexedDB readwrite transaction
    const validatedWorks: PortfolioWork[] = env.portfolioWorks.map((work, index) => {
      validateRecordWithId(work, 'portfolioWorks', index);
      return cloneJson(work as PortfolioWork);
    });
    const validatedPairs: ComparePair[] = env.comparePairs.map((pair, index) => {
      validateRecordWithId(pair, 'comparePairs', index);
      return cloneJson(pair as ComparePair);
    });
    const validatedLogs: VisitorLog[] = env.visitorLogs.map((log, index) => {
      validateRecordWithId(log, 'visitorLogs', index);
      return cloneJson(log as VisitorLog);
    });

    // Decode all media blobs before touching IndexedDB
    const fakeIdb = isFakeIndexedDb();
    const decodedMedia: InternalMediaRecord[] = env.mediaBlobs.map((item, index) => {
      if (
        !isPlainObject(item) ||
        typeof item.id !== 'string' ||
        item.id.trim().length === 0 ||
        typeof item.dataUrl !== 'string'
      ) {
        throw new Error(`Invalid mediaBlobs[${index}] entry in backup`);
      }
      const meta = isPlainObject(item.meta) ? (item.meta as unknown as MediaMeta) : undefined;
      const fallbackMime = meta?.mime || 'image/webp';
      const { blob, bytes, mime } = dataUrlToBytesAndBlob(item.dataUrl, fallbackMime);
      return {
        id: item.id,
        blob,
        ...(fakeIdb ? { data: bytes } : {}),
        mime,
        width: meta?.width,
        height: meta?.height,
        bytes: meta?.bytes ?? bytes.length,
        originalName: meta?.originalName,
        createdAt: new Date().toISOString(),
      };
    });

    const mergedConfig = mergeSiteConfig(env.siteConfig as Partial<SiteConfig>);
    const db = await this.ensureDb();

    const tx = db.transaction(
      [STORE_KV, STORE_WORKS, STORE_COMPARE, STORE_MEDIA, STORE_LOGS],
      'readwrite'
    );

    try {
      const kvStore = tx.objectStore(STORE_KV);
      const worksStore = tx.objectStore(STORE_WORKS);
      const compareStore = tx.objectStore(STORE_COMPARE);
      const mediaStore = tx.objectStore(STORE_MEDIA);
      const logsStore = tx.objectStore(STORE_LOGS);

      kvStore.clear();
      worksStore.clear();
      compareStore.clear();
      mediaStore.clear();
      logsStore.clear();

      kvStore.put({ key: KEY_SITE_CONFIG, value: mergedConfig });
      kvStore.put({ key: KEY_META_INITIALIZED, seededAt: new Date().toISOString() });

      for (const work of validatedWorks) {
        worksStore.put(work);
      }
      for (const pair of validatedPairs) {
        compareStore.put(pair);
      }
      for (const media of decodedMedia) {
        mediaStore.put(media);
      }
      for (const log of validatedLogs) {
        logsStore.put(log);
      }
    } catch (err) {
      try {
        tx.abort();
      } catch {
        // Ignore if transaction already aborted/finished
      }
      throw err;
    }

    await transactionDone(tx);
    this.storageEpoch += 1;
    this.inFlightUrlPromises.clear();
    this.revokeAllCachedUrls();
  }

  async resetAllToDefaults(): Promise<void> {
    const db = await this.ensureDb();
    this.storageEpoch += 1;
    this.inFlightUrlPromises.clear();
    this.revokeAllCachedUrls();

    const tx = db.transaction(
      [STORE_KV, STORE_WORKS, STORE_COMPARE, STORE_MEDIA, STORE_LOGS],
      'readwrite'
    );

    const kvStore = tx.objectStore(STORE_KV);
    const worksStore = tx.objectStore(STORE_WORKS);
    const compareStore = tx.objectStore(STORE_COMPARE);
    const mediaStore = tx.objectStore(STORE_MEDIA);
    const logsStore = tx.objectStore(STORE_LOGS);

    kvStore.clear();
    worksStore.clear();
    compareStore.clear();
    mediaStore.clear();
    logsStore.clear();

    kvStore.put({
      key: KEY_SITE_CONFIG,
      value: cloneJson(DEFAULT_SITE_CONFIG),
    });
    for (const work of PRESET_PORTFOLIO_WORKS) {
      worksStore.put(cloneJson(work));
    }
    for (const pair of PRESET_COMPARE_PAIRS) {
      compareStore.put(cloneJson(pair));
    }
    kvStore.put({
      key: KEY_META_INITIALIZED,
      seededAt: new Date().toISOString(),
    });

    await transactionDone(tx);
  }

  private revokeAllCachedUrls(): void {
    if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      for (const entry of this.blobUrlCache.values()) {
        URL.revokeObjectURL(entry.url);
      }
    }
    this.blobUrlCache.clear();
  }
}

export const indexedDbAdapter = new IndexedDbAdapter();
