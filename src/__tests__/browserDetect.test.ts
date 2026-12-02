import { describe, expect, it } from 'vitest';
import { detectInAppBrowser } from '../utils/browserDetect';

describe('detectInAppBrowser', () => {
  it('detects WhatsApp, Instagram, XiaoHongShu, WeChat, Facebook, TikTok, and LINE UAs', () => {
    const wa = detectInAppBrowser(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 WhatsApp/2.24.1'
    );
    expect(wa.isInApp).toBe(true);
    expect(wa.kind).toBe('whatsapp');
    expect(wa.recommendedBrowser).toBe('Safari');

    const ig = detectInAppBrowser(
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Instagram 312.0.0.34.111'
    );
    expect(ig.isInApp).toBe(true);
    expect(ig.kind).toBe('instagram');
    expect(ig.recommendedBrowser).toBe('Chrome');

    const xhs = detectInAppBrowser(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) discover/8.12 xhslink'
    );
    expect(xhs.isInApp).toBe(true);
    expect(xhs.kind).toBe('xiaohongshu');

    const wechat = detectInAppBrowser(
      'Mozilla/5.0 (Linux; Android 13) MicroMessenger/8.0.44 NetType/WIFI'
    );
    expect(wechat.isInApp).toBe(true);
    expect(wechat.kind).toBe('wechat');

    const fb = detectInAppBrowser('Mozilla/5.0 (iPhone) FBAN/FBIOS;FBAV/440.0');
    expect(fb.isInApp).toBe(true);
    expect(fb.kind).toBe('facebook');

    const tiktok = detectInAppBrowser('Mozilla/5.0 (Linux; Android 13) BytedanceWebview/d8a21c6');
    expect(tiktok.isInApp).toBe(true);
    expect(tiktok.kind).toBe('tiktok');

    const line = detectInAppBrowser('Mozilla/5.0 (iPhone) Line/14.2.0');
    expect(line.isInApp).toBe(true);
    expect(line.kind).toBe('line');
  });

  it('identifies standard Safari and Chrome browsers without false positives', () => {
    const safari = detectInAppBrowser(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'
    );
    expect(safari.isInApp).toBe(false);
    expect(safari.kind).toBeNull();
    expect(safari.recommendedBrowser).toBe('Safari');

    const chrome = detectInAppBrowser(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
    );
    expect(chrome.isInApp).toBe(false);
    expect(chrome.kind).toBeNull();
    expect(chrome.recommendedBrowser).toBe('Chrome');
  });

  it('handles empty UA strings safely', () => {
    const empty = detectInAppBrowser('');
    expect(empty.isInApp).toBe(false);
    expect(empty.kind).toBeNull();
    expect(empty.recommendedBrowser).toBe('Chrome');
  });
});
