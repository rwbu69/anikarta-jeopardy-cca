import React from 'react';
import type { Question } from '../../types/game';
import { AudioDropzone } from '../../components/admin/AudioDropzone';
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
}) => (
  <div className="modal-overlay">
    <div className="vn-modal-dialogue" style={{ maxWidth: 'var(--modal-max-sm)' }}>
      <h3 className="font-display" style={{ fontSize: '1.4rem', marginBottom: '16px' }}>
        {isEdit ? 'Edit Soal' : 'Tambah Soal Baru'}
      </h3>
      <form onSubmit={(event) => { event.preventDefault(); onSave(); }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px', marginBottom: '14px' }}>
          <div>
            <label className="form-label">Nilai Poin</label>
            <input
              type="number"
              className="form-input"
              value={question.points}
              onChange={(event) => onChange({ ...question, points: parseInt(event.target.value, 10) || 100 })}
              required
            />
          </div>
          <div>
            <label className="form-label">Judul Lagu</label>
            <input
              type="text"
              className="form-input"
              value={question.title}
              onChange={(event) => onChange({ ...question, title: event.target.value })}
              required
            />
          </div>
        </div>
        <div style={{ marginBottom: '14px' }}>
          <label className="form-label">Nama Artis / Penyanyi</label>
          <input
            type="text"
            className="form-input"
            value={question.artist}
            onChange={(event) => onChange({ ...question, artist: event.target.value })}
            required
          />
        </div>
        <div style={{ marginBottom: '14px' }}>
          <AudioDropzone
            label="File Audio Soal (.mp3, .wav, .ogg, .m4a)"
            value={question.audio}
            onChange={(audio) => onChange({ ...question, audio })}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
          <div>
            <label className="form-label">Cuplikan Mulai (Detik)</label>
            <input
              type="number"
              className="form-input"
              value={question.snippetStart ?? ''}
              onChange={(event) => onChange({ ...question, snippetStart: parseFloat(event.target.value) || 0 })}
            />
          </div>
          <div>
            <label className="form-label">Durasi Cuplikan (Detik)</label>
            <input
              type="number"
              className="form-input"
              value={question.snippetDuration ?? ''}
              onChange={(event) => onChange({
                ...question,
                snippetDuration: parseFloat(event.target.value) || undefined
              })}
            />
          </div>
        </div>
        <div style={{ marginBottom: '24px' }}>
          <label className="form-label">Catatan Trivia (Opsional)</label>
          <textarea
            className="form-input"
            rows={2}
            value={question.trivia || ''}
            onChange={(event) => onChange({ ...question, trivia: event.target.value })}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <Button type="button" variant="secondary" onClick={onCancel}>Batal</Button>
          <Button type="submit" variant="primary">Simpan Soal</Button>
        </div>
      </form>
    </div>
  </div>
);
