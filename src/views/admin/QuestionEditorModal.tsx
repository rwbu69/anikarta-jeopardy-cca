import React from 'react';
import { X } from 'lucide-react';
import type { Question } from '../../types/game';
import { MediaDropzone } from '../../components/admin/MediaDropzone';
import { WaveformTrimmer } from '../../components/admin/WaveformTrimmer';
import { useMediaUrl } from '../../lib/mediaDb';
import { Button } from '../../components/ui';

interface QuestionEditorModalProps {
  question: Question;
  isEdit: boolean;
  onChange: (question: Question) => void;
  onCancel: () => void;
  onSave: () => void;
}

export const QuestionEditorModal: React.FC<QuestionEditorModalProps> = ({
  question,
  isEdit,
  onChange,
  onCancel,
  onSave
}) => {
  const { url: audioUrl } = useMediaUrl(question.audio);
  const { url: videoUrl } = useMediaUrl(question.video);
  const activeMediaUrl = videoUrl || audioUrl;
  const usingVideoForWaveform = Boolean(videoUrl);

  return (
    <div className="modal-overlay">
      <div className="modal-dialog" style={{ maxWidth: 'var(--modal-max-md)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 className="font-display" style={{ fontSize: '1.4rem', margin: 0 }}>
            {isEdit ? 'Edit Soal' : 'Tambah Soal'}
          </h3>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            isIconOnly
            aria-label="Tutup modal"
            onClick={onCancel}
            icon={<X size={18} />}
          />
        </div>

        <form onSubmit={(event) => { event.preventDefault(); onSave(); }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label className="form-label">Poin</label>
              <input
                type="number"
                className="form-input"
                value={question.points}
                onChange={(event) => onChange({ ...question, points: parseInt(event.target.value, 10) || 100 })}
                required
              />
            </div>
            <div>
              <label className="form-label">Judul Anime (Opsional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="Kosongkan jika bukan lagu anime"
                value={question.animeTitle || ''}
                onChange={(event) => onChange({ ...question, animeTitle: event.target.value || undefined })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label className="form-label">Judul Lagu</label>
              <input
                type="text"
                className="form-input"
                placeholder="Contoh: Kangen"
                value={question.title}
                onChange={(event) => onChange({ ...question, title: event.target.value })}
                required
              />
            </div>
            <div>
              <label className="form-label">Artis / Penyanyi</label>
              <input
                type="text"
                className="form-input"
                placeholder="Contoh: Dewa 19"
                value={question.artist}
                onChange={(event) => onChange({ ...question, artist: event.target.value })}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px', alignItems: 'stretch' }}>
            <MediaDropzone
              compact
              hidePreview
              allowClear
              label="Audio (.mp3, .wav, .ogg, .m4a)"
              value={question.audio}
              onChange={(audio) => onChange({ ...question, audio })}
            />
            <MediaDropzone
              compact
              acceptVideo
              hidePreview
              allowClear
              label="Video Opsional (.webm, .mp4)"
              value={question.video || ''}
              onChange={(video) => onChange({ ...question, video: video || undefined })}
            />
          </div>

          {activeMediaUrl && (
            <div style={{ marginBottom: '12px' }}>
              <WaveformTrimmer
                mediaUrl={activeMediaUrl}
                isVideo={usingVideoForWaveform}
                snippetStart={question.snippetStart ?? 0}
                snippetDuration={question.snippetDuration}
                onChange={(snippetStart, snippetDuration) =>
                  onChange({ ...question, snippetStart, snippetDuration })
                }
              />
            </div>
          )}

          <div style={{ marginBottom: '18px' }}>
            <label className="form-label">Trivia (Opsional)</label>
            <textarea
              className="form-input"
              rows={2}
              placeholder="Info tambahan untuk dibacakan operator (opsional)"
              value={question.trivia || ''}
              onChange={(event) => onChange({ ...question, trivia: event.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <Button type="button" variant="secondary" onClick={onCancel}>Batal</Button>
            <Button type="submit" variant="primary">Simpan</Button>
          </div>
        </form>
      </div>
    </div>
  );
};
