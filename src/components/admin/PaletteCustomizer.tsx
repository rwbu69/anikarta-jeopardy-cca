import React, { useState } from 'react';
import { Check, Palette, Plus, Trash2 } from 'lucide-react';
import type { ColorPalette } from '../../types/game';
import { DEFAULT_PALETTE, isValidHex, normalizeHex } from '../../lib/palette';
import { Button } from '../ui';
import { ConfirmationDialog } from '../modals/ConfirmationDialog';

interface PaletteCustomizerProps {
  activePaletteId?: string;
  customPalettes?: ColorPalette[];
  onSelectPalette: (paletteId: string) => void;
  onSavePalettes: (palettes: ColorPalette[], activeId?: string) => void;
}

const COLOR_FIELDS: { key: keyof ColorPalette['colors']; label: string }[] = [
  { key: 'bgPage', label: 'Latar Halaman' },
  { key: 'bgSurface', label: 'Kartu & Panel' },
  { key: 'textMain', label: 'Teks Utama' },
  { key: 'accentPrimary', label: 'Tombol Utama' },
  { key: 'accentRose', label: 'Aksen Utama' },
  { key: 'borderPastel', label: 'Garis Batas' },
];

export const PaletteCustomizer: React.FC<PaletteCustomizerProps> = ({
  activePaletteId = DEFAULT_PALETTE.id,
  customPalettes = [],
  onSelectPalette,
  onSavePalettes
}) => {
  const allPalettes = [DEFAULT_PALETTE, ...customPalettes];
  const currentPalette = allPalettes.find((p) => p.id === activePaletteId) ?? DEFAULT_PALETTE;

  const [draftName, setDraftName] = useState('Palet Kustom');
  const [pendingDeletePalette, setPendingDeletePalette] = useState<{ id: string; name: string } | null>(null);
  const [draftColors, setDraftColors] = useState<ColorPalette['colors']>({ ...currentPalette.colors });

  const handleColorChange = (key: keyof ColorPalette['colors'], val: string) => {
    setDraftColors(prev => ({ ...prev, [key]: val }));
  };

  const handleSaveNewPalette = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedColors: ColorPalette['colors'] = {
      bgPage: isValidHex(draftColors.bgPage) ? normalizeHex(draftColors.bgPage) : DEFAULT_PALETTE.colors.bgPage,
      bgSurface: isValidHex(draftColors.bgSurface) ? normalizeHex(draftColors.bgSurface) : DEFAULT_PALETTE.colors.bgSurface,
      textMain: isValidHex(draftColors.textMain) ? normalizeHex(draftColors.textMain) : DEFAULT_PALETTE.colors.textMain,
      accentPrimary: isValidHex(draftColors.accentPrimary) ? normalizeHex(draftColors.accentPrimary) : DEFAULT_PALETTE.colors.accentPrimary,
      accentRose: isValidHex(draftColors.accentRose) ? normalizeHex(draftColors.accentRose) : DEFAULT_PALETTE.colors.accentRose,
      borderPastel: isValidHex(draftColors.borderPastel) ? normalizeHex(draftColors.borderPastel) : DEFAULT_PALETTE.colors.borderPastel,
    };

    const newPalette: ColorPalette = {
      id: `pal_${Date.now()}`,
      name: draftName.trim() || `Palet ${customPalettes.length + 1}`,
      colors: cleanedColors,
    };

    const nextList = [...customPalettes, newPalette];
    onSavePalettes(nextList, newPalette.id);
    setDraftName('Palet Kustom');
  };

  const handleDeletePalette = (id: string) => {
    const nextList = customPalettes.filter((p) => p.id !== id);
    const nextActive = activePaletteId === id ? DEFAULT_PALETTE.id : activePaletteId;
    onSavePalettes(nextList, nextActive);
  };

  return (
    <div className="vn-panel" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <Palette size={20} color="var(--color-accent-rose)" />
        <h3
          className="font-display"
          style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}
          title="Pakai palet bawaan Warna Anikarta atau buat & simpan palet sendiri pakai kode Hex / Eyedropper"
        >
          Color Palette
        </h3>
      </div>

      {/* Saved Palettes List */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px', marginBottom: '22px' }}>
        {allPalettes.map((pal) => {
          const isActive = pal.id === activePaletteId;
          return (
            <div
              key={pal.id}
              className="vn-panel-card"
              style={{
                padding: '12px 14px',
                border: isActive ? '2px solid var(--color-accent-rose)' : '1.5px solid var(--border-pastel)',
                background: isActive ? 'var(--color-accent-rose-soft)' : 'var(--bg-card)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)' }}>{pal.name}</strong>
                {!pal.isBuiltIn && (
                  <button
                    type="button"
                    onClick={() => setPendingDeletePalette({ id: pal.id, name: pal.name })}
                    title="Hapus Palet"
                    style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', padding: '2px' }}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              {/* Color Swatches */}
              <div style={{ display: 'flex', gap: '6px' }}>
                {Object.values(pal.colors).map((hex, i) => (
                  <span
                    key={i}
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '6px',
                      backgroundColor: hex,
                      border: '1px solid rgba(0,0,0,0.12)'
                    }}
                    title={hex}
                  />
                ))}
              </div>

              <Button
                type="button"
                variant={isActive ? 'rose' : 'secondary'}
                size="sm"
                onClick={() => {
                  onSelectPalette(pal.id);
                  setDraftColors({ ...pal.colors });
                }}
              >
                {isActive && <Check size={14} />}
                <span>{isActive ? 'Active' : 'Use'}</span>
              </Button>
            </div>
          );
        })}
      </div>

      {/* Create New Custom Palette Form */}
      <form
        onSubmit={handleSaveNewPalette}
        style={{
          padding: '18px',
          borderRadius: 'var(--border-radius-sm)',
          background: 'var(--bg-card-soft)',
          border: '1.5px solid var(--border-pastel)'
        }}
      >
        <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: '12px', color: 'var(--text-main)' }}>
          New Palette
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label className="form-label">Nama Palet</label>
          <input
            type="text"
            className="form-input"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="Misal: Sakura Night, Matcha Latte"
            required
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '16px' }}>
          {COLOR_FIELDS.map(({ key, label }) => {
            const val = draftColors[key];
            const pickerVal = isValidHex(val) ? val : '#FFFFFF';
            return (
              <div key={key}>
                <label className="form-label" style={{ fontSize: '0.8rem' }}>{label}</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={pickerVal}
                    onChange={(e) => handleColorChange(key, e.target.value.toUpperCase())}
                    title={`Pilih warna / Eyedropper untuk ${label}`}
                    style={{
                      width: '38px',
                      height: '38px',
                      padding: '2px',
                      border: '1.5px solid var(--border-pastel)',
                      borderRadius: '8px',
                      background: '#FFF',
                      cursor: 'pointer'
                    }}
                  />
                  <input
                    type="text"
                    className="form-input font-mono"
                    value={val}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                    placeholder="#FAF7F2"
                    maxLength={7}
                    style={{ padding: '8px 10px', fontSize: '0.88rem' }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <Button type="submit" variant="primary" icon={<Plus size={16} />}>
          Save Palette
        </Button>
      </form>
      <ConfirmationDialog
        open={!!pendingDeletePalette}
        title="Hapus palet?"
        description={
          pendingDeletePalette
            ? `Palet "${pendingDeletePalette.name}" akan dihapus dan palet aktif akan kembali ke Warna Anikarta.`
            : ''
        }
        confirmLabel="Hapus Palet"
        onCancel={() => setPendingDeletePalette(null)}
        onConfirm={() => {
          if (pendingDeletePalette) handleDeletePalette(pendingDeletePalette.id);
          setPendingDeletePalette(null);
        }}
      />
    </div>
  );
};
