import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ActiveQuestionState } from '../../types/game';
import { useGameStore } from '../../store/useGameStore';
import { appendActivityLog } from '../../lib/activityLog';
import { getMediaRecord, isIdbUri, useMediaUrl } from '../../lib/mediaDb';
import { Button, Tooltip } from '../ui';
import { AlertTriangle, Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react';

const FADE_DURATION_MS = 500;
const COUNTDOWN_DURATION_MS = 3000;

interface QuestionMediaPlayerProps {
  activeQuestion: ActiveQuestionState;
  timerRemaining: number;
  timerDuration: number;
  isTimerRunning: boolean;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
}

export const QuestionMediaPlayer: React.FC<QuestionMediaPlayerProps> = ({
  activeQuestion,
  timerRemaining,
  timerDuration,
  isTimerRunning,
  startTimer,
  pauseTimer,
  resetTimer
}) => {
  const { question, isExpired, isRevealed } = activeQuestion;
  const setPlaybackState = useGameStore(state => state.setPlaybackState);
  const audioRef = useRef<HTMLAudioElement | HTMLVideoElement | null>(null);
  const countdownTimeoutRef = useRef<number | null>(null);
  const fadeIntervalRef = useRef<number | null>(null);
  const isFadingOutRef = useRef(false);
  const isCountingDown = activeQuestion.playbackPhase === 'countdown' && !isExpired;
  const isPlaying = (activeQuestion.playbackPhase === 'playing' || activeQuestion.isPlaying) && (!isExpired || Boolean(isRevealed));
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [idbFileName, setIdbFileName] = useState<{ uri: string; name: string } | null>(null);
  const [fallbackToVideoForQuestionId, setFallbackToVideoForQuestionId] = useState<string | null>(null);

  const normalizedAudioPath = question.audio && question.audio.trim() !== 'audio/' ? question.audio.trim() : undefined;
  const { url: resolvedAudioUrl, missing: audioMissing } = useMediaUrl(normalizedAudioPath);
  const { url: resolvedVideoUrl, missing: videoMissing } = useMediaUrl(question.video);
  const hasExplicitAudioSource = Boolean(
    normalizedAudioPath
    && !audioMissing
    && (isIdbUri(normalizedAudioPath) || /^(https?:|blob:|data:)/i.test(normalizedAudioPath))
  );
  const useVideoSource = Boolean(
    resolvedVideoUrl
    && (
      !resolvedAudioUrl
      || !hasExplicitAudioSource
      || fallbackToVideoForQuestionId === question.id
    )
  );
  const playbackUrl = useVideoSource ? resolvedVideoUrl : resolvedAudioUrl;
  const mediaMissing = useVideoSource ? videoMissing : audioMissing;
  const activeUri = useVideoSource ? question.video : normalizedAudioPath;

  const mediaFileName = !activeUri
    ? ''
    : isIdbUri(activeUri)
      ? (idbFileName?.uri === activeUri ? idbFileName.name : 'media')
      : (activeUri.split('/').pop() || activeUri);

  useEffect(() => {
    let active = true;
    if (!activeUri || !isIdbUri(activeUri)) return;
    getMediaRecord(activeUri).then((rec) => {
      if (active && rec?.name) setIdbFileName({ uri: activeUri, name: rec.name });
    });
    return () => { active = false; };
  }, [activeUri]);

  const cancelFade = useCallback(() => {
    if (fadeIntervalRef.current !== null) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
  }, []);

  const fadeVolume = useCallback((
    el: HTMLAudioElement | HTMLVideoElement,
    from: number,
    to: number,
    durationMs: number,
    onComplete?: () => void
  ) => {
    cancelFade();
    const startVol = Math.max(0, Math.min(1, from));
    const endVol = Math.max(0, Math.min(1, to));
    el.volume = startVol;
    const startTime = Date.now();

    fadeIntervalRef.current = window.setInterval(() => {
      const progress = Math.min(1, (Date.now() - startTime) / durationMs);
      el.volume = startVol + (endVol - startVol) * progress;
      if (progress >= 1) {
        cancelFade();
        onComplete?.();
      }
    }, 25);
  }, [cancelFade]);

  const stopMediaElement = useCallback((el: HTMLAudioElement | HTMLVideoElement | null, resetPosition = false) => {
    if (countdownTimeoutRef.current !== null) {
      clearTimeout(countdownTimeoutRef.current);
      countdownTimeoutRef.current = null;
    }
    cancelFade();
    isFadingOutRef.current = false;
    if (el) {
      el.pause();
      el.volume = 1;
      if (resetPosition) el.currentTime = question.snippetStart || 0;
    }
  }, [cancelFade, question.snippetStart]);

  const toggleAudio = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;

    if (isCountingDown) {
      stopMediaElement(el, false);
      setPlaybackState('idle');
      return;
    }

    if (isPlaying) {
      if (isFadingOutRef.current) return;
      isFadingOutRef.current = true;
      fadeVolume(el, el.volume, 0, FADE_DURATION_MS, () => {
        el.pause();
        el.volume = 1;
        isFadingOutRef.current = false;
        setPlaybackState('idle');
      });
      return;
    }

    setAudioError(null);
    setPlaybackState('countdown');

    // Unlock media element synchronously within the user gesture so delayed play() after 3s countdown is never blocked
    const targetTime = el.currentTime >= (question.snippetStart || 0) ? el.currentTime : (question.snippetStart || 0);
    el.muted = true;
    el.play()
      .then(() => {
        el.pause();
        el.currentTime = targetTime;
        el.muted = isAudioMuted;
      })
      .catch(() => {
        el.muted = isAudioMuted;
      });

    countdownTimeoutRef.current = window.setTimeout(() => {
      countdownTimeoutRef.current = null;
      const target = audioRef.current;
      if (!target) {
        setPlaybackState('idle');
        return;
      }

      isFadingOutRef.current = false;
      target.muted = isAudioMuted;
      target.volume = 0;
      target.play()
        .then(() => {
          setPlaybackState('playing');
          fadeVolume(target, 0, 1, FADE_DURATION_MS);
        })
        .catch(error => {
          target.volume = 1;
          setPlaybackState('idle');
          setAudioError('Media gagal diputar');
          appendActivityLog('audio.playback_failed', {
            context: 'operator_question',
            questionId: question.id,
            error: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined
          }, 'warning');
        });
    }, COUNTDOWN_DURATION_MS);
  }, [fadeVolume, isAudioMuted, isCountingDown, isPlaying, question.id, question.snippetStart, setPlaybackState, stopMediaElement]);

  const retryMedia = () => {
    const el = audioRef.current;
    if (!el) return;
    stopMediaElement(el, false);
    setAudioError(null);
    el.load();
    el.currentTime = question.snippetStart || 0;
    el.volume = 0;
    el.play().then(() => {
      setPlaybackState('playing');
      fadeVolume(el, 0, 1, FADE_DURATION_MS);
    }).catch(() => {
      el.volume = 1;
      setAudioError('Media gagal diputar');
      setPlaybackState('idle');
    });
  };

  useEffect(() => {
    const audioEl = audioRef.current;
    stopMediaElement(audioEl, true);
    return () => {
      stopMediaElement(audioEl, false);
    };
  }, [activeQuestion.question.id, stopMediaElement]);

  useEffect(() => {
    if (!isExpired || isRevealed) return;
    stopMediaElement(audioRef.current, false);
  }, [isExpired, isRevealed, stopMediaElement]);

  useEffect(() => {
    if (!isRevealed) return;
    const el = audioRef.current;
    if (!el || !playbackUrl) return;
    if (countdownTimeoutRef.current !== null) {
      clearTimeout(countdownTimeoutRef.current);
      countdownTimeoutRef.current = null;
    }
    if (!el.paused) return;

    isFadingOutRef.current = false;
    el.muted = isAudioMuted;
    el.volume = 0;
    el.play()
      .then(() => {
        fadeVolume(el, 0, 1, FADE_DURATION_MS);
      })
      .catch(() => {
        el.volume = 1;
      });
  }, [fadeVolume, isAudioMuted, isRevealed, playbackUrl]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.code !== 'Space') return;

      event.preventDefault();
      toggleAudio();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleAudio]);

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const current = audio.currentTime;
    setCurrentTime(current);

    if (!isRevealed && question.snippetDuration && question.snippetStart !== undefined) {
      const snippetEnd = question.snippetStart + question.snippetDuration;
      if (current >= snippetEnd - 0.5 && current < snippetEnd && !isFadingOutRef.current) {
        isFadingOutRef.current = true;
        fadeVolume(audio, audio.volume, 0, FADE_DURATION_MS);
      }
      if (current >= snippetEnd) {
        cancelFade();
        audio.pause();
        audio.currentTime = question.snippetStart;
        audio.volume = 1;
        isFadingOutRef.current = false;
        setPlaybackState('idle');
      }
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = parseFloat(event.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current) audioRef.current.currentTime = nextTime;
  };

  const formatSeconds = (seconds: number) => {
    if (isNaN(seconds)) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainder = Math.floor(seconds % 60);
    return `${minutes}:${remainder < 10 ? '0' : ''}${remainder}`;
  };

  const toggleAudioMute = () => {
    const nextMuted = !isAudioMuted;
    setIsAudioMuted(nextMuted);
    if (audioRef.current) audioRef.current.muted = nextMuted;
  };

  // 84px SVG circular ring math
  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  const safeDuration = timerDuration > 0 ? timerDuration : 20;
  const ratio = Math.max(0, Math.min(1, timerRemaining / safeDuration));
  const strokeDashoffset = circumference * (1 - ratio);
  const ringColor = timerRemaining <= 5
    ? '#E84D67'
    : ratio <= 0.5
      ? '#D99B26'
      : '#2EA26E';

  return (
    <div>
      {/* Hidden or Audio Element */}
      {useVideoSource ? (
        <video
          ref={audioRef as React.RefObject<HTMLVideoElement>}
          src={playbackUrl || undefined}
          muted={isAudioMuted}
          style={{ display: 'none' }}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={() => {
            if (audioRef.current) {
              setDuration(audioRef.current.duration);
              audioRef.current.currentTime = question.snippetStart || 0;
            }
            setAudioError(null);
          }}
          onEnded={() => {
            cancelFade();
            if (audioRef.current) audioRef.current.volume = 1;
            isFadingOutRef.current = false;
            setPlaybackState('idle');
          }}
          onError={() => {
            setPlaybackState('idle');
            setAudioError('Media tidak ditemukan atau gagal dimuat');
          }}
        />
      ) : (
        <audio
          ref={audioRef as React.RefObject<HTMLAudioElement>}
          src={playbackUrl || undefined}
          muted={isAudioMuted}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={() => {
            if (audioRef.current) {
              setDuration(audioRef.current.duration);
              audioRef.current.currentTime = question.snippetStart || 0;
            }
            setAudioError(null);
          }}
          onEnded={() => {
            cancelFade();
            if (audioRef.current) audioRef.current.volume = 1;
            isFadingOutRef.current = false;
            setPlaybackState('idle');
          }}
          onError={() => {
            if (resolvedVideoUrl && fallbackToVideoForQuestionId !== question.id) {
              setAudioError(null);
              setFallbackToVideoForQuestionId(question.id);
              return;
            }
            setPlaybackState('idle');
            setAudioError('Audio tidak ditemukan atau format tidak didukung');
            appendActivityLog('audio.file_error', {
              context: 'operator_question',
              questionId: question.id
            }, 'warning');
          }}
        />
      )}

      {/* Slim Amber Error Strip (Above Hero Card) */}
      {(audioError || mediaMissing) && (
        <div className="op-audio-error-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <AlertTriangle size={16} style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {mediaFileName ? `${mediaFileName}: ` : ''}
              {audioError || 'File belum di-upload di Admin'}
            </span>
          </div>
          {playbackUrl && (
            <Button
              variant="secondary"
              size="sm"
              onClick={retryMedia}
              style={{ flexShrink: 0, borderColor: '#E8BE5A', background: '#FFFFFF' }}
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {/* Hero Centerpiece Card */}
      <div className="op-hero-card">
        <div className="op-hero-main">
          {/* Left: 96px Countdown Ring + Manual Timer Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="op-ring-wrap" aria-label={`Timer ${timerRemaining} detik`}>
              <svg width="84" height="84" viewBox="0 0 84 84" style={{ transform: 'rotate(-90deg)' }}>
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke="rgba(66, 50, 41, 0.1)"
                  strokeWidth="7"
                />
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 0.85s linear, stroke 0.25s ease' }}
                />
              </svg>
              <span
                className="op-ring-value"
                style={{ color: timerRemaining === 0 ? '#E84D67' : 'var(--text-main)' }}
              >
                {timerRemaining === 0 ? '0' : timerRemaining}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span className="op-uppercase-label">
                {timerRemaining === 0 ? 'Waktu Habis!' : 'Timer'}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Tooltip content={isTimerRunning ? 'Pause timer' : 'Mulai hitung mundur manual'}>
                  <Button
                    variant={isTimerRunning ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={isTimerRunning ? pauseTimer : startTimer}
                    style={{ borderRadius: '12px' }}
                  >
                    {isTimerRunning ? <Pause size={14} /> : <Timer size={14} />}
                    <span>{isTimerRunning ? 'Pause' : 'Start Timer'}</span>
                  </Button>
                </Tooltip>

                <Tooltip content="Reset timer">
                  <Button
                    variant="secondary"
                    isIconOnly
                    size="sm"
                    onClick={() => resetTimer()}
                    aria-label="Reset Timer"
                    style={{ borderRadius: '12px' }}
                  >
                    <RotateCcw size={14} />
                  </Button>
                </Tooltip>
              </div>
            </div>
          </div>

          {/* Right: Primary Audio Play + Secondary Mute */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Tooltip content="Play / Pause lagu (Spasi)">
              <Button
                variant={isPlaying || isCountingDown ? 'primary' : 'rose'}
                size="lg"
                onClick={toggleAudio}
                disabled={!playbackUrl || (Boolean(isExpired) && !isRevealed)}
                style={{ borderRadius: '12px', padding: '10px 20px' }}
              >
                {isPlaying || isCountingDown ? <Pause size={18} /> : <Play size={18} />}
                <span>{isCountingDown ? '3.. 2.. 1..' : isPlaying ? 'Pause' : 'Play'}</span>
              </Button>
            </Tooltip>

            <Tooltip content={isAudioMuted ? 'Unmute audio' : 'Mute audio'}>
              <Button
                variant="secondary"
                isIconOnly
                size="md"
                onClick={toggleAudioMute}
                aria-label={isAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
                style={{ borderRadius: '12px' }}
              >
                {isAudioMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </Button>
            </Tooltip>
          </div>
        </div>

        {duration > 0 && (
          <div style={{ marginTop: '16px' }}>
            <input
              type="range"
              className="progress-slider"
              min={0}
              max={duration}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#6B594F', marginTop: '4px', fontWeight: 600 }}>
              <span>{formatSeconds(currentTime)}</span>
              <span>{formatSeconds(duration)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
