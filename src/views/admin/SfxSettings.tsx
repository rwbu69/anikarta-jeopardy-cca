import React from 'react';
import { CheckCircle2, Clock, Music, TimerOff, Trophy, Volume2, VolumeX, XCircle } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { sound } from '../../lib/soundEngine';
import { Button } from '../../components/ui';

export const SfxSettings: React.FC = () => {
  const { settings, updateSettings } = useGameStore();

  const preview = (play: () => void, duration = 500) => {
    const previouslyEnabled = sound.getEnabled();
    sound.setEnabled(true);
    play();
    if (!previouslyEnabled) setTimeout(() => sound.setEnabled(false), duration);
  };

  return (
    <div className="vn-panel" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <Music size={22} color="var(--color-accent-rose)" />
        <h3 className="font-display" style={{ fontSize: '1.3rem' }}>Efek Suara (SFX)</h3>
      </div>
      <div className="vn-panel-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
          {settings.sfxEnabled ? <Volume2 size={20} color="var(--color-success)" /> : <VolumeX size={20} />}
          <span>{settings.sfxEnabled ? 'SFX aktif' : 'SFX nonaktif'}</span>
        </div>
        <Button variant={settings.sfxEnabled ? 'success' : 'primary'} onClick={() => updateSettings({ sfxEnabled: !settings.sfxEnabled })}>
          {settings.sfxEnabled ? 'Matikan SFX' : 'Aktifkan SFX'}
        </Button>
      </div>
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
          <label className="form-label">Volume Suara SFX</label>
          <span className="font-mono" style={{ fontWeight: 700 }}>{Math.round((settings.sfxVolume ?? 0.7) * 100)}%</span>
        </div>
        <input type="range" className="progress-slider" min={0} max={1} step={0.05} value={settings.sfxVolume ?? 0.7} onChange={(event) => updateSettings({ sfxVolume: parseFloat(event.target.value) })} />
      </div>
      <div style={{ marginBottom: '24px' }}>
        <label className="form-label" style={{ marginBottom: '10px' }}>Profil Suara</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          {[
            { id: 'arcade', title: 'Arcade Synth', desc: 'Nada synthesizer retro 8-bit' },
            { id: 'gameshow', title: 'Classic Gameshow', desc: 'Nada klasik acara permainan' },
            { id: 'minimal', title: 'Minimal Acoustic', desc: 'Klik marimba halus' }
          ].map(profile => (
            <button
              key={profile.id}
              type="button"
              className="vn-panel-card"
              style={{ padding: '14px 18px', textAlign: 'left', cursor: 'pointer', border: settings.sfxProfile === profile.id ? '2px solid var(--color-accent-rose)' : '2px solid var(--border-warm)' }}
              onClick={() => updateSettings({ sfxProfile: profile.id as 'arcade' | 'gameshow' | 'minimal' })}
            >
              <div style={{ fontWeight: 800 }}>{profile.title}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-sub)', marginTop: '4px' }}>{profile.desc}</div>
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <Button variant="secondary" size="sm" icon={<CheckCircle2 size={14} />} onClick={() => preview(() => sound.playCorrect())}>Jawaban Benar</Button>
        <Button variant="secondary" size="sm" icon={<XCircle size={14} />} onClick={() => preview(() => sound.playWrong())}>Jawaban Salah</Button>
        <Button variant="secondary" size="sm" icon={<Clock size={14} />} onClick={() => preview(() => sound.playTick())}>Detak Jam</Button>
        <Button variant="secondary" size="sm" icon={<TimerOff size={14} />} onClick={() => preview(() => sound.playTimeUp())}>Waktu Habis</Button>
        <Button variant="rose" size="sm" icon={<Trophy size={14} />} onClick={() => preview(() => sound.playFanfare(), 800)}>Fanfare Juara</Button>
      </div>
    </div>
  );
};
