import React from 'react';
import type { AudienceItem } from '../../types/game';
import { useGameStore } from '../../store/useGameStore';
import { MediaDropzone } from '../../components/admin/MediaDropzone';
import { WaveformTrimmer } from '../../components/admin/WaveformTrimmer';
import { useMediaUrl } from '../../lib/mediaDb';

interface AudienceItemCardProps {
  item: AudienceItem;
  onPatch: (patch: Partial<AudienceItem>) => void;
}

const AudienceItemCard: React.FC<AudienceItemCardProps> = ({ item, onPatch }) => {
  const { url: audioUrl } = useMediaUrl(item.audio);
  const { url: videoUrl } = useMediaUrl(item.video);
  const activeMediaUrl = videoUrl || audioUrl;
  const usingVideoForWaveform = Boolean(videoUrl);

  return (
    <div className="panel-card" style={{ padding: '16px 18px' }}>
      <div style={{ fontWeight: 800, color: 'var(--text-sub)', marginBottom: '10px', fontSize: '0.85rem' }}>
        NOMOR {item.number}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
          <div>
            <label className="form-label">Judul Anime (Opsional)</label>
            <input
              className="form-input"
              placeholder="Kosongkan jika bukan lagu anime"
              value={item.animeTitle || ''}
              onChange={(event) => onPatch({ animeTitle: event.target.value || undefined })}
            />
          </div>
          <div>
            <label className="form-label">Judul Lagu</label>
            <input
              className="form-input"
              placeholder="Judul Lagu"
              value={item.title}
              onChange={(event) => onPatch({ title: event.target.value })}
            />
          </div>
          <div>
            <label className="form-label">Artis / Penyanyi</label>
            <input
              className="form-input"
              placeholder="Artis / Penyanyi"
              value={item.artist}
              onChange={(event) => onPatch({ artist: event.target.value })}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', alignItems: 'stretch' }}>
          <MediaDropzone
            compact
            hidePreview
            label={`Audio Nomor ${item.number}`}
            value={item.audio}
            onChange={(value) => onPatch({ audio: value })}
          />
          <MediaDropzone
            compact
            acceptVideo
            hidePreview
            allowClear
            label={`Video Opsional Nomor ${item.number}`}
            value={item.video || ''}
            onChange={(value) => onPatch({ video: value || undefined })}
          />
        </div>

        {activeMediaUrl && (
          <WaveformTrimmer
            mediaUrl={activeMediaUrl}
            isVideo={usingVideoForWaveform}
            snippetStart={item.snippetStart ?? 0}
            snippetDuration={item.snippetDuration}
            onChange={(snippetStart, snippetDuration) => onPatch({ snippetStart, snippetDuration })}
          />
        )}
      </div>
    </div>
  );
};

export const AudienceTab: React.FC = () => {
  const { audienceQuestions, saveAudienceQuestions } = useGameStore();

  const patchItem = (index: number, patch: Partial<AudienceItem>) => {
    const copy = [...audienceQuestions];
    copy[index] = { ...copy[index], ...patch };
    saveAudienceQuestions(copy);
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {audienceQuestions.map((item, index) => (
        <AudienceItemCard
          key={item.id || index}
          item={item}
          onPatch={(patch) => patchItem(index, patch)}
        />
      ))}
    </div>
  );
};
