import React, { useEffect, useRef, useState } from 'react';
import { Music, Upload, Link2, CheckCircle2, AlertCircle } from 'lucide-react';
import { getMediaRecord, isIdbUri, saveMediaFile, useMediaUrl } from '../../lib/mediaDb';
import { appendActivityLog } from '../../lib/activityLog';

interface AudioDropzoneProps {
  value: string;
  onChange: (newUri: string) => void;
  label?: string;
  compact?: boolean;
}

export const AudioDropzone: React.FC<AudioDropzoneProps> = ({
  value,
  onChange,
  label = 'File Audio (.mp3, .wav, .ogg, .m4a)',
  compact = false
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idbRecordInfo, setIdbRecordInfo] = useState<{ uri: string; name: string } | null>(null);
  const [manualMode, setManualMode] = useState(false);

  const { url: previewUrl, missing } = useMediaUrl(value);
  const fileName = isIdbUri(value)
    ? (idbRecordInfo?.uri === value ? idbRecordInfo.name : 'Audio tersimpan (IndexedDB)')
    : '';

  useEffect(() => {
    let active = true;
    if (!isIdbUri(value)) return;
    getMediaRecord(value).then((rec) => {
      if (active && rec?.name) setIdbRecordInfo({ uri: value, name: rec.name });
    });
    return () => {
      active = false;
    };
  }, [value]);

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(file.name)) {
      setError('Format file harus berupa audio (.mp3, .wav, .ogg, .m4a).');
      appendActivityLog('media.upload_rejected', {
        reason: 'unsupported_format',
        fileType: file.type || null
      }, 'warning');
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      const uri = await saveMediaFile(file);
      setIdbRecordInfo({ uri, name: file.name });
      onChange(uri);
    } catch (error) {
      setError('Gagal menyimpan file audio ke penyimpanan lokal browser.');
      appendActivityLog('media.save_failed', {
        reason: 'indexeddb_write_failed',
        fileType: file.type || null,
        fileSize: file.size,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      }, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <label className="form-label" style={{ marginBottom: 0 }}>{label}</label>
        <button
          type="button"
          onClick={() => setManualMode(prev => !prev)}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-sub)',
            fontSize: '0.76rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            textDecoration: 'underline'
          }}
        >
          <Link2 size={12} />
          <span>{manualMode ? 'Gunakan Upload File' : 'Atau Masukkan Path/URL'}</span>
        </button>
      </div>

      {manualMode ? (
        <input
          type="text"
          className="form-input"
          placeholder="Contoh: audio/lagu.mp3 atau https://..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <div
          className={`audio-dropzone ${isDragging ? 'dragging' : ''}`}
          style={compact ? { padding: '12px' } : undefined}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
            style={{ display: 'none' }}
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: 'var(--text-main)', fontWeight: 700, fontSize: compact ? '0.84rem' : '0.92rem' }}>
            {isSaving ? (
              <span>Menyimpan audio...</span>
            ) : isIdbUri(value) && !missing ? (
              <>
                <CheckCircle2 size={16} color="var(--color-success)" />
                <span>{fileName || 'Audio saved'}</span>
              </>
            ) : (
              <>
                <Upload size={16} color="var(--color-accent-rose)" />
                <span>Drop audio here or click to browse</span>
              </>
            )}
          </div>

          {!isIdbUri(value) && value && (
            <div style={{ fontSize: '0.76rem', color: 'var(--text-sub)', marginTop: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
              <Music size={12} />
              <span>Path saat ini: {value}</span>
            </div>
          )}
        </div>
      )}

      {(error || (isIdbUri(value) && missing)) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#A62840', fontSize: '0.8rem', fontWeight: 700, marginTop: '6px' }}>
          <AlertCircle size={14} />
          <span>{error || 'Audio tidak ditemukan di penyimpanan browser. Silakan unggah ulang.'}</span>
        </div>
      )}

      {previewUrl && !missing && (
        <div style={{ marginTop: '8px' }}>
          <audio
            controls
            src={previewUrl}
            style={{ width: '100%', height: '34px' }}
          />
        </div>
      )}
    </div>
  );
};
