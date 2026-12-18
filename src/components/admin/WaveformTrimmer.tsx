import React, { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin, { type Region } from 'wavesurfer.js/dist/plugins/regions.esm.js';
import { Pause, Play, Scissors } from 'lucide-react';
import { Button } from '../ui';
import { clampSnippetRange, MAX_SNIPPET_SECONDS } from '../../lib/waveform';

interface WaveformTrimmerProps {
  mediaUrl: string;
  isVideo?: boolean;
  snippetStart?: number;
  snippetDuration?: number;
  onChange: (snippetStart: number, snippetDuration: number) => void;
}

const FALLBACK_PEAKS = Array.from({ length: 120 }, (_, i) =>
  0.22 + 0.14 * Math.abs(Math.sin(i * 0.35))
);

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00.0';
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLAudioElement | HTMLVideoElement | null>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const regionRef = useRef<Region | null>(null);
  const onChangeRef = useRef(onChange);
  const latestRangeRef = useRef({ snippetStart, snippetDuration });

  const [duration, setDuration] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    onChangeRef.current = onChange;
    latestRangeRef.current = { snippetStart, snippetDuration };
  }, [onChange, snippetStart, snippetDuration]);

  useEffect(() => {
    const container = containerRef.current;
    const mediaEl = mediaRef.current;
    if (!container || !mediaEl || !mediaUrl) return;

    let destroyed = false;
    let fallbackLoaded = false;

    const regions = RegionsPlugin.create();
    const ws = WaveSurfer.create({
      container,
      media: mediaEl,
      height: 64,
      waveColor: '#DFC7BE',
      progressColor: '#E57A93',
      cursorColor: '#423229',
      cursorWidth: 2,
      barWidth: 2,
      barGap: 2,
      barRadius: 2,
      normalize: true,
      plugins: [regions]
    });

    wsRef.current = ws;

    const syncRegion = (totalDur: number) => {
      if (destroyed || !Number.isFinite(totalDur) || totalDur <= 0) return;
      setDuration(totalDur);
      setIsLoading(false);

      const { snippetStart: rawStart, snippetDuration: rawDur } = latestRangeRef.current;
      const initialEnd = rawDur !== undefined
        ? rawStart + rawDur
        : Math.min(totalDur, rawStart + MAX_SNIPPET_SECONDS);
      const clamped = clampSnippetRange(rawStart, initialEnd, totalDur, 'end');

      regions.clearRegions();
      const region = regions.addRegion({
        start: clamped.start,
        end: clamped.end,
        color: 'rgba(229, 122, 147, 0.24)',
        drag: true,
        resize: true
      });
      regionRef.current = region;

      if (rawDur === undefined || clamped.duration > MAX_SNIPPET_SECONDS || clamped.end > totalDur) {
        onChangeRef.current(clamped.start, clamped.duration);
      }

      region.on('update-end', () => {
        const next = clampSnippetRange(region.start, region.end, totalDur, 'end');
        if (Math.abs(next.start - region.start) > 0.05 || Math.abs(next.end - region.end) > 0.05) {
          region.setOptions({ start: next.start, end: next.end });
        }
        onChangeRef.current(next.start, next.duration);
      });
    };

    const loadWithFallbackPeaks = () => {
      if (destroyed || fallbackLoaded) return;
      const mediaDur = mediaEl.duration;
      if (!Number.isFinite(mediaDur) || mediaDur <= 0) return;
      fallbackLoaded = true;
      void ws.load(mediaUrl, [FALLBACK_PEAKS], mediaDur).catch(() => {});
    };

    ws.on('ready', (dur) => {
      syncRegion(dur);
    });

    ws.on('error', () => {
      if (Number.isFinite(mediaEl.duration) && mediaEl.duration > 0) {
        loadWithFallbackPeaks();
      } else {
        mediaEl.addEventListener('loadedmetadata', loadWithFallbackPeaks, { once: true });
      }
    });

    ws.on('play', () => {
      if (!destroyed) setIsPlaying(true);
    });

    ws.on('pause', () => {
      if (!destroyed) setIsPlaying(false);
    });

    ws.on('finish', () => {
      if (!destroyed) setIsPlaying(false);
    });

    ws.on('timeupdate', (currentTime) => {
      const region = regionRef.current;
      if (!region || !ws.isPlaying()) return;
      if (currentTime >= region.end) {
        ws.pause();
        mediaEl.currentTime = region.start;
      }
    });

    return () => {
      destroyed = true;
      mediaEl.removeEventListener('loadedmetadata', loadWithFallbackPeaks);
      regionRef.current = null;
      wsRef.current = null;
      ws.destroy();
    };
  }, [mediaUrl, isVideo]);

  const effectiveDuration = duration > 0
    ? duration
    : Math.max(30, (snippetStart || 0) + (snippetDuration || MAX_SNIPPET_SECONDS));

  const clampedRange = clampSnippetRange(
    snippetStart || 0,
    (snippetStart || 0) + (snippetDuration ?? Math.min(MAX_SNIPPET_SECONDS, effectiveDuration)),
    effectiveDuration,
    'end'
  );

  useEffect(() => {
    const region = regionRef.current;
    if (!region) return;
    if (Math.abs(region.start - clampedRange.start) > 0.05 || Math.abs(region.end - clampedRange.end) > 0.05) {
      region.setOptions({ start: clampedRange.start, end: clampedRange.end });
    }
  }, [clampedRange.start, clampedRange.end]);

  const togglePreview = () => {
    const ws = wsRef.current;
    const el = mediaRef.current;
    if (!ws || !el) return;
    if (ws.isPlaying()) {
      ws.pause();
      return;
    }
    el.currentTime = clampedRange.start;
    void ws.play();
  };

  return (
    <div
      style={{
        background: 'var(--bg-card-soft)',
        border: '1.5px solid var(--border-pastel)',
        borderRadius: '12px',
        padding: '12px 14px'
      }}
    >
      {isVideo ? (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          src={mediaUrl}
          preload="metadata"
          playsInline
          style={{ display: 'none' }}
        />
      ) : (
        <audio
          ref={mediaRef as React.RefObject<HTMLAudioElement>}
          src={mediaUrl}
          preload="metadata"
        />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
          <Scissors size={14} color="var(--color-accent-rose)" />
          <span>Potong Cuplikan</span>
          <span style={{ color: 'var(--text-sub)', fontWeight: 600 }}>
            • Maks {MAX_SNIPPET_SECONDS}d
          </span>
        </div>

        <Button type="button" variant={isPlaying ? 'primary' : 'secondary'} size="sm" onClick={togglePreview}>
          {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          <span>{isPlaying ? 'Stop' : 'Preview'}</span>
        </Button>
      </div>

      <div
        style={{
          position: 'relative',
          minHeight: '64px',
          background: '#FFFFFF',
          borderRadius: '8px',
          border: '1px solid var(--border-pastel)',
          overflow: 'hidden',
          padding: '2px 0'
        }}
      >
        <div ref={containerRef} />
        {isLoading && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.85)', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-sub)' }}>
            Memuat waveform...
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', gap: '12px', fontSize: '0.78rem', color: 'var(--text-sub)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
            <span>Mulai (d)</span>
            <input
              type="number"
              min={0}
              step={0.5}
              className="form-input"
              style={{ width: '72px', padding: '4px 8px', fontSize: '0.82rem', borderRadius: '8px' }}
              value={Number(clampedRange.start.toFixed(1))}
              onChange={(e) => {
                const nextStart = Math.max(0, Number(e.target.value) || 0);
                const next = clampSnippetRange(nextStart, nextStart + clampedRange.duration, effectiveDuration, 'window');
                onChange(next.start, next.duration);
              }}
            />
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
            <span>Durasi</span>
            <input
              type="number"
              min={1}
              max={MAX_SNIPPET_SECONDS}
              step={0.5}
              className="form-input"
              style={{ width: '72px', padding: '4px 8px', fontSize: '0.82rem', borderRadius: '8px' }}
              value={Number(clampedRange.duration.toFixed(1))}
              onChange={(e) => {
                const nextDur = Math.min(MAX_SNIPPET_SECONDS, Math.max(1, Number(e.target.value) || 1));
                const next = clampSnippetRange(clampedRange.start, clampedRange.start + nextDur, effectiveDuration, 'end');
                onChange(next.start, next.duration);
              }}
            />
          </label>
        </div>

        <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
          {formatTime(clampedRange.start)} – {formatTime(clampedRange.end)}
        </span>
      </div>
    </div>
  );
};
