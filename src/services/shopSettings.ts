import { ShopSettings } from '../types';
import { settingsApi } from './api';

// Shop details (invoice header/footer, default GST) loaded once after sign-in and
// cached on this PC so invoices still show them when the server is offline.
const CACHE_KEY = 'autogear_shop_settings';

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  shopName: 'AutoGear',
  tagline: 'Car Accessories & Services',
  defaultGstPercentage: 18,
};

type Listener = (s: ShopSettings) => void;
let current: ShopSettings = readCache();
const listeners = new Set<Listener>();

function readCache(): ShopSettings {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw
      ? { ...DEFAULT_SHOP_SETTINGS, ...JSON.parse(raw) }
      : DEFAULT_SHOP_SETTINGS;
  } catch {
    return DEFAULT_SHOP_SETTINGS;
  }
}

export const shopSettings = {
  get: () => current,

  set(next: ShopSettings) {
    current = { ...DEFAULT_SHOP_SETTINGS, ...next };
    localStorage.setItem(CACHE_KEY, JSON.stringify(current));
    listeners.forEach((l) => l(current));
  },

  /** Fetch from the server; keeps the cached copy if the server can't be reached. */
  async refresh() {
    try {
      shopSettings.set(await settingsApi.get());
    } catch {
      // offline or not signed in: keep cached values
    }
    return current;
  },

  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
