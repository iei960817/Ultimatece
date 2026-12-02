import { useState } from 'react';
import { Check, Copy, MessageCircle, Minus, Plus, ShoppingBag, Trash2, UserCheck, X } from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import { buildWhatsAppUrl, formatInquiryMessage, formatRm } from '../../utils/whatsapp';
import { InlineEditable } from '../admin/InlineEditable';
import type { SalesAdvisor } from '../../types/atelier';

export interface InquiryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InquiryDrawer({ isOpen, onClose }: InquiryDrawerProps) {
  const {
    config,
    lang,
    inquiryCart,
    currentVisitor,
    removeFromInquiry,
    updateInquiryQuantity,
    clearInquiry,
    logVisitorAction,
  } = useAtelier();

  const [customerName, setCustomerName] = useState(currentVisitor?.name ?? '');
  const [eventDate, setEventDate] = useState('');
  const [venue, setVenue] = useState('');
  const [showAdvisorPicker, setShowAdvisorPicker] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) {
    return null;
  }

  const totalCount = inquiryCart.reduce((sum, item) => sum + item.quantity, 0);
  const pricedSubtotal = inquiryCart.reduce((sum, item) => {
    if (typeof item.numericRm === 'number' && Number.isFinite(item.numericRm)) {
      return sum + item.numericRm * item.quantity;
    }
    return sum;
  }, 0);
  const activeAdvisors = config.salesAdvisors.filter((a) => a.active);

  const buildMessage = () =>
    formatInquiryMessage(inquiryCart, lang, {
      customerName: (customerName || currentVisitor?.name || '').trim() || undefined,
      eventDate: eventDate.trim() || undefined,
      venue: venue.trim() || undefined,
    });

  const dispatchToAdvisor = (advisor: SalesAdvisor) => {
    const message = buildMessage();
    const url = buildWhatsAppUrl(advisor.whatsappNumber, message);
    window.open(url, '_blank', 'noopener,noreferrer');
    void logVisitorAction('whatsapp_inquiry', `${advisor.name}: ${inquiryCart.map((i) => i.title).join(', ')}`);
    setShowAdvisorPicker(false);
  };

  const handlePrimarySend = () => {
    if (activeAdvisors.length === 0) return;
    if (activeAdvisors.length === 1) {
      dispatchToAdvisor(activeAdvisors[0]);
      return;
    }
    setShowAdvisorPicker((prev) => !prev);
  };

  const handleCopyText = async () => {
    const message = buildMessage();
    try {
      await navigator.clipboard?.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end bg-charcoal/20 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={config.texts['inquiry.title']?.[lang] ?? 'Inquiry List'}
      data-testid="inquiry-drawer"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md h-full bg-ceramic/92 backdrop-blur-2xl border-l border-white/90 shadow-pearl-lg p-6 flex flex-col justify-between overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-mist/20">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-glacial text-slateAccent">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <div>
                <InlineEditable
                  textKey="inquiry.title"
                  as="h2"
                  className="font-display text-lg font-semibold text-charcoal"
                />
                <p className="text-xs text-mist tabular-num">
                  {lang === 'zh-CN' ? `已选 ${totalCount} 项` : `${totalCount} selected`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              data-testid="inquiry-drawer-close"
              aria-label={lang === 'zh-CN' ? '关闭询价清单' : 'Close inquiry drawer'}
              className="min-h-[44px] min-w-[44px] rounded-full btn-glass inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {inquiryCart.length === 0 ? (
            <div className="glass-pearl p-6 text-center space-y-2">
              <p className="text-sm font-medium text-charcoal">
                {lang === 'zh-CN' ? '暂未加入任何布置项目' : 'Your inquiry list is empty'}
              </p>
              <p className="text-xs text-graphite leading-relaxed">
                {lang === 'zh-CN'
                  ? '浏览作品或 RM 配套后，可将心仪方案与地毯预算加入清单并一键发往 Sales WhatsApp。'
                  : 'Add packages, add-ons, special FX, or carpet estimates to build an itemized Sales WhatsApp inquiry.'}
              </p>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {inquiryCart.map((item) => (
                  <li
                    key={item.id}
                    data-testid={`inquiry-item-${item.id}`}
                    className="rounded-glass-sm bg-alabaster/80 border border-white p-4 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <p className="text-sm font-medium text-charcoal">{item.title}</p>
                      {item.detail && (
                        <p className="text-xs text-graphite line-clamp-2">{item.detail}</p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <p className="text-xs font-mono text-slateAccent tabular-num">
                          {item.priceText}
                        </p>
                        <div className="inline-flex items-center gap-1 rounded-full bg-ceramic border border-white px-1 py-0.5">
                          <button
                            type="button"
                            aria-label={lang === 'zh-CN' ? `减少 ${item.title}` : `Decrease ${item.title}`}
                            onClick={() => updateInquiryQuantity(item.id, item.quantity - 1)}
                            className="h-7 w-7 rounded-full inline-flex items-center justify-center text-graphite hover:text-charcoal"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="tabular-num text-xs font-mono px-1.5 text-charcoal">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={lang === 'zh-CN' ? `增加 ${item.title}` : `Increase ${item.title}`}
                            onClick={() => updateInquiryQuantity(item.id, item.quantity + 1)}
                            className="h-7 w-7 rounded-full inline-flex items-center justify-center text-graphite hover:text-charcoal"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromInquiry(item.id)}
                      aria-label={lang === 'zh-CN' ? `移除 ${item.title}` : `Remove ${item.title}`}
                      className="min-h-[40px] min-w-[40px] rounded-full btn-glass inline-flex items-center justify-center shrink-0 text-graphite hover:text-charcoal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>

              {/* Optional Wedding Date & Venue Info */}
              <div className="rounded-glass-sm bg-alabaster/70 border border-white p-3.5 space-y-2.5">
                <p className="text-[11px] font-medium text-mist">
                  {lang === 'zh-CN' ? '选填婚期与场地（附带在 WhatsApp 明细中）' : 'Optional Event Info (Included in WhatsApp)'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={lang === 'zh-CN' ? '新人称呼' : 'Couple Name'}
                    className="min-h-[38px] rounded-xl border border-mist/25 bg-ceramic px-3 text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/20"
                  />
                  <input
                    type="text"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    placeholder={lang === 'zh-CN' ? '婚礼日期 (如 2026-12-18)' : 'Wedding Date'}
                    className="min-h-[38px] rounded-xl border border-mist/25 bg-ceramic px-3 text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/20"
                  />
                </div>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder={lang === 'zh-CN' ? '宴会场地 / 酒楼 (如 Sutera Pekin)' : 'Venue / Ballroom (e.g. Sutera Pekin)'}
                  className="w-full min-h-[38px] rounded-xl border border-mist/25 bg-ceramic px-3 text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/20"
                />
              </div>
            </>
          )}
        </div>

        <div className="pt-5 mt-6 border-t border-mist/20 space-y-3">
          {inquiryCart.length > 0 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-graphite">
                {lang === 'zh-CN' ? '已计价小计' : 'Priced Subtotal'}
              </span>
              <span
                data-testid="inquiry-subtotal"
                className="font-mono font-semibold text-charcoal tabular-num"
              >
                {formatRm(pricedSubtotal)}
              </span>
            </div>
          )}

          {/* Multi-advisor Selector when > 1 active advisor */}
          {showAdvisorPicker && activeAdvisors.length > 1 && (
            <div
              data-testid="advisor-picker"
              className="rounded-glass-sm bg-glacial/85 border border-white p-3.5 space-y-2"
            >
              <InlineEditable
                textKey="inquiry.chooseAdvisor"
                as="p"
                className="text-xs font-semibold text-charcoal"
              />
              <div className="space-y-2">
                {activeAdvisors.map((advisor) => (
                  <button
                    key={advisor.id}
                    type="button"
                    data-testid={`advisor-pick-${advisor.id}`}
                    onClick={() => dispatchToAdvisor(advisor)}
                    className="w-full min-h-[44px] rounded-xl bg-ceramic hover:bg-white border border-white px-3.5 py-2 text-left flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-charcoal truncate">
                        {advisor.name}
                      </p>
                      <p className="text-[11px] text-graphite truncate">
                        {advisor.role[lang]}
                      </p>
                    </div>
                    <UserCheck className="w-4 h-4 text-slateAccent shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            data-testid="inquiry-send-whatsapp"
            disabled={activeAdvisors.length === 0}
            onClick={handlePrimarySend}
            className="w-full btn-slate min-h-[46px] px-5 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <MessageCircle className="w-4 h-4" />
            <InlineEditable textKey="inquiry.sendWhatsapp" as="span" />
          </button>

          {inquiryCart.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="inquiry-copy-btn"
                onClick={handleCopyText}
                className="flex-1 btn-glass min-h-[42px] text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copied
                    ? lang === 'zh-CN'
                      ? '已复制明细'
                      : 'Copied'
                    : lang === 'zh-CN'
                      ? '复制明细文字'
                      : 'Copy Text'}
                </span>
              </button>
              <button
                type="button"
                data-testid="inquiry-clear-btn"
                onClick={clearInquiry}
                className="btn-glass min-h-[42px] px-4 text-xs font-medium"
              >
                {lang === 'zh-CN' ? '清空' : 'Clear'}
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
