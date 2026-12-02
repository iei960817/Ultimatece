import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Lock, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import { detectInAppBrowser } from '../../utils/browserDetect';
import { InlineEditable } from '../admin/InlineEditable';

interface GoogleAccountsId {
  initialize: (cfg: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: Record<string, string | number>
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

function decodeJwtPayload(token: string): { name?: string; email?: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json) as { name?: string; email?: string };
  } catch {
    return null;
  }
}

export interface PricingGateProps {
  children: React.ReactNode;
}

export function PricingGate({ children }: PricingGateProps) {
  const { config, lang, unlockedPricing, unlockPricing } = useAtelier();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [gisReady, setGisReady] = useState(false);
  const gisBtnRef = useRef<HTMLDivElement>(null);

  const browserEnv = useMemo(() => detectInAppBrowser(), []);

  useEffect(() => {
    if (unlockedPricing || browserEnv.isInApp) return;
    const clientId = config.authConfig.googleClientId?.trim();
    if (!clientId || typeof window === 'undefined' || typeof document === 'undefined') return;
    // Skip external network script in jsdom/test environments
    if (/jsdom/i.test(navigator.userAgent)) return;

    let cancelled = false;
    const initGis = () => {
      if (cancelled || !gisBtnRef.current) return;
      const gsi = window.google?.accounts?.id;
      if (!gsi) return;
      gsi.initialize({
        client_id: clientId,
        callback: (res) => {
          if (!res.credential) return;
          const payload = decodeJwtPayload(res.credential);
          if (payload?.email) {
            void unlockPricing({
              name: payload.name || payload.email.split('@')[0],
              email: payload.email,
              source: 'gis',
              inAppBrowser: null,
              action: 'google_gis_unlock',
              quote: 'Unlocked Packages via Google Sign-In',
            });
          }
        },
      });
      gisBtnRef.current.innerHTML = '';
      gsi.renderButton(gisBtnRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        width: 280,
      });
      setGisReady(true);
    };

    if (window.google?.accounts?.id) {
      initGis();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', initGis);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', initGis);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGis;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [unlockedPricing, browserEnv.isInApp, config.authConfig.googleClientId, unlockPricing]);

  if (unlockedPricing) {
    return <>{children}</>;
  }

  const handleFallbackSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName) {
      setErrorMsg(lang === 'zh-CN' ? '请填写您的称呼' : 'Please enter your name');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg(
        lang === 'zh-CN' ? '请输入有效的 Gmail 或电子邮箱' : 'Please enter a valid Gmail or email'
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      await unlockPricing({
        name: cleanName,
        email: cleanEmail,
        source: browserEnv.isInApp ? 'fallback_ua' : 'manual',
        inAppBrowser: browserEnv.kind,
        action: browserEnv.isInApp ? 'inapp_fallback_unlock' : 'manual_email_unlock',
        quote: `Unlocked Packages (${browserEnv.label['en']})`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative" data-testid="pricing-gate-wrapper">
      {/* Blurred real layout preview underneath */}
      <div
        aria-hidden="true"
        data-testid="pricing-gate-blur-preview"
        className="blur-md opacity-55 pointer-events-none select-none max-h-[72vh] overflow-hidden"
      >
        {children}
      </div>

      {/* Centered Frosted Gate Overlay */}
      <div className="absolute inset-0 z-20 flex items-start sm:items-center justify-center pt-6 sm:pt-0 px-4">
        <div
          data-testid="pricing-gate-card"
          className="glass-pearl-lg bg-ceramic/88 backdrop-blur-2xl w-full max-w-lg p-6 sm:p-8 space-y-5 shadow-pearl-lg"
        >
          <div className="space-y-2 text-center">
            <span className="glass-pill px-3.5 py-1 text-[11px] font-mono uppercase tracking-[0.16em] text-slateAccent inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3" />
              <span>{lang === 'zh-CN' ? '访客价目认证' : 'VISITOR PRICING ACCESS'}</span>
            </span>
            <InlineEditable
              textKey="gate.title"
              as="h2"
              className="font-display text-2xl sm:text-3xl font-semibold text-charcoal"
            />
            <InlineEditable
              textKey="gate.subtitle"
              as="p"
              multiline
              className="text-xs sm:text-sm text-graphite leading-relaxed"
            />
          </div>

          {/* In-App Browser Guidance */}
          {browserEnv.isInApp && (
            <div
              data-testid="inapp-browser-notice"
              className="rounded-glass-sm bg-glacial/85 border border-white p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-charcoal">
                <Smartphone className="w-4 h-4 text-slateAccent shrink-0" />
                <span>
                  {browserEnv.label[lang]} ·{' '}
                  {lang === 'zh-CN'
                    ? `建议用 ${browserEnv.recommendedBrowser} 打开`
                    : `Recommended: Open in ${browserEnv.recommendedBrowser}`}
                </span>
              </div>
              <InlineEditable
                textKey="gate.inAppNotice"
                as="p"
                multiline
                className="text-xs text-graphite leading-relaxed"
              />
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slateAccent">
                <ExternalLink className="w-3.5 h-3.5" />
                <span>
                  {lang === 'zh-CN'
                    ? `若不便跳转，请直接用下方快速通道解锁`
                    : `Or unlock immediately below without leaving this window`}
                </span>
              </div>
            </div>
          )}

          {/* Google Identity Services Button */}
          {!browserEnv.isInApp && config.authConfig.googleClientId && (
            <div className="space-y-2.5">
              <div ref={gisBtnRef} className="flex justify-center min-h-[42px]" />
              {!gisReady && (
                <p className="text-[11px] text-center text-mist">
                  {lang === 'zh-CN'
                    ? '离线或本地预览环境可直接使用下方 Gmail 快速解锁'
                    : 'In offline/local preview mode, use the quick Gmail unlock form below'}
                </p>
              )}
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-mist/25" />
                <span className="text-[11px] text-mist uppercase tracking-wider">
                  {lang === 'zh-CN' ? '或快速登记解锁' : 'OR QUICK UNLOCK'}
                </span>
                <div className="h-px flex-1 bg-mist/25" />
              </div>
            </div>
          )}

          {/* Fallback Quick Name + Gmail Form */}
          <form
            data-testid="gate-fallback-form"
            onSubmit={handleFallbackSubmit}
            className="space-y-3"
            noValidate
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="gate-name-field"
                  className="block text-xs font-medium text-graphite"
                >
                  {lang === 'zh-CN' ? '新人称呼' : 'Your Name'}
                </label>
                <input
                  id="gate-name-field"
                  data-testid="gate-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={lang === 'zh-CN' ? '例如: Janice & Wei' : 'e.g. Janice & Wei'}
                  className="w-full min-h-[44px] rounded-glass-sm border border-mist/30 bg-ceramic px-3.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/25"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="gate-email-field"
                  className="block text-xs font-medium text-graphite"
                >
                  {lang === 'zh-CN' ? 'Gmail / 联系邮箱' : 'Gmail Address'}
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-mist absolute left-3.5 pointer-events-none" />
                  <input
                    id="gate-email-field"
                    data-testid="gate-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="couple@gmail.com"
                    className="w-full min-h-[44px] rounded-glass-sm border border-mist/30 bg-ceramic pl-10 pr-3.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/25"
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <p
                data-testid="gate-error-msg"
                className="text-xs font-medium text-charcoal bg-glacial/80 rounded-xl px-3.5 py-2"
              >
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              data-testid="gate-submit-btn"
              className="w-full btn-slate min-h-[46px] text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <InlineEditable textKey="gate.fallbackBtn" as="span" />
            </button>

            <p className="text-[11px] text-center text-mist">
              {lang === 'zh-CN'
                ? '仅作访客接待记录并同步至工作室记录表，绝无自动营销邮件。'
                : 'Recorded solely for visitor consultation tracking; no marketing spam.'}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
