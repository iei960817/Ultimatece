import { ArrowRight, ArrowUpRight, Clock, Facebook, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { useAtelier } from '../context/AtelierContext';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import { normalizeWhatsappDigits } from '../utils/whatsapp';
import { InlineEditable } from '../components/admin/InlineEditable';

export interface AboutPageProps {
  onNavigate?: (path: '/portfolio' | '/packages') => void;
}

function formatDisplayWhatsapp(digits: string): string {
  const normalized = normalizeWhatsappDigits(digits);
  if (normalized === '60183804928') {
    return '+60 18-380 4928';
  }
  if (normalized.startsWith('60') && normalized.length >= 10) {
    return `+60 ${normalized.slice(2, 4)}-${normalized.slice(4, 7)} ${normalized.slice(7)}`;
  }
  return `+${normalized}`;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  const { config, lang } = useAtelier();
  const studioImageUrl = useResolvedMedia('preset:/assets/portfolio/work-35.webp');

  const primaryAdvisor =
    config.salesAdvisors.find((a) => a.active) ?? config.salesAdvisors[0];
  const advisorDigits = normalizeWhatsappDigits(
    primaryAdvisor?.whatsappNumber ?? '60183804928'
  );
  const advisorDisplayPhone = formatDisplayWhatsapp(advisorDigits);
  const whatsappDirectUrl = `https://wa.me/${advisorDigits}`;

  return (
    <div className="max-w-atelier mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-10">
      {/* Asymmetric Brand Story & Studio Visual */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 glass-pearl-lg p-6 sm:p-10 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <InlineEditable
              textKey="about.eyebrow"
              as="p"
              className="text-xs font-mono uppercase tracking-[0.18em] text-mist"
            />
            <InlineEditable
              textKey="about.headline"
              as="h1"
              className="font-display text-3xl sm:text-4xl font-semibold text-charcoal leading-[1.18]"
            />
            <InlineEditable
              textKey="about.lead"
              as="p"
              multiline
              className="text-base text-charcoal/90 leading-relaxed max-w-[65ch]"
            />
            <InlineEditable
              textKey="about.p1"
              as="p"
              multiline
              className="text-sm sm:text-base text-graphite leading-relaxed max-w-[65ch]"
            />
            <InlineEditable
              textKey="about.p2"
              as="p"
              multiline
              className="text-sm sm:text-base text-graphite leading-relaxed max-w-[65ch]"
            />
          </div>

          {onNavigate && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/portfolio')}
                className="btn-slate min-h-[44px] px-6 text-sm font-medium inline-flex items-center gap-2"
              >
                <InlineEditable textKey="home.ctaPortfolio" as="span" />
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/packages')}
                className="btn-glass min-h-[44px] px-6 text-sm font-medium inline-flex items-center gap-2"
              >
                <InlineEditable textKey="home.ctaPackages" as="span" />
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 glass-pearl p-3 flex flex-col justify-between gap-3">
          <div className="relative flex-1 min-h-[300px] sm:min-h-[380px] rounded-glass-sm overflow-hidden border border-white/90 bg-ceramic/50">
            {studioImageUrl && (
              <img
                src={studioImageUrl}
                alt={lang === 'zh-CN' ? 'Ultimate Creation Event 新山实景作品' : 'Ultimate Creation Event Johor Bahru Real Installation'}
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <div className="glass-pill px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <InlineEditable
              textKey="about.imageCaption"
              as="p"
              className="text-xs font-medium text-charcoal"
            />
            <span className="tabular-num text-[11px] font-mono text-mist">
              {config.brandContact.coordinates}
            </span>
          </div>
        </div>
      </section>

      {/* 3 Brand Pillars — Asymmetric Architectural Layout */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <InlineEditable
            textKey="about.pillarsHeading"
            as="h2"
            className="font-display text-xl sm:text-2xl font-semibold text-charcoal"
          />
          <span className="text-xs font-mono uppercase tracking-[0.18em] text-mist">
            ULTIMATE CREATION EVENT · JB
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <article className="lg:col-span-5 glass-pearl-lg p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <span className="inline-flex rounded-full bg-glacial px-3 py-1 text-[11px] font-mono uppercase tracking-[0.16em] text-slateAccent">
                PILLAR 01 · 3D PREVIEW
              </span>
              <InlineEditable
                textKey="about.pillar1Title"
                as="h3"
                className="font-display text-xl sm:text-2xl font-semibold text-charcoal"
              />
              <InlineEditable
                textKey="about.pillar1Desc"
                as="p"
                multiline
                className="text-sm text-graphite leading-relaxed"
              />
            </div>
            <p className="tabular-num text-xs font-mono text-mist pt-2 border-t border-mist/20">
              3D VISUAL MOCK-UP TO ACTUAL BALLROOM EXECUTION
            </p>
          </article>

          <div className="lg:col-span-7 grid grid-cols-1 gap-5">
            <article className="glass-pearl p-6 sm:p-7 space-y-2.5">
              <InlineEditable
                textKey="about.pillar2Title"
                as="h3"
                className="font-display text-lg sm:text-xl font-semibold text-charcoal"
              />
              <InlineEditable
                textKey="about.pillar2Desc"
                as="p"
                multiline
                className="text-sm text-graphite leading-relaxed max-w-[65ch]"
              />
            </article>

            <article className="glass-pearl p-6 sm:p-7 space-y-2.5">
              <InlineEditable
                textKey="about.pillar3Title"
                as="h3"
                className="font-display text-lg sm:text-xl font-semibold text-charcoal"
              />
              <InlineEditable
                textKey="about.pillar3Desc"
                as="p"
                multiline
                className="text-sm text-graphite leading-relaxed max-w-[65ch]"
              />
            </article>
          </div>
        </div>
      </section>

      {/* Studio Coordinates, Editable Contact & Official Social Channels */}
      <section className="glass-pearl-lg p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-mist/20">
          <InlineEditable
            textKey="about.contactHeading"
            as="h2"
            className="font-display text-xl sm:text-2xl font-semibold text-charcoal"
          />
          <span className="glass-pill px-3.5 py-1.5 tabular-num text-xs font-mono text-slateAccent self-start sm:self-auto">
            JOHOR BAHRU · {config.brandContact.coordinates}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Address */}
          <div className="rounded-glass-sm bg-ceramic/70 border border-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-mist">
              <MapPin className="w-4 h-4 text-slateAccent" />
              <InlineEditable textKey="about.addressLabel" as="span" />
            </div>
            <p className="text-sm text-charcoal leading-relaxed">
              {config.brandContact.address[lang]}
            </p>
          </div>

          {/* WhatsApp */}
          <div className="rounded-glass-sm bg-ceramic/70 border border-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-mist">
              <Phone className="w-4 h-4 text-slateAccent" />
              <InlineEditable textKey="about.whatsappLabel" as="span" />
            </div>
            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tabular-num text-sm font-medium text-charcoal hover:text-slateAccent inline-flex items-center gap-1.5 min-h-[44px] underline decoration-mist/40 underline-offset-4"
            >
              <span>{advisorDisplayPhone}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-mist" />
            </a>
          </div>

          {/* Email */}
          <div className="rounded-glass-sm bg-ceramic/70 border border-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-mist">
              <Mail className="w-4 h-4 text-slateAccent" />
              <InlineEditable textKey="about.emailLabel" as="span" />
            </div>
            <a
              href={`mailto:${config.brandContact.email}`}
              className="text-sm font-medium text-charcoal hover:text-slateAccent inline-flex items-center min-h-[44px] break-all underline decoration-mist/40 underline-offset-4"
            >
              {config.brandContact.email}
            </a>
          </div>

          {/* Hours */}
          <div className="rounded-glass-sm bg-ceramic/70 border border-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-mist">
              <Clock className="w-4 h-4 text-slateAccent" />
              <InlineEditable textKey="about.hoursLabel" as="span" />
            </div>
            <p className="text-sm text-charcoal">{config.brandContact.hours[lang]}</p>
          </div>

          {/* Social Links */}
          <div className="sm:col-span-2 rounded-glass-sm bg-ceramic/70 border border-white p-5 space-y-3">
            <InlineEditable
              textKey="about.socialLabel"
              as="p"
              className="text-xs font-mono uppercase tracking-wider text-mist"
            />
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={config.brandContact.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-glass min-h-[44px] px-5 text-xs sm:text-sm font-medium inline-flex items-center gap-2"
              >
                <Instagram className="w-4 h-4 text-slateAccent" />
                <span>Instagram · @ultimatecreationevent</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-mist" />
              </a>

              <a
                href={config.brandContact.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-glass min-h-[44px] px-5 text-xs sm:text-sm font-medium inline-flex items-center gap-2"
              >
                <Facebook className="w-4 h-4 text-slateAccent" />
                <span>Facebook · Ultimate Creation Event</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-mist" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
