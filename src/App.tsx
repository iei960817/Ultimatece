import { useCallback, useEffect, useState } from 'react';
import { useAtelier } from './context/AtelierContext';
import { EntrancePortal } from './components/EntrancePortal';
import { Navbar, type AppRoute } from './components/Navbar';
import { Footer } from './components/Footer';
import { AdminEditBar, AdminLoginModal } from './components/admin/AdminEditBar';
import { AdminStudioDrawer } from './components/admin/AdminStudioDrawer';
import { InquiryDrawer } from './components/inquiry/InquiryDrawer';
import { HomePage } from './pages/HomePage';
import { PortfolioPage } from './pages/PortfolioPage';
import { PackagesPage } from './pages/PackagesPage';
import { AboutPage } from './pages/AboutPage';

export type { AppRoute };

export function normalizeRoute(pathname: string): AppRoute {
  const cleaned = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (
    cleaned === '/portfolio' ||
    cleaned === '/packages' ||
    cleaned === '/about' ||
    cleaned === '/admin'
  ) {
    return cleaned;
  }
  return '/';
}

export function App() {
  const { isAdmin } = useAtelier();
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/'
  );
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return normalizeRoute(window.location.pathname) === '/admin';
  });
  const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  const navigate = useCallback(
    (nextRoute: AppRoute) => {
      if (typeof window !== 'undefined') {
        const currentNorm = normalizeRoute(window.location.pathname);
        if (currentNorm !== nextRoute) {
          window.history.pushState({}, '', nextRoute);
        }
        if (nextRoute !== '/admin' && typeof window.scrollTo === 'function') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
      setRoute(nextRoute);
      if (nextRoute === '/admin' && !isAdmin) {
        setAdminModalOpen(true);
      }
    },
    [isAdmin]
  );

  useEffect(() => {
    if (route === '/admin' && isAdmin && adminModalOpen) {
      setAdminModalOpen(false);
    }
  }, [route, isAdmin, adminModalOpen]);

  useEffect(() => {
    if (!isAdmin && adminDrawerOpen) {
      setAdminDrawerOpen(false);
    }
  }, [isAdmin, adminDrawerOpen]);

  useEffect(() => {
    const handlePopState = () => {
      const next = normalizeRoute(window.location.pathname);
      setRoute(next);
      if (next === '/admin' && !isAdmin) {
        setAdminModalOpen(true);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAdmin]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'a' && !event.repeat) {
        event.preventDefault();
        if (!isAdmin) {
          setAdminModalOpen(true);
        } else {
          setAdminDrawerOpen((prev) => !prev);
        }
        return;
      }
      if (event.key === 'Escape') {
        if (adminDrawerOpen) {
          setAdminDrawerOpen(false);
        } else if (adminModalOpen) {
          setAdminModalOpen(false);
        } else if (isInquiryOpen) {
          setIsInquiryOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAdmin, adminDrawerOpen, adminModalOpen, isInquiryOpen]);

  const handleOpenAdminLogin = useCallback(() => {
    if (!isAdmin) {
      setAdminModalOpen(true);
    } else {
      setAdminDrawerOpen(true);
    }
  }, [isAdmin]);

  return (
    <div className="min-h-screen bg-alabaster text-charcoal flex flex-col">
      <EntrancePortal />
      <AdminEditBar onOpenDrawer={() => setAdminDrawerOpen(true)} />

      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        onOpenInquiry={() => setIsInquiryOpen(true)}
        onOpenAdminLogin={handleOpenAdminLogin}
      />

      <main className="flex-1">
        {route === '/portfolio' ? (
          <PortfolioPage />
        ) : route === '/packages' ? (
          <PackagesPage onOpenInquiry={() => setIsInquiryOpen(true)} />
        ) : route === '/about' ? (
          <AboutPage onNavigate={(path) => navigate(path)} />
        ) : (
          <HomePage onNavigate={(path) => navigate(path)} />
        )}
      </main>

      <Footer onOpenAdminLogin={handleOpenAdminLogin} />

      <AdminLoginModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
      />

      <AdminStudioDrawer
        isOpen={adminDrawerOpen}
        onClose={() => setAdminDrawerOpen(false)}
      />

      <InquiryDrawer
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
      />
    </div>
  );
}

export default App;
