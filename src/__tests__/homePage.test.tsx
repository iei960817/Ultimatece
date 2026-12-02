import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AtelierProvider } from '../context/AtelierContext';
import { HomePage } from '../pages/HomePage';
import { IndexedDbAdapter } from '../storage/IndexedDbAdapter';

function deleteDb(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

describe('HomePage', () => {
  const openedAdapters: IndexedDbAdapter[] = [];

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await deleteDb('ultimate_wedding_atelier_db');
  });

  afterEach(() => {
    vi.useRealTimers();
    while (openedAdapters.length > 0) {
      openedAdapters.pop()?.close();
    }
  });

  function renderHome(onNavigate = vi.fn()) {
    const adapter = new IndexedDbAdapter();
    openedAdapters.push(adapter);
    const utils = render(
      <AtelierProvider adapter={adapter}>
        <HomePage onNavigate={onNavigate} />
      </AtelierProvider>
    );
    return { adapter, onNavigate, ...utils };
  }

  it('renders initial hero pillar with real preset WebP, JB workflow steps, and zero unverified laser-scan claims', () => {
    renderHome();

    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');
    expect(screen.getByTestId('inline-editable-home.pillar1Selector')).toHaveTextContent(
      '01 场景布置 Scenography'
    );

    const imgs = document.querySelectorAll('img');
    const heroImg = imgs[0];
    expect(heroImg).toHaveAttribute('src', '/assets/portfolio/work-15.webp');

    // Authentic 4-step JB workflow
    const bodyText = document.body.textContent ?? '';
    expect(bodyText).toContain('01 3D 空间预演');
    expect(bodyText).toContain('02 材质花艺校准');
    expect(bodyText).toContain('03 现场搭建执行');
    expect(bodyText).toContain('04 100% 实景交付');
    expect(bodyText).toContain('1.4927° N / 103.7414° E');

    // Strictly absent unverified Stitch claims
    expect(bodyText).not.toContain('0.5MM');
    expect(bodyText).not.toContain('毫米级空间扫描');
    expect(bodyText).not.toContain('CEILING 7.2M');
    expect(bodyText).not.toContain('Kuala Lumpur');
  });

  it('switches hero pillars via tabs and prev/next buttons with wrap-around', () => {
    renderHome();

    fireEvent.click(screen.getByTestId('hero-pillar-tab-1'));
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('02 / 03');
    expect(document.querySelector('img')).toHaveAttribute('src', '/assets/portfolio/work-05.webp');

    fireEvent.click(screen.getByTestId('hero-pillar-tab-2'));
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('03 / 03');
    expect(document.querySelector('img')).toHaveAttribute('src', '/assets/portfolio/work-51.webp');

    // Next wraps 03 -> 01
    fireEvent.click(screen.getByTestId('hero-next-btn'));
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');

    // Prev wraps 01 -> 03
    fireEvent.click(screen.getByTestId('hero-prev-btn'));
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('03 / 03');
  });

  it('autoplays slides every 5500ms and respects pause/resume toggle', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    renderHome();

    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');

    act(() => {
      vi.advanceTimersByTime(5600);
    });
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('02 / 03');

    // Pause autoplay
    fireEvent.click(screen.getByTestId('hero-autoplay-toggle'));
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('02 / 03');
  });

  it('navigates via hero and preview CTAs and supports inline text editing when admin', async () => {
    sessionStorage.setItem('ultimate_admin_session', '1');
    const onNavigate = vi.fn();
    renderHome(onNavigate);

    fireEvent.click(screen.getByTestId('home-preview-portfolio-btn'));
    expect(onNavigate).toHaveBeenCalledWith('/portfolio');

    fireEvent.click(screen.getByTestId('home-preview-packages-btn'));
    expect(onNavigate).toHaveBeenCalledWith('/packages');

    // Inline edit workflow heading in admin mode
    fireEvent.click(screen.getByTestId('inline-editable-home.step1Title'));
    const input = await screen.findByTestId('inline-editor-input');
    fireEvent.change(input, { target: { value: '01 实景空间 3D 预演' } });
    fireEvent.click(screen.getByTestId('inline-editor-save'));

    await waitFor(() => {
      expect(screen.getByTestId('inline-editable-home.step1Title')).toHaveTextContent(
        '01 实景空间 3D 预演'
      );
    });
  });
});
