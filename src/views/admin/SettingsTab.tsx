import React from 'react';
import { PaletteCustomizer } from '../../components/admin/PaletteCustomizer';
import { useGameStore } from '../../store/useGameStore';
import { saveMediaFile, useMediaUrl } from '../../lib/mediaDb';
import { Smile } from 'lucide-react';
import { Button, FileUploadButton } from '../../components/ui';
import { SfxSettings } from './SfxSettings';
import { FontSettingsPanel } from './FontSettingsPanel';

export const SettingsTab: React.FC = () => {
  const { settings, updateSettings } = useGameStore();
  const { url: mascotPreviewUrl } = useMediaUrl(settings.mascotImage);
  const { url: logoPreviewUrl } = useMediaUrl(settings.logoPath);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      <SfxSettings />

      <div className="panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <Smile size={22} color="var(--color-accent-rose)" />
          <h3 className="font-display" style={{ fontSize: '1.3rem' }}>Maskot & Tampilan</h3>
        </div>
        <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ background: 'var(--bg-card-soft)', padding: '16px', borderRadius: 'var(--border-radius)', border: '1.5px solid var(--border-pastel)', textAlign: 'center', minWidth: '180px' }}>
            <img src={mascotPreviewUrl || '/mascot.webp'} alt="Mascot Preview" style={{ height: '140px', width: 'auto' }} />
            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginTop: '8px' }}>
              <FileUploadButton
                accept="image/*"
                onFileSelect={async (file) => updateSettings({ mascotImage: await saveMediaFile(file) })}
              >
                Ganti
              </FileUploadButton>
              {settings.mascotImage && <Button variant="ghost" size="sm" onClick={() => updateSettings({ mascotImage: undefined })}>Reset</Button>}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: '280px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              ['showMascotNavbar', 'Tampilkan maskot di Navbar'],
              ['showMascotModal', 'Tampilkan maskot di dialog soal'],
              ['showMascotStage', 'Tampilkan maskot di Stage'],
              ['showMascotSetup', 'Tampilkan maskot saat setup']
            ].map(([key, label]) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600 }}>
                <input type="checkbox" checked={(settings as unknown as Record<string, boolean>)[key] !== false} onChange={(event) => updateSettings({ [key]: event.target.checked } as Partial<typeof settings>)} />
                {label}
              </label>
            ))}
          </div>
        </div>
      </div>

      <PaletteCustomizer
        activePaletteId={settings.activePaletteId}
        customPalettes={settings.customPalettes}
        onSelectPalette={(paletteId) => updateSettings({ activePaletteId: paletteId })}
        onSavePalettes={(palettes, activeId) => updateSettings({ customPalettes: palettes, ...(activeId ? { activePaletteId: activeId } : {}) })}
      />

      <FontSettingsPanel />

      <div className="panel" style={{ padding: '24px' }}>
        <h3 className="font-display" style={{ fontSize: '1.3rem', marginBottom: '18px' }}>Aturan Acara & Gameplay</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px', alignItems: 'end', marginBottom: '14px' }}>
          <div>
            <label className="form-label">Nama Acara / Judul Kuis</label>
            <input className="form-input" value={settings.eventTitle} onChange={(event) => updateSettings({ eventTitle: event.target.value })} />
          </div>
          <div>
            <label className="form-label">Logo / Ikon Acara</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {logoPreviewUrl && <img src={logoPreviewUrl} alt="Logo Acara" style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '8px' }} />}
              <FileUploadButton
                accept="image/*"
                onFileSelect={async (file) => updateSettings({ logoPath: await saveMediaFile(file) })}
              >
                Upload Logo
              </FileUploadButton>
              {settings.logoPath && (
                <Button variant="ghost" size="sm" onClick={() => updateSettings({ logoPath: undefined })}>
                  Reset
                </Button>
              )}
            </div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', marginBottom: '14px' }}>
          <div>
            <label className="form-label">Durasi Timer (detik)</label>
            <input type="number" className="form-input" value={settings.timerDuration} onChange={(event) => updateSettings({ timerDuration: parseInt(event.target.value, 10) || 20 })} />
          </div>
          <div>
            <label className="form-label">Suara Detak Timer</label>
            <select className="form-input" value={settings.timerSoundMode || 'last5'} onChange={(event) => updateSettings({ timerSoundMode: event.target.value as 'off' | 'last5' | 'every' })}>
              <option value="last5">5 Detik Terakhir</option>
              <option value="every">Setiap Detik</option>
              <option value="off">Mati</option>
            </select>
          </div>
          <div>
            <label className="form-label">Reveal Suspense</label>
            <select className="form-input" value={settings.revealSuspenseMs ?? 2000} onChange={(event) => updateSettings({ revealSuspenseMs: parseInt(event.target.value, 10) || 2000 })}>
              <option value={1000}>Quick (1s)</option>
              <option value={2000}>Normal (2s)</option>
              <option value={3000}>Dramatic (3s)</option>
            </select>
          </div>
          <div>
            <label className="form-label">Juara yang Ditampilkan</label>
            <select className="form-input" value={settings.winnerCount || 3} onChange={(event) => updateSettings({ winnerCount: parseInt(event.target.value, 10) || 3 })}>
              <option value={1}>Juara 1</option>
              <option value={2}>Juara 1 & 2</option>
              <option value={3}>Juara 1, 2, & 3</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {[
            ['showStageScoreboard', 'Tampilkan scoreboard di Stage', true],
            ['enableTieBreaker', 'Aktifkan tie-breaker', true],
            ['penaltyOnWrong', 'Kurangi poin saat jawaban salah', false]
          ].map(([key, label, defaultEnabled]) => (
            <label key={String(key)} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={defaultEnabled === true ? (settings as unknown as Record<string, boolean>)[String(key)] !== false : (settings as unknown as Record<string, boolean>)[String(key)] === true}
                onChange={(event) => updateSettings({ [String(key)]: event.target.checked } as Partial<typeof settings>)}
              />
              {label}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};
