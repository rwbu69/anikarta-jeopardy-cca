import React, { useState, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';
import type { AudienceItem } from '../types/game';
import { Play, Pause, X, RotateCcw, Eye, Check, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui';
import { useMediaUrl } from '../lib/mediaDb';
import { ConfirmationDialog } from '../components/modals/ConfirmationDialog';
import { appendActivityLog } from '../lib/activityLog';

export const AudienceQuizView: React.FC = () => {
  const { 
    audienceQuestions, 
    playedAudienceIds, 
    toggleAudiencePlayed, 
    resetAudienceProgress 
  } = useGameStore();

  const [activeAudienceItem, setActiveAudienceItem] = useState<AudienceItem | null>(null);
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { url: resolvedAudioUrl, missing: mediaMissing } = useMediaUrl(activeAudienceItem?.audio);

  const handleOpenModal = (item: AudienceItem) => {
    setActiveAudienceItem(item);
    setIsRevealed(false);
    setIsPlaying(false);
    setAudioError(null);
  };

  const handleCloseModal = () => {
    if (audioRef.current) audioRef.current.pause();
    setActiveAudienceItem(null);
    setIsPlaying(false);
    setIsRevealed(false);
    setAudioError(null);
  };

  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setAudioError(null);
      audioRef.current.play().then(() => setIsPlaying(true)).catch(error => {
        setAudioError('Audio tidak dapat diputar. Pastikan file audio sudah diunggah di Admin.');
        appendActivityLog('audio.playback_failed', {
          context: 'audience_quiz',
          audienceCardId: activeAudienceItem?.id ?? null,
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined
        }, 'warning');
      });
    }
  };

  const handleFinish = (id: string) => {
    toggleAudiencePlayed(id);
    handleCloseModal();
  };

  return (
    <div className="board-container">
      <div className="content-container">
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <div>
            <h2 className="font-display" style={{ fontSize: '1.8rem', color: 'var(--text-main)' }}>
              Kuis Penonton
            </h2>
          </div>

          <Button 
            variant="danger"
            icon={<RotateCcw size={16} />}
            onClick={() => setConfirmReset(true)}
          >
            Reset Kartu Penonton
          </Button>
        </div>

        {/* 20 Cards Grid */}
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
                className={`point-tile tier-200 ${isPlayed ? 'played' : ''}`}
                style={{ minHeight: '90px' }}
                onClick={() => handleOpenModal(item)}
              >
                <span className="font-mono" style={{ fontSize: '1.6rem', fontWeight: 800 }}>
                  #{item.number}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Audience Question Modal */}
      {activeAudienceItem && (
        <div className="modal-overlay">
          <div className="vn-modal-dialogue" style={{ textAlign: 'center' }}>
            <Button
              variant="ghost"
              isIconOnly
              size="sm"
              className="vn-modal-close-btn"
              onClick={handleCloseModal}
              title="Tutup"
              icon={<X size={16} />}
            />

            <div className="dialogue-nameplate">
              Nomor {activeAudienceItem.number}
            </div>

            {/* Audio Player */}
            <div className="media-controller" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <audio
                ref={audioRef}
                src={resolvedAudioUrl || undefined}
                onEnded={() => setIsPlaying(false)}
                onError={() => {
                  setIsPlaying(false);
                  setAudioError('File audio tidak ditemukan atau format tidak didukung.');
                  appendActivityLog('audio.file_error', {
                    context: 'audience_quiz',
                    audienceCardId: activeAudienceItem.id
                  }, 'warning');
                }}
              />
              <Button
                variant={isPlaying ? 'primary' : 'secondary'}
                size="lg"
                icon={isPlaying ? <Pause size={20} /> : <Play size={20} />}
                onClick={toggleAudio}
                disabled={!resolvedAudioUrl}
              >
                {isPlaying ? 'Jeda Lagu' : 'Putar Cuplikan Lagu'}
              </Button>
              {(audioError || mediaMissing) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#A62840', fontSize: '0.84rem', fontWeight: 700 }}>
                  <AlertCircle size={15} />
                  <span>{audioError || 'File audio belum diunggah di Admin.'}</span>
                </div>
              )}
            </div>

            {/* Question Text / Answer */}
            <div className="dialogue-textbox">
              {!isRevealed ? (
                <div>
                  <div className="dialogue-text">Penonton, Tebak Lagu Ini</div>
                </div>
              ) : (
                <div className="revealed-answer-box">
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#175438', marginBottom: '4px' }}>
                    Jawaban:
                  </div>
                  <div className="revealed-title">{activeAudienceItem.title}</div>
                  <div className="revealed-artist">{activeAudienceItem.artist}</div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              {!isRevealed ? (
                <Button
                  variant="primary"
                  size="lg"
                  icon={<Eye size={18} />}
                  onClick={() => setIsRevealed(true)}
                >
                  Buka Jawaban
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  icon={<Check size={18} />}
                  onClick={() => handleFinish(activeAudienceItem.id)}
                >
                  Tandai Selesai
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
      <ConfirmationDialog
        open={confirmReset}
        title="Reset kuis penonton?"
        description="Semua kartu kuis penonton akan kembali berstatus belum dimainkan. Skor dan progres papan utama tidak berubah."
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
