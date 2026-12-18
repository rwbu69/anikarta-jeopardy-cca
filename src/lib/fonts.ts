import type { GameSettings } from '../types/game';
import { getMediaRecord, isIdbUri } from './mediaDb';

export type FontPresetId = 'default' | 'system' | 'serif' | 'mono' | 'custom';

export const FONT_PRESETS: Record<Exclude<FontPresetId, 'custom'>, { label: string; heading: string; body: string }> = {
  default: {
    label: 'Anisong Default (Fredoka + Nunito)',
    heading: "'Fredoka', cursive, sans-serif",
    body: "'Nunito', sans-serif"
  },
  system: {
    label: 'System Clean (OS Native)',
    heading: "system-ui, -apple-system, 'Segoe UI', sans-serif",
    body: "system-ui, -apple-system, 'Segoe UI', sans-serif"
  },
  serif: {
    label: 'Classic Editorial (Georgia + Sans)',
    heading: "Georgia, 'Times New Roman', serif",
    body: "system-ui, -apple-system, 'Segoe UI', sans-serif"
  },
  mono: {
    label: 'Arcade Mono (DM Mono)',
    heading: "'DM Mono', monospace",
    body: "'DM Mono', monospace"
  }
};

const loadedFontCache = new Map<string, string>();

async function loadIdbFontFace(uri: string, role: 'heading' | 'body'): Promise<string | null> {
  if (!isIdbUri(uri) || typeof FontFace === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const cacheKey = `${role}:${uri}`;
  const cachedFamily = loadedFontCache.get(cacheKey);
  if (cachedFamily) return cachedFamily;

  const record = await getMediaRecord(uri);
  if (!record) return null;

  const familyName = `AnisongCustom_${role}_${record.id.replace(/[^a-zA-Z0-9_]/g, '')}`;
  const buffer = await record.blob.arrayBuffer();
  const face = new FontFace(familyName, buffer);
  await face.load();
  document.fonts.add(face);
  loadedFontCache.set(cacheKey, familyName);
  return `'${familyName}', sans-serif`;
}

export async function applyFontsToDocument(settings?: Partial<GameSettings>): Promise<void> {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const preset = settings?.fontPreset || 'default';

  if (preset !== 'custom') {
    const chosen = FONT_PRESETS[preset] || FONT_PRESETS.default;
    root.style.setProperty('--font-heading', chosen.heading);
    root.style.setProperty('--font-body', chosen.body);
    return;
  }

  let headingFont = settings?.customHeadingFont?.trim()
    ? `'${settings.customHeadingFont.trim()}', sans-serif`
    : FONT_PRESETS.default.heading;

  let bodyFont = settings?.customBodyFont?.trim()
    ? `'${settings.customBodyFont.trim()}', sans-serif`
    : FONT_PRESETS.default.body;

  if (settings?.customHeadingFontUri) {
    try {
      const loaded = await loadIdbFontFace(settings.customHeadingFontUri, 'heading');
      if (loaded) headingFont = loaded;
    } catch {
      // Fall back to preset/system font if custom font fails to decode
    }
  }

  if (settings?.customBodyFontUri) {
    try {
      const loaded = await loadIdbFontFace(settings.customBodyFontUri, 'body');
      if (loaded) bodyFont = loaded;
    } catch {
      // Fall back to preset/system font if custom font fails to decode
    }
  }

  root.style.setProperty('--font-heading', headingFont);
  root.style.setProperty('--font-body', bodyFont);
}
