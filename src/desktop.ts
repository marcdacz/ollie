import type { PetPosition } from './pet';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';

/** The entire frontend contract for the first native desktop slice. */
export interface OllieDesktopApi {
  getPetPlacement(): Promise<PetPosition | null>;
  savePetPlacement(position: PetPosition): Promise<void>;
  presentPetMessage(message: string): Promise<void>;
  startPetDrag(): Promise<void>;
  hidePet(): Promise<void>;
}

export class OllieDesktopError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OllieDesktopError';
  }
}

const PLACEMENT_STORAGE_KEY = 'ollie.pet-placement.v1';

function isPetPosition(value: unknown): value is PetPosition {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return typeof candidate.x === 'number' && typeof candidate.y === 'number';
}

/**
 * Keeps Storybook and the standalone browser preview useful without a Rust app.
 * Tauri replaces this adapter; React only depends on the narrow interface above.
 */
export const browserDesktopApi: OllieDesktopApi = {
  async getPetPlacement() {
    try {
      const saved = window.localStorage.getItem(PLACEMENT_STORAGE_KEY);
      if (!saved) {
        return null;
      }

      const parsed: unknown = JSON.parse(saved);
      return isPetPosition(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },

  async savePetPlacement(position) {
    try {
      window.localStorage.setItem(PLACEMENT_STORAGE_KEY, JSON.stringify(position));
    } catch {
      throw new OllieDesktopError('Ollie could not remember that spot. Try again.');
    }
  },

  async presentPetMessage() {
    // The browser preview already owns the visible pet surface.
  },

  async startPetDrag() {
    // Browser previews use pointer movement inside their stage instead.
  },

  async hidePet() {
    // The browser preview already owns its hidden state.
  },
};

const tauriDesktopApi: OllieDesktopApi = {
  getPetPlacement: () => invoke<PetPosition | null>('get_pet_placement'),
  savePetPlacement: (position) => invoke<void>('save_pet_placement', { position }),
  presentPetMessage: (message) => invoke<void>('present_pet_message', { message }),
  startPetDrag: () => getCurrentWindow().startDragging(),
  hidePet: () => invoke<void>('hide_pet'),
};

export function getDesktopApi(): OllieDesktopApi {
  return '__TAURI_INTERNALS__' in window ? tauriDesktopApi : browserDesktopApi;
}
