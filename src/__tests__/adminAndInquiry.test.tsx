import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { AtelierProvider } from '../context/AtelierContext';
import { IndexedDbAdapter } from '../storage/IndexedDbAdapter';

function deleteDb(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

describe('AdminStudioDrawer & Multi-Advisor WhatsApp InquiryDispatch', () => {
  const openedAdapters: IndexedDbAdapter[] = [];

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('ultimate_entrance_seen', '1');
    sessionStorage.setItem('ultimate_admin_session', '1');
    window.history.replaceState({}, '', '/packages');
    await deleteDb('ultimate_wedding_atelier_db');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    while (openedAdapters.length > 0) {
      openedAdapters.pop()?.close();
    }
  });

  function renderAsAdmin() {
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

  it('toggles Gmail gate off, updates carpet lengths, adds second WhatsApp advisor, and verifies multi-advisor picker', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const { adapter } = renderAsAdmin();
    await adapter.init();

    // Initially PricingGate is active
    expect(await screen.findByTestId('pricing-gate-card')).toBeInTheDocument();

    // Open AdminStudioDrawer
    fireEvent.click(screen.getByTestId('admin-open-drawer-btn'));
    expect(await screen.findByTestId('admin-studio-drawer')).toBeInTheDocument();

    // Switch to Settings tab -> toggle Gmail gate OFF
    fireEvent.click(screen.getByTestId('admin-tab-settings'));
    fireEvent.click(screen.getByTestId('admin-toggle-gmail-gate'));

    await waitFor(() => {
      expect(screen.queryByTestId('pricing-gate-card')).not.toBeInTheDocument();
    });

    // Add second active advisor while in Settings tab
    fireEvent.click(screen.getByTestId('admin-add-advisor-btn'));

    // Switch to Pricing & Carpet tab -> add 150ft to lengths
    fireEvent.click(screen.getByTestId('admin-tab-pricing'));
    const lenInput = screen.getByTestId('admin-carpet-lengths-input');
    fireEvent.change(lenInput, { target: { value: '40, 60, 80, 100, 120, 150' } });
    fireEvent.click(screen.getByTestId('admin-save-carpet-btn'));
    expect(await screen.findByTestId('admin-status-notice')).toBeInTheDocument();

    // Close Admin Drawer
    fireEvent.click(screen.getByTestId('admin-drawer-close'));

    // Verify 150ft appears in Carpet Calculator & add Package D to inquiry
    fireEvent.click(screen.getByTestId('package-add-inquiry-btn'));
    fireEvent.click(screen.getByTestId('packages-tab-services'));
    expect(await screen.findByTestId('carpet-len-150')).toBeInTheDocument();

    // Open Inquiry Drawer -> click Send WhatsApp -> with 2 active advisors, picker appears
    fireEvent.click(screen.getByTestId('navbar-inquiry-btn'));
    expect(await screen.findByTestId('inquiry-drawer')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('inquiry-send-whatsapp'));
    expect(await screen.findByTestId('advisor-picker')).toBeInTheDocument();

    // Pick Advisor 1 -> triggers window.open with wa.me URL
    fireEvent.click(screen.getByTestId('advisor-pick-advisor-1'));
    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(openSpy.mock.calls[0]?.[0]).toContain('https://wa.me/60183804928');
  });
});
