export type CatCorner = 'bottom-left' | 'bottom-right';
export type CatThemeId = 'apricot' | 'midnight' | 'sage';

export interface CatPreferences {
  corner: CatCorner;
  theme: CatThemeId;
}

export interface CatTheme {
  id: CatThemeId;
  label: string;
  coat: string;
  eyes: string;
  paw: string;
  pad: string;
}

export const catThemes: readonly CatTheme[] = [
  { id: 'apricot', label: 'Slate', coat: '#87919e', eyes: '#050505', paw: '#778290', pad: '#ee9ab2' },
  { id: 'midnight', label: 'Midnight', coat: '#5d687a', eyes: '#050505', paw: '#4d5768', pad: '#bfa4d9' },
  { id: 'sage', label: 'Sage', coat: '#8ca29a', eyes: '#050505', paw: '#718981', pad: '#efa8b4' },
];

export const defaultCatPreferences: CatPreferences = { corner: 'bottom-right', theme: 'apricot' };

export function getCatTheme(themeId: CatThemeId) {
  return catThemes.find((theme) => theme.id === themeId) ?? catThemes[0];
}

export function isCatPreferences(value: unknown): value is CatPreferences {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    (candidate.corner === 'bottom-left' || candidate.corner === 'bottom-right') &&
    catThemes.some((theme) => theme.id === candidate.theme)
  );
}
