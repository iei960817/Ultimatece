import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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

describe('PortfolioPage: 3D vs Real Compare & 52-Work 4D Gallery', () => {
  const openedAdapters: IndexedDbAdapter[] = [];

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('ultimate_entrance_seen', '1');
    window.history.replaceState({}, '', '/portfolio');
    await deleteDb('ultimate_wedding_atelier_db');
  });

  afterEach(() => {
    while (openedAdapters.length > 0) {
      openedAdapters.pop()?.close();
    }
  });

  function renderPortfolio() {
    const adapter = new IndexedDbAdapter();
    openedAdapters.push(adapter);
    return render(
      <AtelierProvider adapter={adapter}>
        <App />
      </AtelierProvider>
    );
  }

  it('switches between Case A & Case B, drags comparison slider, and toggles view modes', async () => {
    renderPortfolio();

    expect(await screen.findByTestId('compare-slider-panel')).toBeInTheDocument();
    expect(screen.getByTestId('compare-active-title')).toHaveTextContent('案例A');

    const slider = screen.getByTestId('compare-slider-input') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '75' } });
    expect(slider.value).toBe('75');

    fireEvent.click(screen.getByTestId('compare-mode-3d'));
    expect(screen.queryByTestId('compare-slider-input')).not.toBeInTheDocument();

    // Switch to Top/Bottom Stack mode
    fireEvent.click(screen.getByTestId('compare-mode-stack'));
    expect(screen.getByTestId('compare-stack-stage')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('compare-mode-compare'));
    expect(screen.getByTestId('compare-slider-input')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('compare-pair-btn-preset-compare-b'));
    expect(screen.getByTestId('compare-active-title')).toHaveTextContent('案例B');

    // Open & close fullscreen lightbox (pointerDown + click must not hijack slider) + test 90° rotate
    const fsBtn = screen.getByTestId('compare-fullscreen-btn');
    fireEvent.pointerDown(fsBtn, { clientX: 900 });
    fireEvent.click(fsBtn);
    expect(await screen.findByTestId('compare-fullscreen-modal')).toBeInTheDocument();
    expect((screen.getByTestId('compare-slider-input') as HTMLInputElement).value).toBe('50');

    fireEvent.click(screen.getByTestId('compare-rotate-btn'));
    expect(await screen.findByTestId('compare-rotated-wrapper')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('compare-fullscreen-close'));
    expect(screen.queryByTestId('compare-fullscreen-modal')).not.toBeInTheDocument();
  });

  it('switches to Real Works Gallery tab and filters by split compound colors, width, height, venue, and special arch tag', async () => {
    renderPortfolio();

    fireEvent.click(await screen.findByTestId('portfolio-tab-gallery'));
    expect(await screen.findByTestId('gallery-grid-panel')).toBeInTheDocument();
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('52 / 52');

    // Split compound color: clicking 白色 matches 青白粉 / 白香槟 / 青白色 etc.
    fireEvent.click(screen.getByTestId('filter-color-白色'));
    const whiteCountText = screen.getByTestId('gallery-count').textContent ?? '';
    expect(whiteCountText).not.toContain('显示 52 / 52');
    expect(whiteCountText).not.toContain('显示 0 / 52');

    // Reset & filter by width=20ft and height=10ft
    fireEvent.click(screen.getByTestId('gallery-reset-filters'));
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('显示 52 / 52');

    fireEvent.click(screen.getByTestId('filter-width-20'));
    fireEvent.click(screen.getByTestId('filter-height-10'));
    const dimCount = screen.getByTestId('gallery-count').textContent ?? '';
    expect(dimCount).not.toContain('显示 0 / 52');
    expect(dimCount).not.toContain('显示 52 / 52');

    // Reset & search special tag 拱门
    fireEvent.click(screen.getByTestId('gallery-reset-filters'));
    fireEvent.click(screen.getByTestId('quick-chip-arch'));
    expect(screen.getByTestId('gallery-count')).toHaveTextContent('显示 1 / 52');

    // Search Sutera Pekin venue
    fireEvent.change(screen.getByTestId('gallery-search-input'), {
      target: { value: 'Sutera Pekin' },
    });
    const suteraCount = screen.getByTestId('gallery-count').textContent ?? '';
    expect(suteraCount).not.toContain('显示 0 / 52');

    // Mobile Scheme A controls: open & close filter bottom sheet, toggle 2-col -> 1-col grid
    fireEvent.click(screen.getByTestId('mobile-filter-open-btn'));
    expect(await screen.findByTestId('mobile-filter-sheet')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('mobile-filter-apply-btn'));
    expect(screen.queryByTestId('mobile-filter-sheet')).not.toBeInTheDocument();

    const grid = screen.getByTestId('gallery-cards-grid');
    expect(grid.className).toContain('grid-cols-2');
    fireEvent.click(screen.getByTestId('mobile-cols-toggle'));
    expect(screen.getByTestId('gallery-cards-grid').className).toContain('grid-cols-1');
  });
});
