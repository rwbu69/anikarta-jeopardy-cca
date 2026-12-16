import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { AudioDropzone } from '../../components/admin/AudioDropzone';

export const AudienceTab: React.FC = () => {
  const { audienceQuestions, saveAudienceQuestions } = useGameStore();

  const update = (index: number, field: 'title' | 'artist' | 'audio', value: string) => {
    const copy = [...audienceQuestions];
    copy[index] = { ...copy[index], [field]: value };
    saveAudienceQuestions(copy);
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {audienceQuestions.map((item, index) => (
        <div key={item.id || index} className="vn-panel-card" style={{ padding: '14px 18px' }}>
          <div style={{ fontWeight: 800, color: 'var(--text-sub)', marginBottom: '8px' }}>NOMOR {item.number}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <input className="form-input" placeholder="Judul Lagu" value={item.title} onChange={(event) => update(index, 'title', event.target.value)} />
              <input className="form-input" placeholder="Nama Artis" value={item.artist} onChange={(event) => update(index, 'artist', event.target.value)} />
            </div>
            <AudioDropzone compact label={`Audio Nomor ${item.number}`} value={item.audio} onChange={(value) => update(index, 'audio', value)} />
          </div>
        </div>
      ))}
    </div>
  );
};
