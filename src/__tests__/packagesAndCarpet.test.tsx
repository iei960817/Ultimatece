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

describe('PackagesPage: Blurred Gmail Gate, Feathered Preview, Add-ons & Smart Carpet Calculator', () => {
  const openedAdapters: IndexedDbAdapter[] = [];
  const originalUa = navigator.userAgent;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('ultimate_entrance_seen', '1');
    window.history.replaceState({}, '', '/packages');
    await deleteDb('ultimate_wedding_atelier_db');
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'userAgent', {
      value: originalUa,
      configurable: true,
    });
    vi.restoreAllMocks();
    while (openedAdapters.length > 0) {
      openedAdapters.pop()?.close();
    }
  });

  function renderPackages() {
    const adapter = new IndexedDbAdapter();
    openedAdapters.push(adapter);
    return render(
      <AtelierProvider adapter={adapter}>
        <App />
      </AtelierProvider>
    );
  }

  it('shows blurred PricingGate + in-app browser banner, unlocks via Name+Gmail, and navigates A/C/D feathered previews & Smart Carpet Calculator', async () => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) MicroMessenger/8.0.40',
      configurable: true,
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response());

    renderPackages();

    expect(await screen.findByTestId('pricing-gate-card')).toBeInTheDocument();
    expect(screen.getByTestId('pricing-gate-blur-preview')).toBeInTheDocument();
    expect(screen.getByTestId('inapp-browser-notice')).toBeInTheDocument();
    expect(screen.getByTestId('inapp-browser-notice').textContent).toContain('Safari');

    // Submit fallback form
    fireEvent.change(screen.getByTestId('gate-name-input'), {
      target: { value: 'Mei & Alex' },
    });
    fireEvent.change(screen.getByTestId('gate-email-input'), {
      target: { value: 'meialex@gmail.com' },
    });
    fireEvent.click(screen.getByTestId('gate-submit-btn'));

    await waitFor(() => {
      expect(screen.queryByTestId('pricing-gate-card')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('visitor-verified-chip')).toHaveTextContent('meialex@gmail.com');
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
    });

    // Wedding Package Explorer: Package D -> click backdrop & verify feathered preview updates
    expect(screen.getByTestId('wedding-package-explorer')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('pkg-item-backdrop'));
    expect(screen.getByTestId('package-preview-title')).toHaveTextContent('Backdrop');

    // Multi-photo slide counter advances
    expect(screen.getByTestId('package-photo-counter')).toHaveTextContent('1 / 3');
    fireEvent.click(screen.getByTestId('package-photo-next'));
    expect(screen.getByTestId('package-photo-counter')).toHaveTextContent('2 / 3');

    // Switch to Package A -> unincluded items (walkway, roundStage) are hidden from visitors
    fireEvent.click(screen.getByTestId('package-tier-A'));
    expect(screen.getByTestId('active-package-price')).toHaveTextContent('RM 6,800');
    expect(screen.queryByTestId('pkg-item-walkway')).not.toBeInTheDocument();
    expect(screen.queryByTestId('pkg-item-roundStage')).not.toBeInTheDocument();
    expect(screen.getByTestId('pkg-item-backdrop')).toBeInTheDocument();
    expect(screen.getByTestId('pkg-item-memoryLane')).toBeInTheDocument();
    expect(screen.getByTestId('pkg-item-reception')).toBeInTheDocument();

    // Switch to Add-ons tab -> verify V7 items exist & add one
    fireEvent.click(screen.getByTestId('packages-tab-addons'));
    expect(await screen.findByTestId('addons-catalog-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('addon-add-addon-walkway-c'));

    // Switch to Services + Smart Carpet Calculator tab
    fireEvent.click(screen.getByTestId('packages-tab-services'));
    expect(await screen.findByTestId('carpet-calculator')).toBeInTheDocument();

    // Default floor=No, length=60, noWood -> 60 * 6 * 1.5 = RM 540
    expect(screen.getByTestId('carpet-total-rm')).toHaveTextContent('RM 540');

    // Choose Venue Carpet Floor = YES -> auto-locks 8ft wood base & disables noWood
    fireEvent.click(screen.getByTestId('carpet-floor-yes'));
    expect(screen.getByTestId('carpet-lock-notice')).toBeInTheDocument();
    expect(screen.getByTestId('carpet-base-nowood')).toBeDisabled();
    // 60 * 8 * 4 = RM 1,920
    expect(screen.getByTestId('carpet-total-rm')).toHaveTextContent('RM 1,920');

    // Select 120ft -> 120 * 8 * 4 = RM 3,840
    fireEvent.click(screen.getByTestId('carpet-len-120'));
    expect(screen.getByTestId('carpet-total-rm')).toHaveTextContent('RM 3,840');

    // Add carpet quote to inquiry cart -> badge updates (walkway addon + carpet = 2)
    fireEvent.click(screen.getByTestId('carpet-add-inquiry'));
    expect(screen.getByTestId('navbar-inquiry-count')).toHaveTextContent('2');
  });
});
