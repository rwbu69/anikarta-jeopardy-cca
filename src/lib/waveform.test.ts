import { describe, expect, it } from 'vitest';
import { clampSnippetRange, MAX_SNIPPET_SECONDS } from './waveform';

describe('clampSnippetRange', () => {
  it('enforces a maximum 30-second snippet duration when dragging end handle', () => {
    const res = clampSnippetRange(10, 65, 120, 'end');
    expect(res.start).toBe(10);
    expect(res.end).toBe(10 + MAX_SNIPPET_SECONDS);
    expect(res.duration).toBe(MAX_SNIPPET_SECONDS);
  });

  it('enforces a maximum 30-second snippet duration when dragging start handle', () => {
    const res = clampSnippetRange(5, 60, 120, 'start');
    expect(res.end).toBe(60);
    expect(res.start).toBe(30);
    expect(res.duration).toBe(MAX_SNIPPET_SECONDS);
  });

  it('slides the selection window within [0, totalDuration] without exceeding duration', () => {
    const res = clampSnippetRange(105, 125, 120, 'window');
    expect(res.end).toBe(120);
    expect(res.start).toBe(100);
    expect(res.duration).toBe(20);
  });

  it('handles tracks shorter than 30 seconds cleanly', () => {
    const res = clampSnippetRange(0, 45, 18, 'end');
    expect(res.start).toBe(0);
    expect(res.end).toBe(18);
    expect(res.duration).toBe(18);
  });
});
