import type { ColorPalette } from '../types/game';

export const DEFAULT_PALETTE: ColorPalette = {
  id: 'warna_anikarta',
  name: 'Warna Anikarta',
  isBuiltIn: true,
  colors: {
    bgPage: '#FAF7F2',
    bgSurface: '#FFFFFF',
    textMain: '#423229',
    accentPrimary: '#423229',
    accentRose: '#E57A93',
    borderPastel: '#EFE5D8',
  },
};

export function normalizeHex(hex: string): string {
  const trimmed = hex.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^[0-9A-Fa-f]{6}$/.test(trimmed)) return `#${trimmed.toUpperCase()}`;
  return trimmed;
}

export function isValidHex(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(hex.trim());
}

export function getActivePalette(activePaletteId?: string, customPalettes?: ColorPalette[]): ColorPalette {
  if (!activePaletteId || activePaletteId === DEFAULT_PALETTE.id) {
    return DEFAULT_PALETTE;
  }
  return customPalettes?.find((p) => p.id === activePaletteId) ?? DEFAULT_PALETTE;
}

export function applyPaletteToDocument(palette: ColorPalette) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { bgPage, bgSurface, textMain, accentPrimary, accentRose, borderPastel } = palette.colors;

  root.style.setProperty('--bg-page', bgPage);
  root.style.setProperty('--bg-surface', bgSurface);
  root.style.setProperty('--bg-card', bgSurface);
  root.style.setProperty('--text-main', textMain);
  root.style.setProperty('--color-accent-primary', accentPrimary);
  root.style.setProperty('--color-accent-rose', accentRose);
  root.style.setProperty('--border-pastel', borderPastel);
  root.style.setProperty('--border-pastel-focus', accentRose);
}
