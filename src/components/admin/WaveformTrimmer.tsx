import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Scissors } from 'lucide-react';
import { Button } from '../ui';
import {
  clampSnippetRange,
  extractAudioPeaks,
  MAX_SNIPPET_SECONDS
} from '../../lib/waveform';
import { drawWaveformCanvas } from '../../lib/waveformCanvas';

interface WaveformTrimmerProps {
  mediaUrl: string;
  isVideo?: boolean;
  snippetStart?: number;
  snippetDuration?: number;
  onChange: (snippetStart: number, snippetDuration: number) => void;
}

type DragMode = 'start' | 'end' | 'window' | null;

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const tenths = Math.floor((sec % 1) * 10);
  return `${m}:${s < 10 ? '0' : ''}${s}.${tenths}`;
}

export const WaveformTrimmer: React.FC<WaveformTrimmerProps> = ({
  mediaUrl,
  isVideo = false,
  snippetStart = 0,
  snippetDuration,
  onChange
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRef = useRef<HTMLAudioElement | HTMLVideoElement | null>(null);

  const [peaks, setPeaks] = useState<number[]>([]);
  const [duration, setDuration] = useState<number>(0);
  const [isDecoding, setIsDecoding] = useState<boolean>(false);
  const [decodeFailed, setDecodeFailed] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playhead, setPlayhead] = useState<number>(snippetStart);

  const dragRef = useRef<{
    mode: DragMode;
    originX: number;
    originStart: number;
    originEnd: number;
  }>({ mode: null, originX: 0, originStart: 0, originEnd: 0 });

  // Decode waveform peaks when mediaUrl changes
  useEffect(() => {
    let active = true;
    if (!mediaUrl) return;

    setIsDecoding(true);
    setDecodeFailed(false);
    setIsPlaying(false);

    extractAudioPeaks(mediaUrl, 140)
      .then((res) => {
        if (!active) return;
        setPeaks(res.peaks);
        setDuration(res.duration);
        setIsDecoding(false);

        const initialEnd = snippetDuration
          ? snippetStart + snippetDuration
          : Math.min(res.duration, snippetStart + MAX_SNIPPET_SECONDS);
        const clamped = clampSnippetRange(snippetStart, initialEnd, res.duration, 'end');
        if (snippetDuration === undefined || clamped.duration > MAX_SNIPPET_SECONDS) {
          onChange(clamped.start, clamped.duration);
        }
      })
      .catch(() => {
        if (!active) return;
        setDecodeFailed(true);
        setPeaks([]);
        setIsDecoding(false);
      });

    return () => {
      active = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaUrl]);

  const effectiveDuration = duration > 0 ? duration : Math.max(30, (snippetStart || 0) + (snippetDuration || MAX_SNIPPET_SECONDS));
  const clampedRange = clampSnippetRange(
    snippetStart || 0,
    (snippetStart || 0) + (snippetDuration ?? Math.min(MAX_SNIPPET_SECONDS, effectiveDuration)),
    effectiveDuration,
    'end'
  );

  // Draw waveform + selection window + handles onto canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawWaveformCanvas({
      canvas,
      peaks,
      duration: effectiveDuration,
      startSec: clampedRange.start,
      endSec: clampedRange.end,
      playheadSec: playhead
    });
  }, [peaks, effectiveDuration, clampedRange.start, clampedRange.end, playhead]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || effectiveDuration <= 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const startX = (clampedRange.start / effectiveDuration) * rect.width;
    const endX = (clampedRange.end / effectiveDuration) * rect.width;

    let mode: DragMode = null;
    if (Math.abs(x - startX) <= 12) {
      mode = 'start';
    } else if (Math.abs(x - endX) <= 12) {
      mode = 'end';
    } else if (x > startX && x < endX) {
      mode = 'window';
    } else {
      // Click outside: jump window start near click
      const clickedSec = (x / rect.width) * effectiveDuration;
      const next = clampSnippetRange(clickedSec, clickedSec + clampedRange.duration, effectiveDuration, 'window');
      onChange(next.start, next.duration);
      setPlayhead(next.start);
      return;
    }

    dragRef.current = {
      mode,
      originX: x,
      originStart: clampedRange.start,
      originEnd: clampedRange.end
    };
    canvas.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag.mode || !canvas || effectiveDuration <= 0) return;

    const rect = canvas.getBoundingClientRect();
    const deltaX = (e.clientX - rect.left) - drag.originX;
    const deltaSec = (deltaX / rect.width) * effectiveDuration;

    if (drag.mode === 'start') {
      const next = clampSnippetRange(drag.originStart + deltaSec, drag.originEnd, effectiveDuration, 'start');
      onChange(next.start, next.duration);
      setPlayhead(next.start);
    } else if (drag.mode === 'end') {
      const next = clampSnippetRange(drag.originStart, drag.originEnd + deltaSec, effectiveDuration, 'end');
      onChange(next.start, next.duration);
    } else if (drag.mode === 'window') {
      const span = drag.originEnd - drag.originStart;
      const next = clampSnippetRange(drag.originStart + deltaSec, drag.originStart + deltaSec + span, effectiveDuration, 'window');
      onChange(next.start, next.duration);
      setPlayhead(next.start);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.mode && canvasRef.current) {
      canvasRef.current.releasePointerCapture(e.pointerId);
    }
    dragRef.current.mode = null;
  };

  const togglePreview = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.currentTime = clampedRange.start;
      setPlayhead(clampedRange.start);
      el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const handleTimeUpdate = () => {
    const el = mediaRef.current;
    if (!el) return;
    const curr = el.currentTime;
    setPlayhead(curr);
    if (curr >= clampedRange.end) {
      el.pause();
      el.currentTime = clampedRange.start;
      setIsPlaying(false);
      setPlayhead(clampedRange.start);
    }
  };

  return (
    <div
      style={{
        background: 'var(--bg-card-soft)',
        border: '1.5px solid var(--border-pastel)',
        borderRadius: 'var(--border-radius-sm)',
        padding: '12px'
      }}
    >
      {isVideo ? (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          src={mediaUrl}
          style={{ display: 'none' }}
          onLoadedMetadata={() => {
            if (duration === 0 && mediaRef.current && Number.isFinite(mediaRef.current.duration)) {
              setDuration(mediaRef.current.duration);
            }
          }}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => setIsPlaying(false)}
        />
      ) : (
        <audio
          ref={mediaRef as React.RefObject<HTMLAudioElement>}
          src={mediaUrl}
          onLoadedMetadata={() => {
            if (duration === 0 && mediaRef.current && Number.isFinite(mediaRef.current.duration)) {
              setDuration(mediaRef.current.duration);
            }
          }}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)' }}>
          <Scissors size={14} color="var(--color-accent-rose)" />
          <span>Potong Cuplikan</span>
          <span style={{ color: 'var(--text-sub)', fontWeight: 600 }}>
            (Maks {MAX_SNIPPET_SECONDS}d)
          </span>
        </div>

        {!decodeFailed && (
          <Button type="button" variant={isPlaying ? 'primary' : 'secondary'} size="sm" onClick={togglePreview}>
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            <span>{isPlaying ? 'Stop' : 'Preview'}</span>
          </Button>
        )}
      </div>

      {decodeFailed ? (
        <div style={{ padding: '12px', background: '#FFFFFF', borderRadius: '8px', border: '1px dashed var(--border-pastel)', fontSize: '0.8rem', color: 'var(--text-sub)', textAlign: 'center' }}>
          File media belum tersedia atau gagal dimuat. Kamu tetap bisa atur waktu mulai dan durasi di bawah.
        </div>
      ) : (
        <div style={{ position: 'relative', height: '64px', background: '#FFFFFF', borderRadius: '8px', border: '1px solid var(--border-pastel)', overflow: 'hidden' }}>
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{ width: '100%', height: '100%', display: 'block', cursor: 'ew-resize', touchAction: 'none' }}
            title="Geser handle kiri/kanan untuk potong, atau geser area tengah untuk pindah posisi"
          />
          {isDecoding && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.8)', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-sub)' }}>
              Memuat waveform...
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', gap: '10px', fontSize: '0.78rem', color: 'var(--text-sub)' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
          <span>Mulai (d)</span>
          <input
            type="number"
            min={0}
            step={0.5}
            className="form-input"
            style={{ width: '74px', padding: '4px 8px', fontSize: '0.82rem', borderRadius: '8px' }}
            value={Number(clampedRange.start.toFixed(1))}
            onChange={(e) => {
              const nextStart = Math.max(0, Number(e.target.value) || 0);
              const next = clampSnippetRange(nextStart, nextStart + clampedRange.duration, effectiveDuration, 'window');
              onChange(next.start, next.duration);
              setPlayhead(next.start);
            }}
          />
        </label>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
          <span>Durasi (maks {MAX_SNIPPET_SECONDS}d)</span>
          <input
            type="number"
            min={1}
            max={MAX_SNIPPET_SECONDS}
            step={0.5}
            className="form-input"
            style={{ width: '74px', padding: '4px 8px', fontSize: '0.82rem', borderRadius: '8px' }}
            value={Number(clampedRange.duration.toFixed(1))}
            onChange={(e) => {
              const nextDur = Math.min(MAX_SNIPPET_SECONDS, Math.max(1, Number(e.target.value) || 1));
              const next = clampSnippetRange(clampedRange.start, clampedRange.start + nextDur, effectiveDuration, 'end');
              onChange(next.start, next.duration);
            }}
          />
        </label>

        <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
          {formatTime(clampedRange.start)} – {formatTime(clampedRange.end)}
        </span>
      </div>
    </div>
  );
};
