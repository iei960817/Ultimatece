import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AtelierProvider, useAtelier } from '../context/AtelierContext';
import { AboutPage } from '../pages/AboutPage';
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

function LangSwitcherHelper() {
  const { lang, setLang } = useAtelier();
  return (
    <button
      type="button"
      data-testid="test-lang-switch"
      onClick={() => setLang(lang === 'zh-CN' ? 'en' : 'zh-CN')}
    >
      {lang}
    </button>
  );
}

describe('AboutPage', () => {
  const openedAdapters: IndexedDbAdapter[] = [];

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await deleteDb('ultimate_wedding_atelier_db');
  });

  afterEach(() => {
    while (openedAdapters.length > 0) {
      openedAdapters.pop()?.close();
    }
  });

  function renderAbout(onNavigate = vi.fn()) {
    const adapter = new IndexedDbAdapter();
    openedAdapters.push(adapter);
    return {
      adapter,
      onNavigate,
      ...render(
        <AtelierProvider adapter={adapter}>
          <LangSwitcherHelper />
          <AboutPage onNavigate={onNavigate} />
        </AtelierProvider>
      ),
    };
  }

  it('renders R1 Johor Bahru brand story, 3 pillars, JB coordinates, and real contact/social links', () => {
    renderAbout();

    const text = document.body.textContent ?? '';
    expect(text).toContain('Ultimate Creation Event');
    expect(text).toContain('Johor Bahru');
    expect(text).toContain('1.4927° N / 103.7414° E');
    expect(text).toContain('01 / 3D 立体视觉预演');
    expect(text).toContain('02 / 定制花艺、气球与甜品美学');
    expect(text).toContain('03 / 仪式特效与 Instant Print');
    expect(text).toContain('33A, Jalan Sutera Merah 3, Taman Sutera, 81200 Johor Bahru, Johor, Malaysia');

    const waLink = screen.getByRole('link', { name: /\+60 18-380 4928/ });
    expect(waLink).toHaveAttribute('href', 'https://wa.me/60183804928');

    const emailLink = screen.getByRole('link', { name: /hello@ultimatecreationevent.com/ });
    expect(emailLink).toHaveAttribute('href', 'mailto:hello@ultimatecreationevent.com');

    const igLink = screen.getByRole('link', { name: /Instagram/ });
    expect(igLink).toHaveAttribute('href', 'https://www.instagram.com/ultimatecreationevent/?hl=en');

    const fbLink = screen.getByRole('link', { name: /Facebook/ });
    expect(fbLink).toHaveAttribute('href', 'https://www.facebook.com/ultimatecreationevent/');

    expect(document.querySelector('img')).toHaveAttribute('src', '/assets/portfolio/work-35.webp');

    expect(EMOJI_REGEX.test(text)).toBe(false);
    expect(text).not.toContain('Kuala Lumpur');
    expect(text).not.toContain('3.1416');
  });

  it('switches to English R1 copy and supports admin inline editing of about.headline', async () => {
    sessionStorage.setItem('ultimate_admin_session', '1');
    renderAbout();

    fireEvent.click(screen.getByTestId('test-lang-switch'));
    expect(screen.getByTestId('inline-editable-about.headline')).toHaveTextContent(
      'Translating 3D spatial blueprints into Johor Bahru reception realities'
    );
    expect(screen.getByTestId('inline-editable-about.pillar1Title')).toHaveTextContent(
      '01 / 3D Visual Mock-ups'
    );

    fireEvent.click(screen.getByTestId('inline-editable-about.headline'));
    const input = await screen.findByTestId('inline-editor-input');
    fireEvent.change(input, { target: { value: 'Johor Bahru 3D-to-Reality Wedding Atelier' } });
    fireEvent.click(screen.getByTestId('inline-editor-save'));

    await waitFor(() => {
      expect(screen.getByTestId('inline-editable-about.headline')).toHaveTextContent(
        'Johor Bahru 3D-to-Reality Wedding Atelier'
      );
    });
  });
});
