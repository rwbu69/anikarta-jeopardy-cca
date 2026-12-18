import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { FONT_PRESETS, type FontPresetId } from '../../lib/fonts';
import { saveMediaFile } from '../../lib/mediaDb';
import { Button, FileUploadButton } from '../../components/ui';

export const FontSettingsPanel: React.FC = () => {
  const { settings, updateSettings } = useGameStore();

  return (
    <div className="panel" style={{ padding: '24px' }}>
      <h3 className="font-display" style={{ fontSize: '1.3rem', marginBottom: '14px' }}>
        Font & Tipografi (100% Offline)
      </h3>
      <div style={{ marginBottom: '14px' }}>
        <label className="form-label">Preset Font</label>
        <select
          className="form-input"
          value={settings.fontPreset || 'default'}
          onChange={(event) => updateSettings({ fontPreset: event.target.value as FontPresetId })}
        >
          {Object.entries(FONT_PRESETS).map(([id, preset]) => (
            <option key={id} value={id}>{preset.label}</option>
          ))}
          <option value="custom">Custom (System Font / Upload File)</option>
        </select>
      </div>

      {settings.fontPreset === 'custom' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', padding: '14px', borderRadius: '10px', background: 'var(--bg-card-soft)', border: '1.5px solid var(--border-pastel)' }}>
          <div>
            <label className="form-label">Heading Font (Nama OS / Upload)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Contoh: Segoe UI, Georgia"
              value={settings.customHeadingFont || ''}
              onChange={(event) => updateSettings({ customHeadingFont: event.target.value })}
              style={{ marginBottom: '8px' }}
            />
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <FileUploadButton
                accept=".ttf,.otf,.woff2,.woff"
                onFileSelect={async (file) => {
                  const uri = await saveMediaFile(file);
                  updateSettings({ customHeadingFontUri: uri });
                }}
              >
                Upload .ttf / .otf / .woff2
              </FileUploadButton>
              {settings.customHeadingFontUri && (
                <Button type="button" variant="ghost" size="sm" onClick={() => updateSettings({ customHeadingFontUri: undefined })}>
                  Reset File
                </Button>
              )}
            </div>
          </div>

          <div>
            <label className="form-label">Body Font (Nama OS / Upload)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Contoh: Segoe UI, Arial"
              value={settings.customBodyFont || ''}
              onChange={(event) => updateSettings({ customBodyFont: event.target.value })}
              style={{ marginBottom: '8px' }}
            />
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <FileUploadButton
                accept=".ttf,.otf,.woff2,.woff"
                onFileSelect={async (file) => {
                  const uri = await saveMediaFile(file);
                  updateSettings({ customBodyFontUri: uri });
                }}
              >
                Upload .ttf / .otf / .woff2
              </FileUploadButton>
              {settings.customBodyFontUri && (
                <Button type="button" variant="ghost" size="sm" onClick={() => updateSettings({ customBodyFontUri: undefined })}>
                  Reset File
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
