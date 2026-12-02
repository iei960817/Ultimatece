import { ArrowUpRight, Clock, Facebook, Instagram, Lock, LockOpen, Mail, MapPin } from 'lucide-react';
import { useAtelier } from '../context/AtelierContext';
import { InlineEditable } from './admin/InlineEditable';

export interface FooterProps {
  onOpenAdminLogin: () => void;
}

export function Footer({ onOpenAdminLogin }: FooterProps) {
  const { config, lang, isAdmin, logoutAdmin } = useAtelier();

  const handleAdminTrigger = () => {
    if (isAdmin) {
      logoutAdmin();
    } else {
      onOpenAdminLogin();
    }
  };

  return (
    <footer className="max-w-atelier mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10">
      <div className="glass-pearl px-6 py-7 sm:px-8 sm:py-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Brand & JB Coordinates */}
          <div className="lg:col-span-5 space-y-2">
            <p className="font-display text-sm font-semibold tracking-[0.16em] text-charcoal">
              ULTIMATE WEDDING ATELIER · JOHOR BAHRU
            </p>
            <p className="tabular-num text-xs tracking-[0.2em] text-mist">
              {config.brandContact.coordinates}
            </p>
            <p className="text-xs sm:text-sm text-graphite leading-relaxed max-w-md pt-1">
              {config.texts['brand.tagline']?.[lang]}
            </p>
          </div>

          {/* Studio Contact Info */}
          <div className="lg:col-span-4 space-y-2.5 text-xs sm:text-sm text-graphite">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-slateAccent shrink-0 mt-0.5" />
              <span>{config.brandContact.address[lang]}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-slateAccent shrink-0" />
              <span>{config.brandContact.hours[lang]}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-slateAccent shrink-0" />
              <a
                href={`mailto:${config.brandContact.email}`}
                className="hover:text-charcoal transition-colors underline decoration-mist/40 underline-offset-4"
              >
                {config.brandContact.email}
              </a>
            </div>
          </div>

          {/* Official Social Links */}
          <div className="lg:col-span-3 flex flex-wrap lg:justify-end gap-2">
            <a
              href={config.brandContact.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-glass min-h-[44px] px-4 text-xs font-medium inline-flex items-center gap-2"
            >
              <Instagram className="w-4 h-4 text-slateAccent" />
              <span>Instagram</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-mist" />
            </a>
            <a
              href={config.brandContact.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-glass min-h-[44px] px-4 text-xs font-medium inline-flex items-center gap-2"
            >
              <Facebook className="w-4 h-4 text-slateAccent" />
              <span>Facebook</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-mist" />
            </a>
          </div>
        </div>

        <div className="pt-5 border-t border-mist/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <InlineEditable
            textKey="footer.copy"
            as="p"
            className="text-xs text-mist leading-relaxed"
          />

          <button
            type="button"
            data-testid="footer-admin-trigger"
            onClick={handleAdminTrigger}
            aria-label={
              isAdmin
                ? lang === 'zh-CN'
                  ? '退出管理员编辑模式'
                  : 'Exit Admin Edit Mode'
                : lang === 'zh-CN'
                  ? '管理员入口'
                  : 'Admin Access'
            }
            className="btn-glass min-h-[44px] min-w-[44px] px-3.5 text-xs font-medium text-graphite inline-flex items-center justify-center gap-1.5 self-start sm:self-auto"
          >
            {isAdmin ? (
              <LockOpen className="w-3.5 h-3.5 text-slateAccent" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-slateAccent" />
            )}
            <span>
              {isAdmin
                ? lang === 'zh-CN'
                  ? '退出管理'
                  : 'Exit Admin'
                : lang === 'zh-CN'
                  ? '后台管理'
                  : 'Admin'}
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}
