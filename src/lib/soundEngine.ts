// Web Audio API Synthesizer with Sound Profiles & Default-Disabled State

export type SoundProfile = 'arcade' | 'gameshow' | 'minimal';

interface ToneOptions {
  freq: number;
  endFreq?: number;
  midFreq?: { at: number; freq: number };
  delay?: number;
  duration: number;
  type?: OscillatorType;
  peakGain?: number;
  attack?: number;
  minGain?: number;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isEnabled: boolean = false;
  private volume: number = 0.7;
  private profile: SoundProfile = 'arcade';

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(ctx: AudioContext, opts: ToneOptions) {
    const start = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const peak = (opts.peakGain ?? 0.2) * this.volume;

    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.freq, start);
    if (opts.midFreq) {
      osc.frequency.setValueAtTime(opts.midFreq.freq, start + opts.midFreq.at);
    }
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(opts.endFreq, start + opts.duration);
    }

    if (opts.attack) {
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), start + opts.attack);
    } else {
      gain.gain.setValueAtTime(Math.max(0.001, peak), start);
    }
    gain.gain.exponentialRampToValueAtTime(opts.minGain ?? 0.0001, start + opts.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + opts.duration + 0.05);
  }

  public setEnabled(enabled: boolean) { this.isEnabled = enabled; }
  public getEnabled(): boolean { return this.isEnabled; }
  public setMuted(muted: boolean) { this.isEnabled = !muted; }
  public getMuted(): boolean { return !this.isEnabled; }
  public setVolume(vol: number) { this.volume = Math.max(0, Math.min(1, vol)); }
  public getVolume(): number { return this.volume; }
  public setProfile(profile: SoundProfile) { this.profile = profile; }
  public getProfile(): SoundProfile { return this.profile; }

  public playCorrect() {
    if (!this.isEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    if (this.profile === 'minimal') {
      this.playTone(ctx, { freq: 880, endFreq: 1320, duration: 0.3, peakGain: 0.2 });
      return;
    }

    if (this.profile === 'gameshow') {
      [1046.5, 1318.51, 1567.98].forEach((freq, i) => {
        this.playTone(ctx, { freq, delay: i * 0.06, duration: 0.45, peakGain: 0.25, attack: 0.02 });
      });
      return;
    }

    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      this.playTone(ctx, { freq, type: 'triangle', delay: i * 0.07, duration: 0.38, peakGain: 0.22, attack: 0.02 });
    });
  }

  public playWrong() {
    if (!this.isEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    if (this.profile === 'minimal') {
      this.playTone(ctx, { freq: 220, endFreq: 110, duration: 0.22, peakGain: 0.18 });
      return;
    }

    const type: OscillatorType = this.profile === 'gameshow' ? 'sawtooth' : 'square';
    [130, 138].forEach(freq => {
      this.playTone(ctx, { freq, type, duration: 0.4, peakGain: 0.2, minGain: 0.001 });
    });
  }

  public playTick() {
    if (!this.isEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.playTone(ctx, { freq: this.profile === 'gameshow' ? 950 : 800, duration: 0.04, peakGain: 0.12 });
  }

  public playTimeUp() {
    if (!this.isEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    [0, 0.14, 0.28].forEach(delay => {
      this.playTone(ctx, {
        freq: 587.33,
        midFreq: { at: 0.06, freq: 440 },
        type: 'square',
        delay,
        duration: 0.12,
        peakGain: 0.18,
        minGain: 0.001
      });
    });
  }

  public playClick() {
    if (!this.isEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.playTone(ctx, { freq: 520, endFreq: 920, duration: 0.04, peakGain: 0.08 });
  }

  public playFanfare() {
    if (!this.isEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const chords = [
      { f: [523.25, 659.25, 783.99], delay: 0, duration: 0.16 },
      { f: [523.25, 659.25, 783.99], delay: 0.18, duration: 0.16 },
      { f: [523.25, 659.25, 783.99], delay: 0.36, duration: 0.16 },
      { f: [659.25, 783.99, 1046.50], delay: 0.55, duration: 0.7 }
    ];
    const type: OscillatorType = this.profile === 'gameshow' ? 'sawtooth' : 'triangle';

    chords.forEach(({ f, delay, duration }) => {
      f.forEach(freq => {
        this.playTone(ctx, { freq, type, delay, duration, peakGain: 0.15, attack: 0.03 });
      });
    });
  }
}

export const sound = new SoundEngine();
