export const MAX_SNIPPET_SECONDS = 30;
export const MIN_SNIPPET_SECONDS = 1;

export interface SnippetRange {
  start: number;
  end: number;
  duration: number;
}

/**
 * Clamps [start, end] within [0, totalDuration] and enforces a maximum
 * snippet length of maxRangeSeconds (default 30s).
 */
export function clampSnippetRange(
  rawStart: number,
  rawEnd: number,
  totalDuration: number,
  anchor: 'start' | 'end' | 'window' = 'end',
  maxRangeSeconds: number = MAX_SNIPPET_SECONDS
): SnippetRange {
  if (!Number.isFinite(totalDuration) || totalDuration <= 0) {
    return { start: 0, end: 0, duration: 0 };
  }

  const minLen = Math.min(MIN_SNIPPET_SECONDS, totalDuration);
  const maxLen = Math.min(maxRangeSeconds, totalDuration);

  let start = Math.max(0, Math.min(rawStart, totalDuration));
  let end = Math.max(0, Math.min(rawEnd, totalDuration));

  if (anchor === 'window') {
    const requestedSpan = rawEnd - rawStart;
    const span = Math.max(minLen, Math.min(requestedSpan, maxLen));
    if (start + span > totalDuration) {
      start = Math.max(0, totalDuration - span);
    }
    end = Math.min(totalDuration, start + span);
  } else if (anchor === 'start') {
    if (end - start < minLen) {
      start = Math.max(0, end - minLen);
    }
    if (end - start > maxLen) {
      start = Math.max(0, end - maxLen);
    }
  } else {
    if (end - start < minLen) {
      end = Math.min(totalDuration, start + minLen);
      if (end - start < minLen) {
        start = Math.max(0, end - minLen);
      }
    }
    if (end - start > maxLen) {
      end = Math.min(totalDuration, start + maxLen);
    }
  }

  const roundedStart = Math.round(start * 10) / 10;
  const roundedEnd = Math.round(end * 10) / 10;
  return {
    start: roundedStart,
    end: roundedEnd,
    duration: Math.round((roundedEnd - roundedStart) * 10) / 10
  };
}

export interface DecodedWaveform {
  peaks: number[];
  duration: number;
}

/**
 * Decodes audio (or the audio track from a video container like .webm/.mp4)
 * via Web Audio API and returns normalized amplitude peaks.
 */
export async function extractAudioPeaks(
  mediaUrl: string,
  barCount: number = 140
): Promise<DecodedWaveform> {
  const response = await fetch(mediaUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch media (${response.status})`);
  }
  const arrayBuffer = await response.arrayBuffer();

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is unavailable');
  }

  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channelData.length / barCount));
    const peaks: number[] = [];

    for (let i = 0; i < barCount; i++) {
      const startIdx = i * blockSize;
      const endIdx = Math.min(channelData.length, startIdx + blockSize);
      let maxAmp = 0;
      for (let j = startIdx; j < endIdx; j++) {
        const amp = Math.abs(channelData[j]);
        if (amp > maxAmp) maxAmp = amp;
      }
      peaks.push(maxAmp);
    }

    const maxPeak = Math.max(...peaks, 0.01);
    const normalized = peaks.map(p => Math.max(0.08, p / maxPeak));

    return {
      peaks: normalized,
      duration: audioBuffer.duration
    };
  } finally {
    void ctx.close().catch(() => {});
  }
}
