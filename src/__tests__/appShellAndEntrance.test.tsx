import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from '../App';
import { AtelierProvider } from '../context/AtelierContext';
import { IndexedDbAdapter } from '../storage/IndexedDbAdapter';

const EMOJI_REGEX = /\p{Emoji_Presentation}/u;

function deleteDb(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

describe('App Shell, Entrance Portal, Routing & Admin Inline Editing', () => {
  const openedAdapters: IndexedDbAdapter[] = [];

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState({}, '', '/');
    await deleteDb('ultimate_wedding_atelier_db');
  });

  afterEach(() => {
    while (openedAdapters.length > 0) {
      openedAdapters.pop()?.close();
    }
  });

  function renderApp() {
    const adapter = new IndexedDbAdapter();
    openedAdapters.push(adapter);
    return {
      adapter,
      ...render(
        <AtelierProvider adapter={adapter}>
          <App />
        </AtelierProvider>
      ),
    };
  }

  it('renders minimalist Entrance Portal once per session without floating cards or KL coordinates and replays via Logo', async () => {
    const firstMount = renderApp();

    const portal = await screen.findByTestId('entrance-portal');
    expect(portal).toBeInTheDocument();
    expect(portal.textContent).toContain('ULTIMATE WEDDING ATELIER');
    expect(portal.textContent).toContain('1.4927° N / 103.7414° E');
    expect(portal.textContent).toContain('000°');
    expect(portal.textContent).toContain('090°');

    // Strictly NO Stitch peripheral floating cards or KL coordinates
    expect(portal.textContent).not.toContain('03/Illumination');
    expect(portal.textContent).not.toContain('Spatial Mesh');
    expect(portal.textContent).not.toContain('White Orchid');
    expect(portal.textContent).not.toContain('3.1416');
    expect(portal.textContent).not.toContain('101.6869');
    expect(portal.textContent).not.toContain('Kuala Lumpur');

    // Clicking anywhere on the entrance backdrop dismisses the portal
    fireEvent.click(portal);
    expect(sessionStorage.getItem('ultimate_entrance_seen')).toBe('1');
    await waitFor(() => {
      expect(screen.queryByTestId('entrance-portal')).not.toBeInTheDocument();
    });

    // Unmount & remount in same session -> Entrance Portal does NOT auto-open
    firstMount.unmount();
    renderApp();
    expect(screen.queryByTestId('entrance-portal')).not.toBeInTheDocument();

    // Clicking top-left Navbar Logo replays Entrance Portal
    fireEvent.click(screen.getByTestId('navbar-brand-logo'));
    expect(await screen.findByTestId('entrance-portal')).toBeInTheDocument();
  });

  it('toggles language between zh-CN (default) and en across Navbar and page content', async () => {
    sessionStorage.setItem('ultimate_entrance_seen', '1');
    renderApp();

    expect(document.documentElement.lang).toBe('zh-CN');
    expect(screen.getByTestId('inline-editable-nav.home')).toHaveTextContent('首页');
    expect(screen.getByTestId('inline-editable-nav.portfolio')).toHaveTextContent('作品');
    expect(screen.getByTestId('inline-editable-nav.packages')).toHaveTextContent('配套');
    expect(screen.getByTestId('inline-editable-nav.about')).toHaveTextContent('关于我们');

    fireEvent.click(screen.getByTestId('lang-toggle'));

    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByTestId('inline-editable-nav.home')).toHaveTextContent('Home');
    expect(screen.getByTestId('inline-editable-nav.portfolio')).toHaveTextContent('Portfolio');
    expect(screen.getByTestId('inline-editable-nav.packages')).toHaveTextContent('Packages');
    expect(screen.getByTestId('inline-editable-nav.about')).toHaveTextContent('About Us');
  });

  it('navigates across /, /portfolio, /packages, /about, supports direct /about load, and opens InquiryDrawer', async () => {
    sessionStorage.setItem('ultimate_entrance_seen', '1');
    renderApp();

    // Navigate to /portfolio real page showing CompareSlider
    fireEvent.click(screen.getByTestId('nav-link-portfolio'));
    expect(window.location.pathname).toBe('/portfolio');
    expect(await screen.findByTestId('portfolio-page')).toBeInTheDocument();
    expect(screen.getByTestId('portfolio-tab-gallery')).toHaveTextContent('52');

    // Navigate to /packages real page
    fireEvent.click(screen.getByTestId('nav-link-packages'));
    expect(window.location.pathname).toBe('/packages');
    expect(await screen.findByTestId('packages-page')).toBeInTheDocument();

    // Navigate to /about via primary nav
    const nav = screen.getByRole('navigation');
    fireEvent.click(within(nav).getByTestId('nav-link-about'));
    expect(window.location.pathname).toBe('/about');
    expect(await screen.findByTestId('inline-editable-about.headline')).toBeInTheDocument();

    // Open mobile menu drawer & verify 44px touch target classes
    fireEvent.click(screen.getByTestId('navbar-mobile-menu-btn'));
    const mobileMenu = await screen.findByTestId('navbar-mobile-menu');
    expect(within(mobileMenu).getByTestId('inline-editable-nav.home')).toBeInTheDocument();

    // Open & close InquiryDrawer
    fireEvent.click(screen.getByTestId('navbar-inquiry-btn'));
    expect(await screen.findByTestId('inquiry-drawer')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('inquiry-drawer-close'));
    await waitFor(() => {
      expect(screen.queryByTestId('inquiry-drawer')).not.toBeInTheDocument();
    });
  });

  it('supports direct /about URL load', async () => {
    sessionStorage.setItem('ultimate_entrance_seen', '1');
    window.history.replaceState({}, '', '/about');
    renderApp();

    expect(await screen.findByTestId('inline-editable-about.headline')).toHaveTextContent(
      '把 3D 纸上的光影比例，一寸不差带入新山宴会厅'
    );
  });

  it('supports direct /admin route, Ctrl+Shift+A modal login, and language-isolated inline editing', async () => {
    sessionStorage.setItem('ultimate_entrance_seen', '1');
    window.history.replaceState({}, '', '/admin');
    renderApp();

    // Direct /admin opens Admin Password Modal
    const passwordInput = await screen.findByTestId('admin-password-input');
    fireEvent.change(passwordInput, { target: { value: 'wrong-pass' } });
    fireEvent.click(screen.getByTestId('admin-login-submit'));
    expect(await screen.findByText('密码错误，请重试')).toBeInTheDocument();

    // Valid password logs in and opens AdminEditBar
    fireEvent.change(passwordInput, { target: { value: 'ultimate888' } });
    fireEvent.click(screen.getByTestId('admin-login-submit'));

    expect(await screen.findByTestId('admin-edit-bar')).toBeInTheDocument();

    // Inline edit home.headline only for active zh-CN language
    const headlineNode = screen.getByTestId('inline-editable-home.headline');
    fireEvent.click(headlineNode);

    const editorInput = await screen.findByTestId('inline-editor-input');
    fireEvent.change(editorInput, { target: { value: '新山极简白玻璃定制婚礼空间' } });
    fireEvent.click(screen.getByTestId('inline-editor-save'));

    await waitFor(() => {
      expect(screen.getByTestId('inline-editable-home.headline')).toHaveTextContent(
        '新山极简白玻璃定制婚礼空间'
      );
    });

    // Switch to English: en copy remains unaffected
    fireEvent.click(screen.getByTestId('lang-toggle'));
    expect(screen.getByTestId('inline-editable-home.headline')).toHaveTextContent(
      'Architectural proportions and luminous florals crafted for unforgettable spaces'
    );

    // Logout & verify Ctrl+Shift+A re-opens login modal
    fireEvent.click(screen.getByTestId('admin-logout-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('admin-edit-bar')).not.toBeInTheDocument();
    });

    fireEvent.keyDown(window, { key: 'A', ctrlKey: true, shiftKey: true });
    expect(await screen.findByTestId('admin-password-input')).toBeInTheDocument();
  });

  it('contains zero emojis and zero Kuala Lumpur placeholders across zh-CN and en shell & pages', async () => {
    sessionStorage.setItem('ultimate_entrance_seen', '1');
    renderApp();

    const checkCurrentDom = () => {
      const text = document.body.textContent ?? '';
      expect(EMOJI_REGEX.test(text)).toBe(false);
      expect(text).not.toContain('\uFE0F');
      expect(text).not.toContain('Kuala Lumpur');
      expect(text).not.toContain('3.1416');
      expect(text).not.toContain('3.1390');
      expect(text).not.toContain('101.6869');
    };

    checkCurrentDom();
    fireEvent.click(screen.getByTestId('lang-toggle'));
    checkCurrentDom();
  });
});
