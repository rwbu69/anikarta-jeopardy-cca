import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { Play, Pause, X, RotateCcw, Eye, Check, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui';
import { AnswerDisplay } from '../components/common/AnswerDisplay';
import { useMediaUrl } from '../lib/mediaDb';
import { ConfirmationDialog } from '../components/modals/ConfirmationDialog';
import { appendActivityLog } from '../lib/activityLog';

export const AudienceQuizView: React.FC = () => {
  const {
    audienceQuestions,
    playedAudienceIds,
    activeAudienceQuestion,
    openAudienceQuestion,
    revealAudienceAnswer,
    closeAudienceQuestion,
    resetAudienceProgress
  } = useGameStore();

  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const activeItem = activeAudienceQuestion?.item ?? null;
  const isRevealed = activeAudienceQuestion?.isRevealed ?? false;
  const { url: resolvedAudioUrl, missing: audioMissing } = useMediaUrl(activeItem?.audio);
  const { url: resolvedVideoUrl } = useMediaUrl(activeItem?.video);
  const hasExplicitAudio = Boolean(
    activeItem?.audio
    && !audioMissing
    && /^(idb:|https?:|blob:|data:)/i.test(activeItem.audio.trim())
  );
  const playbackUrl = (resolvedVideoUrl && (!resolvedAudioUrl || !hasExplicitAudio))
    ? resolvedVideoUrl
    : (resolvedAudioUrl || resolvedVideoUrl);
  const mediaMissing = !playbackUrl && audioMissing;

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio) audio.pause();
    };
  }, [activeItem?.id]);

  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    setAudioError(null);
    const snippetStart = activeItem?.snippetStart ?? 0;
    if (snippetStart > 0 && audioRef.current.currentTime < snippetStart) {
      audioRef.current.currentTime = snippetStart;
    }
    audioRef.current.play().then(() => setIsPlaying(true)).catch(error => {
      setAudioError('Audio tidak dapat diputar. Pastikan file audio sudah diunggah di Admin.');
      appendActivityLog('audio.playback_failed', {
        context: 'audience_quiz',
        audienceCardId: activeItem?.id ?? null,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      }, 'warning');
    });
  };

  const handleClose = (markAsPlayed: boolean) => {
    if (audioRef.current) audioRef.current.pause();
    setIsPlaying(false);
    setAudioError(null);
    closeAudienceQuestion(markAsPlayed);
  };

  return (
    <div className="board-container">
      <div className="content-container">
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-5)' }}>
          <h2 className="font-display" style={{ fontSize: '1.6rem', color: 'var(--text-main)' }}>
            Kuis Penonton
          </h2>

          <Button
            variant="danger"
            size="sm"
            icon={<RotateCcw size={15} />}
            onClick={() => setConfirmReset(true)}
          >
            Reset Kartu Penonton
          </Button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
            gap: 'var(--space-4)',
            width: '100%'
          }}
        >
          {audienceQuestions.map((item) => {
            const isPlayed = playedAudienceIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={`point-tile tier-200 ${isPlayed ? 'played' : ''}`}
                style={{ minHeight: '86px' }}
                onClick={() => {
                  setIsPlaying(false);
                  setAudioError(null);
                  openAudienceQuestion(item);
                }}
              >
                <span className="font-mono" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                  #{item.number}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {activeItem && (
        <div className="modal-overlay">
          <div className="modal-dialog" style={{ textAlign: 'center' }}>
            <Button
              variant="ghost"
              isIconOnly
              size="sm"
              className="modal-close-btn"
              onClick={() => handleClose(false)}
              title="Tutup tanpa menandai selesai"
              icon={<X size={16} />}
            />

            <div className="dialogue-nameplate">
              Nomor {activeItem.number}
            </div>

            <div className="media-controller" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <audio
                ref={audioRef}
                src={playbackUrl || undefined}
                onTimeUpdate={() => {
                  const audio = audioRef.current;
                  if (!audio || isRevealed || !activeItem?.snippetDuration) return;
                  const endAt = (activeItem.snippetStart ?? 0) + activeItem.snippetDuration;
                  if (audio.currentTime >= endAt) {
                    audio.pause();
                    audio.currentTime = activeItem.snippetStart ?? 0;
                    setIsPlaying(false);
                  }
                }}
                onEnded={() => setIsPlaying(false)}
                onError={() => {
                  setIsPlaying(false);
                  setAudioError('File audio tidak ditemukan atau format tidak didukung.');
                  appendActivityLog('audio.file_error', {
                    context: 'audience_quiz',
                    audienceCardId: activeItem.id
                  }, 'warning');
                }}
              />
              <Button
                variant={isPlaying ? 'primary' : 'secondary'}
                size="lg"
                icon={isPlaying ? <Pause size={20} /> : <Play size={20} />}
                onClick={toggleAudio}
                disabled={!playbackUrl}
              >
                {isPlaying ? 'Pause' : 'Play'}
              </Button>
              {(audioError || mediaMissing) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#A62840', fontSize: '0.84rem', fontWeight: 700 }}>
                  <AlertCircle size={15} />
                  <span>{audioError || 'File audio belum diupload di Admin.'}</span>
                </div>
              )}
            </div>

            {/* Operator-only Answer Preview */}
            <div
              className="revealed-answer-box"
              style={{
                borderStyle: isRevealed ? 'solid' : 'dashed',
                textAlign: 'left'
              }}
              title={isRevealed ? 'Sudah tampil di Stage' : 'Cuma tampil di Operator sampai dibuka ke Stage'}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#1B6342', marginBottom: '4px' }}>
                {isRevealed ? 'Jawaban Terbuka' : 'Jawaban Belum Dibuka'}
              </div>
              <AnswerDisplay
                animeTitle={activeItem.animeTitle}
                title={activeItem.title}
                artist={activeItem.artist}
                variant="operator"
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              {!isRevealed ? (
                <Button
                  variant="primary"
                  size="lg"
                  icon={<Eye size={18} />}
                  onClick={() => {
                    revealAudienceAnswer();
                    if (audioRef.current && audioRef.current.paused && playbackUrl) {
                      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
                    }
                  }}
                >
                  Buka Jawaban
                </Button>
              ) : (
                <Button
                  variant="success"
                  size="lg"
                  icon={<Check size={18} />}
                  onClick={() => handleClose(true)}
                >
                  Selesai
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={confirmReset}
        title="Reset Kartu Penonton"
        description="Semua kartu kuis penonton akan dibuka kembali agar bisa dimainkan ulang."
        confirmLabel="Reset Kartu"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetAudienceProgress();
          setConfirmReset(false);
        }}
      />
    </div>
  );
};
