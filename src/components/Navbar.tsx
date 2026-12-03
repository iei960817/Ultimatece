import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useAtelier } from '../context/AtelierContext';
import { InlineEditable } from './admin/InlineEditable';

export type AppRoute = '/' | '/portfolio' | '/packages' | '/about' | '/admin';

export interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenInquiry: () => void;
  onOpenAdminLogin: () => void;
}

const NAV_ITEMS: Array<{ route: AppRoute; textKey: string; testId: string }> = [
  { route: '/', textKey: 'nav.home', testId: 'nav-link-home' },
  { route: '/portfolio', textKey: 'nav.portfolio', testId: 'nav-link-portfolio' },
  { route: '/packages', textKey: 'nav.packages', testId: 'nav-link-packages' },
  { route: '/about', textKey: 'nav.about', testId: 'nav-link-about' },
];

export function Navbar({
  currentRoute,
  onNavigate,
  onOpenInquiry,
  onOpenAdminLogin,
}: NavbarProps) {
  const { lang, setLang, inquiryCart, isAdmin, replayEntrance } = useAtelier();
  const [mobileOpen, setMobileOpen] = useState(false);

  const totalCartCount = inquiryCart.reduce((sum, item) => sum + item.quantity, 0);
  const effectiveActiveRoute: AppRoute = currentRoute === '/admin' ? '/' : currentRoute;

  const handleNavClick = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  const handleAdminClick = () => {
    setMobileOpen(false);
    if (!isAdmin) {
      onOpenAdminLogin();
      return;
    }
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-3 sm:top-4 z-40 px-4 sm:px-6 lg:px-8">
      <div className="max-w-atelier mx-auto">
        <nav
          aria-label={lang === 'zh-CN' ? '主导航' : 'Primary Navigation'}
          className="glass-pill px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 sm:gap-4"
        >
          {/* Left: Brand Logo (replays Entrance Portal & returns home) */}
          <button
            type="button"
            data-testid="navbar-brand-logo"
            onClick={() => {
              setMobileOpen(false);
              replayEntrance();
              onNavigate('/');
            }}
            aria-label={
              lang === 'zh-CN'
                ? 'Ultimate Wedding Atelier — 返回首页并重播入场页'
                : 'Ultimate Wedding Atelier — Home & Replay Entrance Portal'
            }
            className="min-h-[42px] px-1.5 sm:px-2.5 flex flex-col items-start justify-center text-left rounded-full hover:bg-ceramic/60 transition-colors shrink-0"
          >
            <span className="font-display text-xs sm:text-base font-semibold tracking-[0.16em] sm:tracking-[0.18em] text-charcoal leading-none">
              ULTIMATE
            </span>
            <span className="tabular-num text-[9px] sm:text-[10px] tracking-[0.16em] sm:tracking-[0.2em] text-mist mt-1 leading-none">
              ATELIER · JB
            </span>
          </button>

          {/* Center: Desktop Pill Nav */}
          <div className="hidden md:flex items-center gap-1 bg-alabaster/70 p-1 rounded-full border border-white/85">
            {NAV_ITEMS.map((item) => {
              const isActive = effectiveActiveRoute === item.route;
              return (
                <a
                  key={item.route}
                  href={item.route}
                  data-testid={item.testId}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavClick(item.route);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[44px] px-4 inline-flex items-center rounded-full text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-ceramic text-charcoal shadow-sm'
                      : 'text-graphite hover:text-charcoal'
                  }`}
                >
                  <InlineEditable textKey={item.textKey} as="span" />
                </a>
              );
            })}
          </div>

          {/* Right: Language Toggle, Inquiry Cart, Desktop Admin Trigger, Mobile Menu */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="lang-toggle"
              onClick={() => setLang(lang === 'zh-CN' ? 'en' : 'zh-CN')}
              aria-label={lang === 'zh-CN' ? '切换为英文 English' : 'Switch to Simplified Chinese'}
              className="min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-full btn-glass text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1"
            >
              <span className={lang === 'zh-CN' ? 'text-charcoal font-semibold' : 'text-mist'}>
                中
              </span>
              <span className="text-mist">/</span>
              <span className={lang === 'en' ? 'text-charcoal font-semibold' : 'text-mist'}>
                EN
              </span>
            </button>

            <button
              type="button"
              data-testid="navbar-inquiry-btn"
              onClick={() => {
                setMobileOpen(false);
                onOpenInquiry();
              }}
              className="min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3.5 rounded-full btn-glass text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 sm:gap-2"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slateAccent" />
              <InlineEditable
                textKey="nav.inquiryCta"
                as="span"
                className="hidden sm:inline"
              />
              <span
                data-testid="navbar-inquiry-count"
                className={`tabular-num min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold inline-flex items-center justify-center ${
                  totalCartCount > 0
                    ? 'bg-slateAccent text-ceramic'
                    : 'bg-glacial text-charcoal'
                }`}
              >
                {totalCartCount}
              </span>
            </button>

            <button
              type="button"
              data-testid="navbar-admin-btn"
              onClick={handleAdminClick}
              aria-label={
                isAdmin
                  ? lang === 'zh-CN'
                    ? '管理员编辑模式已开启'
                    : 'Admin Edit Mode Active'
                  : lang === 'zh-CN'
                    ? '管理员登录'
                    : 'Admin Sign In'
              }
              className={`hidden md:inline-flex min-w-[44px] min-h-[44px] rounded-full items-center justify-center transition-colors ${
                isAdmin
                  ? 'bg-glacial text-slateAccent border border-white'
                  : 'btn-slate'
              }`}
            >
              {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
            </button>

            <button
              type="button"
              data-testid="navbar-mobile-menu-btn"
              aria-expanded={mobileOpen}
              aria-label={
                mobileOpen
                  ? lang === 'zh-CN'
                    ? '关闭导航菜单'
                    : 'Close navigation menu'
                  : lang === 'zh-CN'
                    ? '打开导航菜单'
                    : 'Open navigation menu'
              }
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden min-w-[40px] min-h-[40px] rounded-full btn-glass inline-flex items-center justify-center"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </nav>

        {/* Mobile <768px Navigation Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              key="mobile-nav-drawer"
              data-testid="navbar-mobile-menu"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden mt-2 glass-pearl p-3 space-y-1"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = effectiveActiveRoute === item.route;
                return (
                  <a
                    key={item.route}
                    href={item.route}
                    onClick={(event) => {
                      event.preventDefault();
                      handleNavClick(item.route);
                    }}
                    className={`min-h-[44px] w-full px-4 rounded-xl flex items-center justify-between text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-ceramic text-charcoal shadow-sm'
                        : 'text-graphite hover:bg-ceramic/60 hover:text-charcoal'
                    }`}
                  >
                    <InlineEditable textKey={item.textKey} as="span" />
                    <span className="tabular-num text-[11px] text-mist">
                      {item.route === '/' ? '01' : item.route === '/portfolio' ? '02' : item.route === '/packages' ? '03' : '04'}
                    </span>
                  </a>
                );
              })}

              <div className="pt-2 mt-1.5 border-t border-mist/20">
                <button
                  type="button"
                  data-testid="navbar-mobile-admin-btn"
                  onClick={handleAdminClick}
                  className={`min-h-[44px] w-full px-4 rounded-xl flex items-center justify-between text-sm font-medium transition-colors ${
                    isAdmin
                      ? 'bg-glacial text-slateAccent'
                      : 'bg-slateAccent text-ceramic'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
                    <span>
                      {isAdmin
                        ? lang === 'zh-CN'
                          ? '管理员编辑模式已开启'
                          : 'Admin Edit Mode Active'
                        : lang === 'zh-CN'
                          ? '管理员后台登录'
                          : 'Admin Studio Sign In'}
                    </span>
                  </span>
                  <span className="text-[11px] opacity-75">Admin</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
