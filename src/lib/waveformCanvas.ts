export interface DrawWaveformParams {
  canvas: HTMLCanvasElement;
  peaks: number[];
  duration: number;
  startSec: number;
  endSec: number;
  playheadSec: number;
}

export function drawWaveformCanvas({
  canvas,
  peaks,
  duration,
  startSec,
  endSec,
  playheadSec
}: DrawWaveformParams): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === 0 || height === 0) return;

  if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  const startRatio = duration > 0 ? startSec / duration : 0;
  const endRatio = duration > 0 ? endSec / duration : 1;
  const startX = startRatio * width;
  const endX = endRatio * width;

  // Selection background highlight
  ctx.fillStyle = 'rgba(229, 122, 147, 0.16)';
  ctx.fillRect(startX, 0, Math.max(2, endX - startX), height);

  // Waveform bars (fallback bars if audio decode failed)
  const bars = peaks.length > 0 ? peaks : Array.from({ length: 90 }, (_, i) => 0.3 + ((i * 7) % 5) * 0.1);
  const barGap = 2;
  const barWidth = Math.max(1.5, (width - barGap * bars.length) / bars.length);

  bars.forEach((amp, i) => {
    const x = i * (barWidth + barGap);
    const barH = Math.max(4, amp * (height - 14));
    const y = (height - barH) / 2;
    const inRange = x + barWidth >= startX && x <= endX;
    ctx.fillStyle = inRange ? '#E57A93' : '#D9CEC1';
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barH, 2);
    ctx.fill();
  });

  // Start & End handles
  ctx.fillStyle = '#423229';
  ctx.fillRect(Math.max(0, startX - 2), 0, 4, height);
  ctx.fillRect(Math.min(width - 4, endX - 2), 0, 4, height);

  ctx.beginPath();
  ctx.roundRect(Math.max(0, startX - 5), 4, 10, 14, 3);
  ctx.roundRect(Math.min(width - 10, endX - 5), 4, 10, 14, 3);
  ctx.fill();

  // Live playhead indicator
  if (duration > 0 && playheadSec >= startSec && playheadSec <= endSec) {
    const playX = (playheadSec / duration) * width;
    ctx.strokeStyle = '#2EA26E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playX, 0);
    ctx.lineTo(playX, height);
    ctx.stroke();
  }

  ctx.restore();
}
