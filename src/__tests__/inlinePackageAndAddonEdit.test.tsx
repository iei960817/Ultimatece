import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

describe('Inline Customization of Packages & Add-ons in Admin Mode', () => {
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
    while (openedAdapters.length > 0) {
      openedAdapters.pop()?.close();
    }
  });

  function renderAdminPackages() {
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

  it('allows inline editing of package name, price, item copy, photo upload, and add/delete package', async () => {
    const { adapter } = renderAdminPackages();
    await adapter.init();

    // Open Studio Drawer & turn off Gmail gate so packages render directly
    fireEvent.click(await screen.findByTestId('admin-open-drawer-btn'));
    fireEvent.click(screen.getByTestId('admin-tab-settings'));
    fireEvent.click(screen.getByTestId('admin-toggle-gmail-gate'));
    fireEvent.click(screen.getByTestId('admin-drawer-close'));

    expect(await screen.findByTestId('wedding-package-explorer')).toBeInTheDocument();

    // 1. Inline edit Package D name
    fireEvent.click(screen.getByTestId('active-package-title'));
    const nameInput = await screen.findByTestId('inline-value-input');
    fireEvent.change(nameInput, { target: { value: '旗舰高定系列 D+' } });
    fireEvent.click(screen.getByTestId('inline-value-save'));

    await waitFor(() => {
      expect(screen.queryByTestId('inline-value-input')).not.toBeInTheDocument();
      expect(screen.getByTestId('active-package-title')).toHaveTextContent('旗舰高定系列 D+');
    });

    // 2. Inline edit Package D price
    fireEvent.click(screen.getByTestId('active-package-price'));
    const priceInput = await screen.findByTestId('inline-value-input');
    fireEvent.change(priceInput, { target: { value: '21800' } });
    fireEvent.click(screen.getByTestId('inline-value-save'));

    await waitFor(() => {
      expect(screen.queryByTestId('inline-value-input')).not.toBeInTheDocument();
      expect(screen.getByTestId('active-package-price')).toHaveTextContent('RM 21,800');
    });

    // 3. Inline edit item explanation & upload a new photo on active item
    fireEvent.click(screen.getByTestId('package-preview-desc'));
    const descInput = await screen.findByTestId('inline-value-input');
    fireEvent.change(descInput, { target: { value: '全新升级 8ft 花艺圆台实景说明' } });
    fireEvent.click(screen.getByTestId('inline-value-save'));

    await waitFor(() => {
      expect(screen.queryByTestId('inline-value-input')).not.toBeInTheDocument();
      expect(screen.getByTestId('package-preview-desc')).toHaveTextContent(
        '全新升级 8ft 花艺圆台实景说明'
      );
    });

    const addPhotoInput = screen.getByTestId('admin-pkg-add-photo');
    const mockFile = new File([new Uint8Array([1, 2, 3, 4])], 'custom-stage.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(addPhotoInput, { target: { files: [mockFile] } });

    await waitFor(() => {
      expect(screen.getByTestId('package-photo-counter')).toHaveTextContent('4 / 4');
    });

    // 4. Add a new custom package & then delete it
    fireEvent.click(screen.getByTestId('admin-add-package-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('active-package-title')).toHaveTextContent('新定制配套 4');
    });

    fireEvent.click(screen.getByTestId('admin-delete-package-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('active-package-title')).toHaveTextContent('配套 A');
    });
  });

  it('allows adding, editing, uploading photos onto, and deleting Add-on items directly', async () => {
    const { adapter } = renderAdminPackages();
    await adapter.init();

    fireEvent.click(await screen.findByTestId('admin-open-drawer-btn'));
    fireEvent.click(screen.getByTestId('admin-tab-settings'));
    fireEvent.click(screen.getByTestId('admin-toggle-gmail-gate'));
    fireEvent.click(screen.getByTestId('admin-drawer-close'));

    // Switch to Add-ons tab
    fireEvent.click(await screen.findByTestId('packages-tab-addons'));
    expect(await screen.findByTestId('addons-catalog-panel')).toBeInTheDocument();

    // Create a new add-on
    fireEvent.click(screen.getByTestId('admin-add-addon-btn'));
    expect(await screen.findByText('全新附加布置项目')).toBeInTheDocument();

    // Edit an existing add-on price & name
    fireEvent.click(screen.getByTestId('addon-name-addon-walkway-c'));
    const addonNameInput = await screen.findByTestId('inline-value-input');
    fireEvent.change(addonNameInput, { target: { value: '定制迎宾走道花艺 (新版)' } });
    fireEvent.click(screen.getByTestId('inline-value-save'));

    await waitFor(() => {
      expect(screen.queryByTestId('inline-value-input')).not.toBeInTheDocument();
      expect(screen.getByTestId('addon-name-addon-walkway-c')).toHaveTextContent(
        '定制迎宾走道花艺 (新版)'
      );
    });

    fireEvent.click(screen.getByTestId('addon-price-addon-walkway-c'));
    const addonPriceInput = await screen.findByTestId('inline-value-input');
    fireEvent.change(addonPriceInput, { target: { value: 'RM 2,200' } });
    fireEvent.click(screen.getByTestId('inline-value-save'));

    await waitFor(() => {
      expect(screen.queryByTestId('inline-value-input')).not.toBeInTheDocument();
      expect(screen.getByTestId('addon-price-addon-walkway-c')).toHaveTextContent('RM 2,200');
    });

    // Upload a photo onto the add-on card and then delete it
    const photoInput = screen.getByTestId('addon-upload-photo-addon-walkway-c');
    const mockAddonImg = new File([new Uint8Array([5, 6, 7, 8])], 'walkway.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(photoInput, { target: { files: [mockAddonImg] } });

    expect(await screen.findByTestId('addon-delete-photo-addon-walkway-c')).toBeInTheDocument();

    // Delete the add-on item itself
    fireEvent.click(screen.getByTestId('addon-delete-addon-walkway-c'));
    await waitFor(() => {
      expect(screen.queryByTestId('addon-card-addon-walkway-c')).not.toBeInTheDocument();
    });
  });
});
