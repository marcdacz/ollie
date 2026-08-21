import { invoke } from '@tauri-apps/api/core';
import { defaultCatPreferences, isCatPreferences, type CatPreferences } from './cat';

export interface OllieDesktopApi {
  getCatPreferences(): Promise<CatPreferences>;
  saveCatPreferences(preferences: CatPreferences): Promise<void>;
}

const PREFERENCES_STORAGE_KEY = 'ollie.cat-preferences.v1';

export const browserDesktopApi: OllieDesktopApi = {
  async getCatPreferences() {
    try {
      const saved = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : null;
      return isCatPreferences(parsed) ? parsed : defaultCatPreferences;
    } catch {
      return defaultCatPreferences;
    }
  },
  async saveCatPreferences(preferences) {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
  },
};

const tauriDesktopApi: OllieDesktopApi = {
  getCatPreferences: () => invoke<CatPreferences>('get_cat_preferences'),
  saveCatPreferences: (preferences) => invoke<void>('save_cat_preferences', { preferences }),
};

export function getDesktopApi(): OllieDesktopApi {
  return '__TAURI_INTERNALS__' in window ? tauriDesktopApi : browserDesktopApi;
}
