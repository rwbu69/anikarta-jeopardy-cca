import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ActiveQuestionState } from '../../types/game';
import { appendActivityLog } from '../../lib/activityLog';
import { useMediaUrl } from '../../lib/mediaDb';
import { Button } from '../ui';
import { AlertCircle, Clock, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface QuestionAudioPanelProps {
  activeQuestion: ActiveQuestionState;
  timerRemaining: number;
  isTimerRunning: boolean;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
}

export const QuestionAudioPanel: React.FC<QuestionAudioPanelProps> = ({
  activeQuestion,
  timerRemaining,
  isTimerRunning,
  startTimer,
  pauseTimer,
  resetTimer
}) => {
  const { question } = activeQuestion;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const { url: resolvedAudioUrl, missing: mediaMissing } = useMediaUrl(question.audio);

  const toggleAudio = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    setAudioError(null);
    audioRef.current.play().then(() => setIsPlaying(true)).catch(error => {
      setAudioError('Audio tidak dapat diputar. Pastikan file audio tersedia di Admin.');
      appendActivityLog('audio.playback_failed', {
        context: 'operator_question',
        questionId: question.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      }, 'warning');
    });
  }, [isPlaying, question.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = question.snippetStart || 0;
    return () => audio.pause();
  }, [activeQuestion, question.snippetStart]);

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

    if (question.snippetDuration && question.snippetStart !== undefined) {
      const snippetEnd = question.snippetStart + question.snippetDuration;
      if (current >= snippetEnd) {
        audio.pause();
        audio.currentTime = question.snippetStart;
        setIsPlaying(false);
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

  return (
    <div className="media-controller">
      <audio
        ref={audioRef}
        src={resolvedAudioUrl || undefined}
        muted={isAudioMuted}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration);
            audioRef.current.currentTime = question.snippetStart || 0;
          }
          setAudioError(null);
        }}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          setAudioError('File audio tidak ditemukan atau format tidak didukung.');
          appendActivityLog('audio.file_error', {
            context: 'operator_question',
            questionId: question.id
          }, 'warning');
        }}
      />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Button
            variant={isPlaying ? 'primary' : 'secondary'}
            size="sm"
            onClick={toggleAudio}
            title="Play / Pause Audio (Space)"
            style={{ minWidth: '92px' }}
            disabled={!resolvedAudioUrl}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </Button>

          <Button
            variant="secondary"
            isIconOnly
            size="sm"
            onClick={toggleAudioMute}
            title={isAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
            aria-label={isAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isAudioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </Button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div className={`timer-pill ${timerRemaining <= 5 && timerRemaining > 0 ? 'urgent' : ''}`}>
            <Clock size={15} />
            <span>{timerRemaining}s</span>
          </div>

          <Button
            variant={isTimerRunning ? 'primary' : 'secondary'}
            isIconOnly
            size="sm"
            onClick={isTimerRunning ? pauseTimer : startTimer}
            title={isTimerRunning ? 'Jeda Waktu' : 'Mulai Waktu'}
            aria-label={isTimerRunning ? 'Jeda Waktu' : 'Mulai Waktu'}
          >
            {isTimerRunning ? <Pause size={13} /> : <Play size={13} />}
          </Button>

          <Button
            variant="secondary"
            isIconOnly
            size="sm"
            onClick={() => resetTimer()}
            title="Ulangi Waktu"
            aria-label="Ulangi Waktu"
          >
            <RotateCcw size={13} />
          </Button>
        </div>
      </div>

      {(audioError || mediaMissing) && (
        <div
          title="Upload file audio di tab Admin atau cek path file"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '7px 12px',
            marginBottom: '10px',
            borderRadius: '10px',
            background: 'var(--color-danger-soft)',
            color: '#A62840',
            fontSize: '0.82rem',
            fontWeight: 700
          }}
        >
          <AlertCircle size={14} />
          <span>{audioError || 'Audio belum di-upload (cek Admin).'}</span>
        </div>
      )}

      <input
        type="range"
        className="progress-slider"
        min={0}
        max={duration || 100}
        step={0.1}
        value={currentTime}
        onChange={handleSeek}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-sub)', marginTop: '4px' }}>
        <span className="font-mono">{formatSeconds(currentTime)}</span>
        <span className="font-mono">{formatSeconds(duration)}</span>
      </div>

      {isPlaying && (
        <div className="audio-visualizer">
          {Array.from({ length: 16 }).map((_, index) => (
            <div
              key={index}
              className="vis-bar"
              style={{
                transform: `scaleY(${Math.max(10, Math.sin((currentTime * 4) + index) * 32 + 16) / 48})`,
                opacity: 0.85
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
