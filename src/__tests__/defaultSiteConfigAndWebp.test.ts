import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';
import { PRESET_COMPARE_PAIRS } from '../data/presetComparePairs';
import { PRESET_PORTFOLIO_WORKS } from '../data/presetPortfolio';
import { convertImageToWebp } from '../utils/webpConverter';

const EMOJI_REGEX = /\p{Emoji_Presentation}/u;

describe('DEFAULT_SITE_CONFIG & preset manifests', () => {
  it('inherits verbatim V7 authConfig, 19 RM add-ons, A/C/D packages, and JB presets', () => {
    expect(DEFAULT_SITE_CONFIG.authConfig.googleClientId).toBe(
      '68734888992-kkuavt164shonlj06gkke56oepa3jvu8.apps.googleusercontent.com'
    );
    expect(DEFAULT_SITE_CONFIG.authConfig.sheetsWebhookUrl).toBe(
      'https://script.google.com/macros/s/AKfycbwWm28jTtzSrMmbEgEMwwbIu6C53ROzQjCgTpc9AsQ3p5ezUwhsEpuLIZPbtXClUs_aAw/exec'
    );

    expect(DEFAULT_SITE_CONFIG.addons).toHaveLength(19);
    expect(DEFAULT_SITE_CONFIG.packages.map((p) => `${p.id}:${p.priceRm}`)).toEqual([
      'A:6800',
      'C:12800',
      'D:18800',
    ]);
    expect(DEFAULT_SITE_CONFIG.packages[1].upgradeNewItems).toEqual(['walkway']);
    expect(DEFAULT_SITE_CONFIG.packages[2].upgradeNewItems).toEqual(['walkway', 'roundStage']);
    expect(DEFAULT_SITE_CONFIG.carpetConfig.lengths).toEqual([40, 60, 80, 100, 120]);
    expect(DEFAULT_SITE_CONFIG.brandContact.coordinates).toBe('1.4927° N / 103.7414° E');
    expect(DEFAULT_SITE_CONFIG.salesAdvisors[0].whatsappNumber).toBe('60183804928');
  });

  it('references only valid preset portfolio images in sharedPackageItems', () => {
    expect(PRESET_PORTFOLIO_WORKS).toHaveLength(52);
    expect(PRESET_COMPARE_PAIRS).toHaveLength(2);

    const validRefs = new Set(PRESET_PORTFOLIO_WORKS.map((w) => w.imageRef));
    for (const item of Object.values(DEFAULT_SITE_CONFIG.sharedPackageItems)) {
      expect(item.images.length).toBeGreaterThanOrEqual(3);
      for (const ref of item.images) {
        expect(validRefs.has(ref)).toBe(true);
      }
    }
  });

  it('preserves exact V7 add-on item specifications in notes', () => {
    const byId = new Map(DEFAULT_SITE_CONFIG.addons.map((a) => [a.id, a]));
    expect(byId.get('addon-walkway-c')?.note['zh-CN']).toBe(
      '地花款 20粒+灯饰 6个 / 白柱款 8个+灯饰 6个 / 铁艺款 8个+灯饰 6个'
    );
    expect(byId.get('addon-walkway-d')?.note['zh-CN']).toBe('地花款 22粒 + 灯饰 8个');
    expect(byId.get('addon-walkway-led')?.note['zh-CN']).toContain('苹果树灯 / 烟花灯');
    expect(byId.get('addon-stage-two-layer')?.note['zh-CN']).toContain(
      '8ft圆台(高10cm) + 10ft×10ft方形台(高7cm)'
    );
    expect(byId.get('addon-carpet-no-wood')?.note['zh-CN']).toContain('宽 3ft 或 6ft');
    expect(byId.get('addon-carpet-with-wood')?.note['zh-CN']).toContain('宽 4ft 或 8ft');
    expect(byId.get('addon-memory-vinyl')?.note['zh-CN']).toContain('胶片会旋转（不播放音乐）');
    expect(byId.get('addon-backdrop-ref')?.note['zh-CN']).toContain(
      '8x12(2-8人) / 9x16(2-12人) / 9x20(2-16人)'
    );
  });

  it('contains zero emojis anywhere in default texts and configuration', () => {
    const serialized = JSON.stringify(DEFAULT_SITE_CONFIG);
    expect(EMOJI_REGEX.test(serialized)).toBe(false);
    expect(serialized).not.toContain('\uFE0F');
    expect(serialized).not.toContain('#000000');
  });
});

describe('convertImageToWebp', () => {
  it('throws a clear error when browser canvas APIs are unavailable', async () => {
    const originalDoc = globalThis.document;
    const originalOffscreen = globalThis.OffscreenCanvas;

    Object.defineProperty(globalThis, 'document', { value: undefined, configurable: true });
    Object.defineProperty(globalThis, 'OffscreenCanvas', { value: undefined, configurable: true });

    try {
      await expect(
        convertImageToWebp(new Blob([new Uint8Array([1, 2])], { type: 'image/png' }))
      ).rejects.toThrow('WebP conversion requires a browser canvas environment');
    } finally {
      Object.defineProperty(globalThis, 'document', { value: originalDoc, configurable: true });
      Object.defineProperty(globalThis, 'OffscreenCanvas', {
        value: originalOffscreen,
        configurable: true,
      });
    }
  });

  it('scales down images exceeding maxEdge while preserving aspect ratio via mocked canvas', async () => {
    const closeSpy = vi.fn();
    const originalCreateBitmap = globalThis.createImageBitmap;
    globalThis.createImageBitmap = vi.fn().mockResolvedValue({
      width: 3840,
      height: 2560,
      close: closeSpy,
    });

    const drawImageSpy = vi.fn();
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue({
        imageSmoothingEnabled: false,
        imageSmoothingQuality: 'low',
        drawImage: drawImageSpy,
      }),
      toBlob: vi.fn((cb: BlobCallback) => {
        cb(new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' }));
      }),
    };

    const createElementSpy = vi
      .spyOn(document, 'createElement')
      .mockReturnValue(mockCanvas as unknown as HTMLCanvasElement);

    try {
      const result = await convertImageToWebp(
        new Blob([new Uint8Array(100)], { type: 'image/jpeg' }),
        { maxEdge: 1920, quality: 0.84 }
      );

      expect(result.width).toBe(1920);
      expect(result.height).toBe(1280);
      expect(result.mime).toBe('image/webp');
      expect(result.convertedBytes).toBe(3);
      expect(drawImageSpy).toHaveBeenCalledTimes(1);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    } finally {
      createElementSpy.mockRestore();
      globalThis.createImageBitmap = originalCreateBitmap;
    }
  });
});
