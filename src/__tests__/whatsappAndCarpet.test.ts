import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSiteConfig';
import type { InquiryItem } from '../types/atelier';
import { calculateCarpetQuote } from '../utils/carpetCalculator';
import {
  buildWhatsAppUrl,
  formatInquiryMessage,
  formatRm,
  normalizeWhatsappDigits,
} from '../utils/whatsapp';

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

describe('whatsapp utilities', () => {
  it('normalizes Malaysian local and international phone numbers', () => {
    expect(normalizeWhatsappDigits('018-380 4928')).toBe('60183804928');
    expect(normalizeWhatsappDigits('+60 18-380 4928')).toBe('60183804928');
    expect(normalizeWhatsappDigits('+60 018-380 4928')).toBe('60183804928');
    expect(normalizeWhatsappDigits('0060 18-380 4928')).toBe('60183804928');
    expect(normalizeWhatsappDigits('0060 018-380 4928')).toBe('60183804928');
    expect(normalizeWhatsappDigits('60183804928')).toBe('60183804928');
  });

  it('formats RM currency cleanly', () => {
    expect(formatRm(12800)).toBe('RM 12,800');
    expect(formatRm(1.5)).toBe('RM 1.50');
  });

  it('generates clean itemized inquiry messages in zh-CN and en with zero emojis', () => {
    const items: InquiryItem[] = [
      {
        id: 'pkg-c',
        type: 'package',
        title: '配套 C · 仪式动线升级',
        detail: '含主舞台、照片墙、走道花艺与迎宾区',
        priceText: 'RM 12,800',
        numericRm: 12800,
        quantity: 1,
      },
      {
        id: 'addon-custom-arch',
        type: 'addon',
        title: '定制拱门设计',
        detail: 'Sutera Pekin 晚宴',
        priceText: '需询价',
        quantity: 1,
      },
    ];

    const msgZh = formatInquiryMessage(items, 'zh-CN', {
      customerName: '林先生 & 陈小姐',
      eventDate: '2026-10-18',
      venue: 'Sutera Pekin',
    });

    expect(msgZh).toContain('配套 C');
    expect(msgZh).toContain('RM 12,800');
    expect(msgZh).toContain('需询价');
    expect(msgZh).toContain('Sutera Pekin');
    expect(EMOJI_REGEX.test(msgZh)).toBe(false);

    const msgEn = formatInquiryMessage(items, 'en');
    expect(msgEn).toContain('Priced Items Subtotal: RM 12,800');
    expect(msgEn).toContain('quoted upon request');
    expect(EMOJI_REGEX.test(msgEn)).toBe(false);

    const url = buildWhatsAppUrl('018-3804928', msgZh);
    expect(url.startsWith('https://wa.me/60183804928?text=')).toBe(true);
  });
});

describe('calculateCarpetQuote', () => {
  it('locks 8ft with solid wood base when venue already has carpeted floor', () => {
    for (const lengthFt of DEFAULT_SITE_CONFIG.carpetConfig.lengths) {
      const quote = calculateCarpetQuote(
        { isVenueCarpetFloor: true, lengthFt, withWoodSelected: false },
        DEFAULT_SITE_CONFIG.carpetConfig
      );

      expect(quote.lockedToWood).toBe(true);
      expect(quote.effectiveWithWood).toBe(true);
      expect(quote.widthFt).toBe(8);
      expect(quote.ratePerSqft).toBe(4.0);
      expect(quote.areaSqft).toBe(lengthFt * 8);
      expect(quote.totalRm).toBe(lengthFt * 8 * 4.0);
      expect(quote.lockReason).not.toBeNull();
    }
  });

  it('allows switching between 6ft no-wood and 8ft with-wood on non-carpet floors', () => {
    const noWood = calculateCarpetQuote(
      { isVenueCarpetFloor: false, lengthFt: 60, withWoodSelected: false },
      DEFAULT_SITE_CONFIG.carpetConfig
    );
    expect(noWood.lockedToWood).toBe(false);
    expect(noWood.widthFt).toBe(6);
    expect(noWood.areaSqft).toBe(360);
    expect(noWood.totalRm).toBe(540);
    expect(noWood.lockReason).toBeNull();

    const withWood = calculateCarpetQuote(
      { isVenueCarpetFloor: false, lengthFt: 60, withWoodSelected: true },
      DEFAULT_SITE_CONFIG.carpetConfig
    );
    expect(withWood.lockedToWood).toBe(false);
    expect(withWood.widthFt).toBe(8);
    expect(withWood.areaSqft).toBe(480);
    expect(withWood.totalRm).toBe(1920);
  });
});
