import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AtelierProvider, useAtelier } from '../context/AtelierContext';
import { IndexedDbAdapter } from '../storage/IndexedDbAdapter';

function deleteDb(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

describe('AtelierContext', () => {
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

  function renderAtelierHook(adapter?: IndexedDbAdapter) {
    const testAdapter = adapter ?? new IndexedDbAdapter();
    openedAdapters.push(testAdapter);
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AtelierProvider adapter={testAdapter}>{children}</AtelierProvider>
    );
    return {
      adapter: testAdapter,
      ...renderHook(() => useAtelier(), { wrapper }),
    };
  }

  it('defaults to zh-CN, switches languages cleanly, and isolates inline text updates per language', async () => {
    const { result, adapter } = renderAtelierHook();
    await waitFor(() => expect(result.current.isReady).toBe(true));

    expect(result.current.lang).toBe('zh-CN');
    expect(result.current.portfolioWorks).toHaveLength(52);
    expect(result.current.comparePairs).toHaveLength(2);

    await act(async () => {
      await result.current.updateTexts('home.headline', '新山定制极简婚礼空间');
    });
    expect(result.current.config.texts['home.headline']['zh-CN']).toBe('新山定制极简婚礼空间');
    expect(result.current.config.texts['home.headline'].en).not.toBe('新山定制极简婚礼空间');

    act(() => {
      result.current.setLang('en');
    });
    expect(result.current.lang).toBe('en');
    expect(document.documentElement.lang).toBe('en');

    const persistedConfig = await adapter.getSiteConfig();
    expect(persistedConfig.texts['home.headline']['zh-CN']).toBe('新山定制极简婚礼空间');
  });

  it('manages admin auth, entrance session lifecycle, and inquiry cart CRUD', async () => {
    const { result } = renderAtelierHook();
    await waitFor(() => expect(result.current.isReady).toBe(true));

    expect(result.current.isAdmin).toBe(false);
    let loginSuccess = false;
    act(() => {
      loginSuccess = result.current.loginAdmin('wrong-password');
    });
    expect(loginSuccess).toBe(false);
    act(() => {
      loginSuccess = result.current.loginAdmin('ultimate888');
    });
    expect(loginSuccess).toBe(true);
    expect(result.current.isAdmin).toBe(true);

    act(() => {
      result.current.logoutAdmin();
    });
    expect(result.current.isAdmin).toBe(false);

    expect(result.current.showEntrance).toBe(true);
    act(() => {
      result.current.dismissEntrance();
    });
    expect(result.current.showEntrance).toBe(false);
    expect(sessionStorage.getItem('ultimate_entrance_seen')).toBe('1');

    act(() => {
      result.current.replayEntrance();
    });
    expect(result.current.showEntrance).toBe(true);

    act(() => {
      result.current.addToInquiry({
        id: 'pkg-a',
        type: 'package',
        title: '配套 A',
        detail: '基础配套',
        priceText: 'RM 6,800',
        numericRm: 6800,
      });
      result.current.addToInquiry({
        id: 'pkg-a',
        type: 'package',
        title: '配套 A',
        detail: '基础配套',
        priceText: 'RM 6,800',
        numericRm: 6800,
      });
    });
    expect(result.current.inquiryCart).toHaveLength(1);
    expect(result.current.inquiryCart[0].quantity).toBe(2);

    act(() => {
      result.current.updateInquiryQuantity('pkg-a', 1);
    });
    expect(result.current.inquiryCart[0].quantity).toBe(1);

    act(() => {
      result.current.clearInquiry();
    });
    expect(result.current.inquiryCart).toHaveLength(0);
  });

  it('logs visitor unlocks to IndexedDB and fires V7 no-cors sheetsWebhookUrl POST', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchMock;

    try {
      const { result } = renderAtelierHook();
      await waitFor(() => expect(result.current.isReady).toBe(true));

      expect(result.current.unlockedPricing).toBe(false);

      await act(async () => {
        await result.current.unlockPricing({
          name: 'Wei Jie',
          email: 'weijie@gmail.com',
          source: 'fallback_ua',
          inAppBrowser: 'whatsapp',
          action: 'unlock_pricing',
          quote: 'Viewed Package C',
        });
      });

      expect(result.current.unlockedPricing).toBe(true);
      expect(result.current.visitorLogs).toHaveLength(1);
      expect(result.current.visitorLogs[0]).toMatchObject({
        name: 'Wei Jie',
        email: 'weijie@gmail.com',
        source: 'fallback_ua',
        inAppBrowser: 'whatsapp',
        syncedToSheets: true,
      });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [calledUrl, calledInit] = fetchMock.mock.calls[0];
      expect(calledUrl).toBe(result.current.config.authConfig.sheetsWebhookUrl);
      expect(calledInit).toMatchObject({
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      });
      expect(JSON.parse(String(calledInit?.body))).toEqual({
        name: 'Wei Jie',
        email: 'weijie@gmail.com',
        action: 'unlock_pricing',
        quote: 'Viewed Package C',
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
