import type { InquiryItem, Lang } from '../types/atelier';

const TYPE_LABELS: Record<InquiryItem['type'], { 'zh-CN': string; en: string }> = {
  package: { 'zh-CN': '婚礼配套', en: 'Wedding Package' },
  addon: { 'zh-CN': '附加项目', en: 'Add-on' },
  fx: { 'zh-CN': '现场特效', en: 'Special FX' },
  instant_print: { 'zh-CN': 'Instant Print', en: 'Instant Print' },
  carpet: { 'zh-CN': '地毯估算', en: 'Carpet Estimate' },
  portfolio_ref: { 'zh-CN': '参考案例', en: 'Portfolio Ref' },
};

export function normalizeWhatsappDigits(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  digits = digits.replace(/^00+/, '');
  if (!digits) {
    return '';
  }
  if (/^600(\d{8,10})$/.test(digits)) {
    return digits.replace(/^600(\d{8,10})$/, '60$1');
  }
  if (/^0(\d{8,10})$/.test(digits)) {
    return `60${digits.slice(1)}`;
  }
  return digits;
}

export function formatRm(amount: number): string {
  const formatted = Number.isInteger(amount)
    ? amount.toLocaleString('en-MY')
    : amount.toLocaleString('en-MY', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `RM ${formatted}`;
}

export function formatInquiryMessage(
  items: InquiryItem[],
  lang: Lang,
  options?: {
    customerName?: string;
    eventDate?: string;
    venue?: string;
  }
): string {
  const isZh = lang === 'zh-CN';
  const lines: string[] = [];

  lines.push(
    isZh
      ? '您好 Ultimate Wedding Atelier，我希望咨询以下婚礼布置清单：'
      : 'Hello Ultimate Wedding Atelier, I would like to inquire about the following wedding styling items:'
  );

  if (options?.customerName || options?.eventDate || options?.venue) {
    lines.push('');
    if (options.customerName) {
      lines.push(isZh ? `新人称呼: ${options.customerName}` : `Name: ${options.customerName}`);
    }
    if (options.eventDate) {
      lines.push(isZh ? `婚礼日期: ${options.eventDate}` : `Event Date: ${options.eventDate}`);
    }
    if (options.venue) {
      lines.push(isZh ? `宴会场地: ${options.venue}` : `Venue: ${options.venue}`);
    }
  }

  lines.push('');

  if (items.length === 0) {
    lines.push(isZh ? '（暂未选择具体项目，希望与顾问沟通定制方案）' : '(No items selected yet; looking for a tailored consultation)');
    return lines.join('\n');
  }

  let pricedSubtotal = 0;
  let hasUnpricedItem = false;

  items.forEach((item, index) => {
    const typeLabel = TYPE_LABELS[item.type][lang];
    const qty = Math.max(1, item.quantity);
    lines.push(`${index + 1}. [${typeLabel}] ${item.title} x ${qty} — ${item.priceText}`);
    if (item.detail.trim()) {
      lines.push(`   ${item.detail.trim()}`);
    }
    if (typeof item.numericRm === 'number' && Number.isFinite(item.numericRm)) {
      pricedSubtotal += item.numericRm * qty;
    } else {
      hasUnpricedItem = true;
    }
  });

  lines.push('');
  lines.push(
    isZh
      ? `已计价项目小计: ${formatRm(pricedSubtotal)}`
      : `Priced Items Subtotal: ${formatRm(pricedSubtotal)}`
  );

  if (hasUnpricedItem) {
    lines.push(
      isZh
        ? '备注: 清单内含需顾问按场地档期单独报价项目（需询价）。'
        : 'Note: Some selected items are quoted upon request based on venue and schedule.'
    );
  }

  lines.push('');
  lines.push(
    isZh
      ? '期待您的档期与方案建议，谢谢！'
      : 'Looking forward to your availability and styling advice. Thank you!'
  );

  return lines.join('\n');
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = normalizeWhatsappDigits(phoneNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
