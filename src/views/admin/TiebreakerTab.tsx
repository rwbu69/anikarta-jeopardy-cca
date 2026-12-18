import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { MediaDropzone } from '../../components/admin/MediaDropzone';

export const TiebreakerTab: React.FC = () => {
  const { tiebreakers, saveTiebreakers } = useGameStore();

  const update = (
    index: number,
    field: 'category' | 'animeTitle' | 'title' | 'artist' | 'audio' | 'video',
    value: string
  ) => {
    const copy = [...tiebreakers];
    if (field === 'category') copy[index].category = value;
    else if (field === 'animeTitle') copy[index].question.animeTitle = value || undefined;
    else if (field === 'title') copy[index].question.title = value;
    else if (field === 'artist') copy[index].question.artist = value;
    else if (field === 'video') copy[index].question.video = value || undefined;
    else copy[index].question.audio = value;
    saveTiebreakers(copy);
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {tiebreakers.map((item, index) => (
        <div key={index} className="panel" style={{ padding: '20px' }}>
          <div style={{ fontWeight: 800, marginBottom: '12px', color: 'var(--color-accent-rose)' }}>SLOT #{index + 1}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label className="form-label">Nama Kategori</label>
              <input className="form-input" value={item.category} onChange={(event) => update(index, 'category', event.target.value)} />
            </div>
            <div>
              <label className="form-label">Judul Anime (Opsional)</label>
              <input
                className="form-input"
                placeholder="Kosongkan jika bukan lagu anime"
                value={item.question.animeTitle || ''}
                onChange={(event) => update(index, 'animeTitle', event.target.value)}
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label className="form-label">Judul Lagu</label>
              <input className="form-input" value={item.question.title} onChange={(event) => update(index, 'title', event.target.value)} />
            </div>
            <div>
              <label className="form-label">Artis / Penyanyi</label>
              <input className="form-input" value={item.question.artist} onChange={(event) => update(index, 'artist', event.target.value)} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', alignItems: 'stretch' }}>
            <MediaDropzone compact hidePreview label="Audio Tie-Breaker" value={item.question.audio} onChange={(value) => update(index, 'audio', value)} />
            <MediaDropzone compact acceptVideo hidePreview allowClear label="Video Opsional (.webm, .mp4)" value={item.question.video || ''} onChange={(value) => update(index, 'video', value)} />
          </div>
        </div>
      ))}
    </div>
  );
};
