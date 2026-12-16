import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { AudioDropzone } from '../../components/admin/AudioDropzone';

export const TiebreakerTab: React.FC = () => {
  const { tiebreakers, saveTiebreakers } = useGameStore();

  const update = (index: number, field: 'category' | 'title' | 'artist' | 'audio', value: string) => {
    const copy = [...tiebreakers];
    if (field === 'category') copy[index].category = value;
    else if (field === 'title') copy[index].question.title = value;
    else if (field === 'artist') copy[index].question.artist = value;
    else copy[index].question.audio = value;
    saveTiebreakers(copy);
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {tiebreakers.map((item, index) => (
        <div key={index} className="vn-panel" style={{ padding: '20px' }}>
          <div style={{ fontWeight: 800, marginBottom: '12px', color: 'var(--color-accent-rose)' }}>SLOT #{index + 1}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label className="form-label">Nama Kategori</label>
              <input className="form-input" value={item.category} onChange={(event) => update(index, 'category', event.target.value)} />
            </div>
            <div>
              <label className="form-label">Judul Lagu Jawaban</label>
              <input className="form-input" value={item.question.title} onChange={(event) => update(index, 'title', event.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label className="form-label">Nama Artis</label>
              <input className="form-input" value={item.question.artist} onChange={(event) => update(index, 'artist', event.target.value)} />
            </div>
            <AudioDropzone compact label="File Audio Tie-Breaker" value={item.question.audio} onChange={(value) => update(index, 'audio', value)} />
          </div>
        </div>
      ))}
    </div>
  );
};
