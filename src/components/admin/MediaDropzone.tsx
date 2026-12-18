import React, { useEffect, useRef, useState } from 'react';
import { Music, Upload, Link2, CheckCircle2, AlertCircle } from 'lucide-react';
import { getMediaRecord, isIdbUri, saveMediaFile, useMediaUrl } from '../../lib/mediaDb';
import { appendActivityLog } from '../../lib/activityLog';

interface MediaDropzoneProps {
  value: string;
  onChange: (newUri: string) => void;
  label?: string;
  compact?: boolean;
  acceptVideo?: boolean;
  hidePreview?: boolean;
  allowClear?: boolean;
}

export const MediaDropzone: React.FC<MediaDropzoneProps> = ({
  value,
  onChange,
  label = 'File Audio (.mp3, .wav, .ogg, .m4a)',
  compact = false,
  acceptVideo = false,
  hidePreview = false,
  allowClear = false
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idbRecordInfo, setIdbRecordInfo] = useState<{ uri: string; name: string } | null>(null);
  const [manualMode, setManualMode] = useState(false);

  const { url: previewUrl, missing } = useMediaUrl(value);
  const fileName = isIdbUri(value)
    ? (idbRecordInfo?.uri === value ? idbRecordInfo.name : `${acceptVideo ? 'Video' : 'Audio'} tersimpan`)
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
    const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(file.name);
    const isVideo = file.type.startsWith('video/') || /\.(webm|mp4|mov|mkv)$/i.test(file.name);
    if (acceptVideo ? !isVideo && !isAudio : !isAudio) {
      setError(acceptVideo
        ? 'Format file harus berupa video (.webm, .mp4, .mov) atau audio.'
        : 'Format file harus berupa audio (.mp3, .wav, .ogg, .m4a).');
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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px', minHeight: '20px' }}>
        <label className="form-label" style={{ marginBottom: 0, whiteSpace: 'nowrap' }}>{label}</label>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexShrink: 0 }}>
          {allowClear && value && (
            <button
              type="button"
              onClick={() => onChange('')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-danger)',
                fontSize: '0.76rem',
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Hapus
            </button>
          )}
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
            <span>{manualMode ? 'Upload File' : 'Path / URL'}</span>
          </button>
        </div>
      </div>

      {manualMode ? (
        <input
          type="text"
          className="form-input"
          placeholder={acceptVideo ? 'Contoh: video/lagu.webm atau https://...' : 'Contoh: audio/lagu.mp3 atau https://...'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <div
          className={`media-dropzone ${isDragging ? 'dragging' : ''}`}
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            minHeight: compact ? '56px' : '74px',
            ...(compact ? { padding: '12px' } : {})
          }}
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
            accept={acceptVideo ? 'video/*,audio/*,.webm,.mp4,.mov,.mkv,.mp3,.wav,.ogg,.m4a' : 'audio/*,.mp3,.wav,.ogg,.m4a,.flac'}
            style={{ display: 'none' }}
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: 'var(--text-main)', fontWeight: 700, fontSize: compact ? '0.84rem' : '0.92rem' }}>
            {isSaving ? (
              <span>{acceptVideo ? 'Menyimpan video...' : 'Menyimpan audio...'}</span>
            ) : isIdbUri(value) && !missing ? (
              <>
                <CheckCircle2 size={16} color="var(--color-success)" />
                <span>{fileName || (acceptVideo ? 'Video tersimpan' : 'Audio tersimpan')}</span>
              </>
            ) : (
              <>
                <Upload size={16} color="var(--color-accent-rose)" />
                <span>{acceptVideo ? 'Drop video di sini atau klik untuk pilih' : 'Drop audio di sini atau klik untuk pilih'}</span>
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
          <span>{error || `${acceptVideo ? 'Video' : 'Audio'} tidak ditemukan di penyimpanan browser. Silakan upload ulang.`}</span>
        </div>
      )}

      {!hidePreview && previewUrl && !missing && !acceptVideo && (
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
