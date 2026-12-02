import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IndexedDbAdapter } from '../storage/IndexedDbAdapter';
import { SupabaseAdapterStub } from '../storage/SupabaseAdapterStub';

function deleteDb(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

describe('IndexedDbAdapter', () => {
  const openedAdapters: IndexedDbAdapter[] = [];
  const createAdapter = () => {
    const adapter = new IndexedDbAdapter();
    openedAdapters.push(adapter);
    return adapter;
  };

  beforeEach(async () => {
    await deleteDb('ultimate_wedding_atelier_db');
  });

  afterEach(() => {
    while (openedAdapters.length > 0) {
      openedAdapters.pop()?.close();
    }
  });

  it('seeds 52 works, 2 compare pairs, and default config once, and respects empty state after deletions', async () => {
    const adapter = createAdapter();
    await adapter.init();

    const works = await adapter.getPortfolioWorks();
    const pairs = await adapter.getComparePairs();
    const config = await adapter.getSiteConfig();

    expect(works).toHaveLength(52);
    expect(pairs).toHaveLength(2);
    expect(config.authConfig.googleClientId).toContain('68734888992-');

    // Delete all works and verify re-init does NOT resurrect presets
    for (const work of works) {
      await adapter.deletePortfolioWork(work.id);
    }
    expect(await adapter.getPortfolioWorks()).toHaveLength(0);

    adapter.close();
    const secondAdapter = createAdapter();
    await secondAdapter.init();
    expect(await secondAdapter.getPortfolioWorks()).toHaveLength(0);
  });

  it('manages ref-counted ObjectURLs and resolves preset paths', async () => {
    const adapter = createAdapter();
    await adapter.init();

    expect(await adapter.resolveMediaUrl('preset:/assets/portfolio/work-01.webp')).toBe(
      '/assets/portfolio/work-01.webp'
    );

    const origCreateObjectUrl = URL.createObjectURL;
    const origRevokeObjectUrl = URL.revokeObjectURL;
    const createMock = vi.fn().mockReturnValue('blob:mock-object-url-1');
    const revokeMock = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createMock, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeMock, configurable: true });

    try {
      const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/webp' });
      const ref = await adapter.putMediaBlob(blob, {
        mime: 'image/webp',
        bytes: 4,
        width: 100,
        height: 100,
        originalName: 'test.webp',
      });

      expect(ref.startsWith('idb:')).toBe(true);

      const url1 = await adapter.resolveMediaUrl(ref);
      const url2 = await adapter.resolveMediaUrl(ref);
      expect(url1).toBe('blob:mock-object-url-1');
      expect(url2).toBe('blob:mock-object-url-1');
      expect(createMock).toHaveBeenCalledTimes(1);

      // First release decrements refCount from 2 -> 1 (does not revoke yet)
      adapter.releaseMediaUrl(ref);
      expect(revokeMock).not.toHaveBeenCalled();

      // Second release decrements refCount from 1 -> 0 and revokes
      adapter.releaseMediaUrl(ref);
      expect(revokeMock).toHaveBeenCalledWith('blob:mock-object-url-1');
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        value: origCreateObjectUrl,
        configurable: true,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        value: origRevokeObjectUrl,
        configurable: true,
      });
    }
  });

  it('round-trips full backup JSON including binary media blobs and rejects corrupted envelopes', async () => {
    const adapter = createAdapter();
    await adapter.init();

    const sampleBytes = new Uint8Array([82, 73, 70, 70, 12, 34, 56, 78]);
    const mediaRef = await adapter.putMediaBlob(
      new Blob([sampleBytes], { type: 'image/webp' }),
      { mime: 'image/webp', bytes: sampleBytes.length, width: 640, height: 480, originalName: 'custom.webp' },
      'custom-media-1'
    );

    await adapter.upsertPortfolioWorks([
      {
        id: 'custom-work-1',
        title: { 'zh-CN': '测试作品', en: 'Custom Work' },
        originalFilename: 'custom.webp',
        category: '背景',
        colors: ['白色'],
        widthFt: 20,
        heightFt: 10,
        venue: 'Sutera Pekin',
        specialTags: [],
        imageRef: mediaRef,
        createdAt: '2026-12-02T00:00:00.000Z',
      },
    ]);

    const config = await adapter.getSiteConfig();
    config.texts['brand.name']['zh-CN'] = 'CUSTOM ATELIER NAME';
    await adapter.saveSiteConfig(config);

    const backupJson = await adapter.exportBackupJson();

    // Reset DB completely to defaults
    await adapter.resetAllToDefaults();
    expect(await adapter.getPortfolioWorks()).toHaveLength(52);
    expect((await adapter.getSiteConfig()).texts['brand.name']['zh-CN']).toBe(
      'ULTIMATE WEDDING ATELIER'
    );

    // Invalid JSON / wrong schemaVersion should reject without corrupting DB
    await expect(adapter.importBackupJson('{invalid')).rejects.toThrow();
    await expect(
      adapter.importBackupJson(JSON.stringify({ app: 'ultimate-wedding-atelier', schemaVersion: 99 }))
    ).rejects.toThrow();
    expect(await adapter.getPortfolioWorks()).toHaveLength(52);

    // Import valid backup and verify binary blob & custom config restored
    await adapter.importBackupJson(backupJson);
    const restoredWorks = await adapter.getPortfolioWorks();
    expect(restoredWorks).toHaveLength(53);
    expect((await adapter.getSiteConfig()).texts['brand.name']['zh-CN']).toBe(
      'CUSTOM ATELIER NAME'
    );

    const restoredBlobRecord = await adapter.getMediaBlob(mediaRef);
    expect(restoredBlobRecord).not.toBeNull();
    const restoredBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      if (typeof restoredBlobRecord!.blob.arrayBuffer === 'function') {
        restoredBlobRecord!.blob.arrayBuffer().then(resolve, reject);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(restoredBlobRecord!.blob);
    });
    const restoredBytes = new Uint8Array(restoredBuffer);
    expect(Array.from(restoredBytes)).toEqual(Array.from(sampleBytes));
  });

  it('preserves all pre-existing IDB records when importBackupJson receives malformed records', async () => {
    const adapter = createAdapter();
    await adapter.init();

    const sampleBytes = new Uint8Array([10, 20, 30, 40]);
    const mediaRef = await adapter.putMediaBlob(
      new Blob([sampleBytes], { type: 'image/webp' }),
      { mime: 'image/webp', bytes: 4, originalName: 'existing.webp' },
      'existing-media-1'
    );
    await adapter.appendVisitorLog({
      id: 'existing-log-1',
      name: 'Alice',
      email: 'alice@gmail.com',
      source: 'manual',
      inAppBrowser: null,
      action: 'unlock',
      quote: 'RM 6,800',
      timestamp: '2026-12-02T01:00:00.000Z',
      syncedToSheets: true,
    });
    const config = await adapter.getSiteConfig();
    config.texts['brand.name']['zh-CN'] = 'PRESERVED ATELIER';
    await adapter.saveSiteConfig(config);

    const validEnvelope = JSON.parse(await adapter.exportBackupJson());

    const malformedPayloads = [
      { ...validEnvelope, siteConfig: null },
      { ...validEnvelope, portfolioWorks: [{ title: 'no id!' }] },
      { ...validEnvelope, portfolioWorks: [null] },
      { ...validEnvelope, comparePairs: [{ title: 'missing id' }] },
      { ...validEnvelope, visitorLogs: [{ id: '   ' }] },
      { ...validEnvelope, mediaBlobs: [{ id: '', dataUrl: 'data:image/webp;base64,AQID' }] },
    ];

    for (const payload of malformedPayloads) {
      await expect(adapter.importBackupJson(JSON.stringify(payload))).rejects.toThrow();

      // Verify ALL 5 stores remain intact
      expect((await adapter.getSiteConfig()).texts['brand.name']['zh-CN']).toBe(
        'PRESERVED ATELIER'
      );
      expect(await adapter.getPortfolioWorks()).toHaveLength(52);
      expect(await adapter.getComparePairs()).toHaveLength(2);
      expect(await adapter.getVisitorLogs()).toHaveLength(1);
      expect(await adapter.getMediaBlob(mediaRef)).not.toBeNull();
    }
  });

  it('accepts DataURLs with media-type parameters (e.g. ;charset=utf-8) in importBackupJson', async () => {
    const adapter = createAdapter();
    await adapter.init();

    const env = JSON.parse(await adapter.exportBackupJson());
    env.mediaBlobs.push({
      id: 'charset-blob',
      meta: { mime: 'image/webp', bytes: 3 },
      dataUrl: 'data:image/webp;charset=utf-8;base64,AQID',
    });

    await adapter.importBackupJson(JSON.stringify(env));
    const record = await adapter.getMediaBlob('idb:charset-blob');
    expect(record).not.toBeNull();
    expect(record?.mime).toBe('image/webp');
  });

  it('guards resolveMediaUrl against concurrent deleteMediaBlob without caching orphaned ObjectURLs', async () => {
    const adapter = createAdapter();
    await adapter.init();

    const origCreateObjectUrl = URL.createObjectURL;
    const origRevokeObjectUrl = URL.revokeObjectURL;
    const createMock = vi.fn().mockReturnValue('blob:orphan-check');
    const revokeMock = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createMock, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeMock, configurable: true });

    try {
      const ref = await adapter.putMediaBlob(
        new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' }),
        { mime: 'image/webp', bytes: 3 },
        'race-media-1'
      );

      let releaseRead!: () => void;
      const readGate = new Promise<void>((resolve) => {
        releaseRead = resolve;
      });
      const origGetMediaBlob = adapter.getMediaBlob.bind(adapter);
      const getSpy = vi.spyOn(adapter, 'getMediaBlob').mockImplementation(async (r) => {
        const res = await origGetMediaBlob(r);
        await readGate;
        return res;
      });

      const resolvePromise = adapter.resolveMediaUrl(ref);
      // Wait a tick so getMediaBlob has fetched record and is waiting on readGate
      await Promise.resolve();
      await adapter.deleteMediaBlob(ref);
      releaseRead();

      const resolvedUrl = await resolvePromise;
      expect(resolvedUrl).toBe('');
      expect(createMock).not.toHaveBeenCalled();

      getSpy.mockRestore();
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        value: origCreateObjectUrl,
        configurable: true,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        value: origRevokeObjectUrl,
        configurable: true,
      });
    }
  });

  it('evicts stale ObjectURLs cached mid-overwrite in putMediaBlob and serves new v2 bytes', async () => {
    const adapter = createAdapter();
    await adapter.init();

    const readBlobBytes = async (blob: Blob): Promise<number[]> => {
      const buf =
        typeof blob.arrayBuffer === 'function'
          ? await blob.arrayBuffer()
          : await new Promise<ArrayBuffer>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as ArrayBuffer);
              reader.onerror = () => reject(reader.error);
              reader.readAsArrayBuffer(blob);
            });
      return Array.from(new Uint8Array(buf));
    };

    const origCreateObjectUrl = URL.createObjectURL;
    const origRevokeObjectUrl = URL.revokeObjectURL;
    const capturedBlobs: Array<{ url: string; pendingBytes: Promise<number[]> }> = [];
    let counter = 0;
    const createMock = vi.fn().mockImplementation((blob: Blob) => {
      counter += 1;
      const url = `blob:overwrite-check-${counter}`;
      capturedBlobs.push({ url, pendingBytes: readBlobBytes(blob) });
      return url;
    });
    const revokeMock = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createMock, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeMock, configurable: true });

    try {
      const v1Bytes = new Uint8Array([11, 22, 33]);
      const v2Bytes = new Uint8Array([44, 55, 66, 77]);

      const ref = await adapter.putMediaBlob(
        new Blob([v1Bytes], { type: 'image/webp' }),
        { mime: 'image/webp', bytes: v1Bytes.length },
        'race-overwrite-1'
      );

      // Pause v2 putMediaBlob before IDB write commits so a concurrent resolveMediaUrl reads & caches v1
      const v2Blob = new Blob([v2Bytes], { type: 'image/webp' });
      const origArrayBuffer =
        typeof v2Blob.arrayBuffer === 'function' ? v2Blob.arrayBuffer.bind(v2Blob) : null;
      let releaseV2Read!: () => void;
      const v2Gate = new Promise<void>((resolve) => {
        releaseV2Read = resolve;
      });
      let v2ReadStarted!: () => void;
      const v2StartedPromise = new Promise<void>((resolve) => {
        v2ReadStarted = resolve;
      });
      Object.defineProperty(v2Blob, 'arrayBuffer', {
        value: async () => {
          v2ReadStarted();
          await v2Gate;
          return origArrayBuffer
            ? origArrayBuffer()
            : v2Bytes.buffer.slice(v2Bytes.byteOffset, v2Bytes.byteOffset + v2Bytes.byteLength);
        },
        configurable: true,
      });

      const putPromise = adapter.putMediaBlob(
        v2Blob,
        { mime: 'image/webp', bytes: v2Bytes.length },
        'race-overwrite-1'
      );
      await v2StartedPromise;

      // Concurrent resolveMediaUrl reads v1 before v2 commits and caches it
      const urlDuringPut = await adapter.resolveMediaUrl(ref);
      expect(urlDuringPut).toBe('blob:overwrite-check-1');

      releaseV2Read();
      await putPromise;

      // Post-put resolveMediaUrl must NOT return stale v1 URL; it must revoke v1 and resolve v2
      expect(revokeMock).toHaveBeenCalledWith('blob:overwrite-check-1');
      const urlAfterPut = await adapter.resolveMediaUrl(ref);
      expect(urlAfterPut).toBe('blob:overwrite-check-2');

      expect(await capturedBlobs[0]?.pendingBytes).toEqual([11, 22, 33]);
      expect(await capturedBlobs[1]?.pendingBytes).toEqual([44, 55, 66, 77]);
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        value: origCreateObjectUrl,
        configurable: true,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        value: origRevokeObjectUrl,
        configurable: true,
      });
    }
  });
});

describe('SupabaseAdapterStub', () => {
  it('exposes supabase mode and throws descriptive boundary errors', async () => {
    const stub = new SupabaseAdapterStub({
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'anon-key',
    });
    expect(stub.mode).toBe('supabase');
    await expect(stub.init()).rejects.toThrow('[SupabaseAdapterStub] Not yet connected');
    await expect(stub.getSiteConfig()).rejects.toThrow('table site_config');
    await expect(stub.getPortfolioWorks()).rejects.toThrow('table portfolio_works');
  });
});
