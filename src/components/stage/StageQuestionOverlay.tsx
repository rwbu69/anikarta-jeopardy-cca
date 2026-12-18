import React, { useEffect, useState } from 'react';
import { Clock, Disc3, XCircle } from 'lucide-react';
import type { ActiveQuestionState, GameSettings, StageReactionState } from '../../types/game';
import { useMediaUrl } from '../../lib/mediaDb';
import { Mascot } from '../common/Mascot';
import { AnswerDisplay } from '../common/AnswerDisplay';

interface StageQuestionOverlayProps {
  activeQuestion: ActiveQuestionState;
  stageReaction: StageReactionState | null;
  settings: GameSettings;
  timerRemaining: number;
  timerDuration: number;
  isTimerRunning: boolean;
  hasTimerStarted: boolean;
}

export const StageQuestionOverlay: React.FC<StageQuestionOverlayProps> = ({
  activeQuestion,
  stageReaction,
  settings,
  timerRemaining,
  timerDuration,
  isTimerRunning,
  hasTimerStarted
}) => {
  const { url: revealVideoUrl } = useMediaUrl(activeQuestion.question.video);
  const [revealProgress, setRevealProgress] = useState<{ questionId: string; step: 2 | 3 } | null>(null);
  const [countdownProgress, setCountdownProgress] = useState<{ questionId: string; step: '2' | '1' } | null>(null);

  const playbackPhase = activeQuestion.playbackPhase ?? (activeQuestion.isPlaying ? 'playing' : 'idle');
  const countdownStep: '3' | '2' | '1' = countdownProgress?.questionId === activeQuestion.question.id
    ? countdownProgress.step
    : '3';

  useEffect(() => {
    if (playbackPhase !== 'countdown') return;
    const qId = activeQuestion.question.id;
    const t1 = setTimeout(() => setCountdownProgress({ questionId: qId, step: '2' }), 1000);
    const t2 = setTimeout(() => setCountdownProgress({ questionId: qId, step: '1' }), 2000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [activeQuestion.question.id, playbackPhase]);

  const revealStep: 0 | 1 | 2 | 3 = !activeQuestion.isRevealed
    ? 0
    : revealProgress?.questionId === activeQuestion.question.id
      ? revealProgress.step
      : 1;

  useEffect(() => {
    if (!activeQuestion.isRevealed) return;

    const suspenseMs = settings.revealSuspenseMs ?? 2000;
    const qId = activeQuestion.question.id;
    const t1 = setTimeout(() => setRevealProgress({ questionId: qId, step: 2 }), suspenseMs);
    const t2 = setTimeout(() => setRevealProgress({ questionId: qId, step: 3 }), suspenseMs + 1000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [activeQuestion.question.id, activeQuestion.isRevealed, settings.revealSuspenseMs]);

  const isUrgent = timerRemaining <= 5 && timerRemaining > 0;
  const isTimeUp = timerRemaining === 0;
  const timerPercent = timerDuration > 0 ? Math.max(0, Math.min(100, (timerRemaining / timerDuration) * 100)) : 0;

  return (
    <div className="modal-overlay">
      <div className="modal-dialog" style={{ maxWidth: 'var(--modal-max-lg)', textAlign: 'center' }}>
        <div className="dialogue-nameplate" style={{ fontSize: '1.1rem', padding: '8px 24px', marginBottom: 'var(--space-5)' }}>
          <span>{activeQuestion.categoryName}</span>
          <span style={{ opacity: 0.4 }}>•</span>
          <span style={{ color: 'var(--color-accent-rose)' }}>{activeQuestion.question.points} PTS</span>
        </div>

        {stageReaction && stageReaction.type === 'wrong' && (
          <div>
            <div className="stage-reaction-banner wrong">
              <XCircle size={22} />
              <span>
                {`SALAH! ${stageReaction.teamName ? `(${stageReaction.teamName})` : ''}${stageReaction.points ? ` ${stageReaction.points} PTS` : ''}`}
              </span>
            </div>
          </div>
        )}

        <div className="dialogue-textbox" style={{ minHeight: '180px', padding: 'var(--space-7)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-6)', marginBottom: 0 }}>
          {settings.showMascotStage !== false && (
            <Mascot variant="compact" size={120} />
          )}
          <div style={{ flex: 1, textAlign: 'center' }}>
            {!activeQuestion.isRevealed ? (
              playbackPhase === 'countdown' ? (
                <div key={countdownStep} style={{ animation: 'softFadeSlide 0.2s ease-out' }}>
                  <div className="dialogue-text" style={{ fontSize: '3rem', color: 'var(--color-accent-rose)', fontWeight: 800 }}>
                    {countdownStep}
                  </div>
                </div>
              ) : playbackPhase === 'playing' ? (
                <div style={{ animation: 'softFadeSlide 0.2s ease-out' }}>
                  <div style={{ display: 'inline-flex', marginBottom: '12px' }}>
                    <Disc3 size={44} color="var(--color-accent-rose)" className="animate-spin" />
                  </div>
                  <div className="dialogue-text" style={{ fontSize: '1.8rem' }}>
                    Apa hayo jawabannya?
                  </div>
                </div>
              ) : (
                <div style={{ animation: 'softFadeSlide 0.2s ease-out' }}>
                  <div className="dialogue-text" style={{ fontSize: '1.8rem' }}>
                    Siap menebak?
                  </div>
                </div>
              )
            ) : revealStep <= 1 ? (
              <div className="dialogue-text" style={{ fontSize: '1.75rem', animation: 'softFadeSlide 0.2s ease-out' }}>
                Jawaban yang benar adalah....
              </div>
            ) : (
              <div className="revealed-answer-box" style={{ padding: 'var(--space-5)', marginBottom: 0 }}>
                {revealVideoUrl && (
                  <video
                    src={revealVideoUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    style={{
                      width: '100%',
                      maxHeight: '220px',
                      borderRadius: '10px',
                      marginBottom: '12px',
                      background: '#1E1815',
                      objectFit: 'contain'
                    }}
                  />
                )}
                <AnswerDisplay
                  animeTitle={activeQuestion.question.animeTitle}
                  title={activeQuestion.question.title}
                  artist={activeQuestion.question.artist}
                  variant="stage"
                />
                {revealStep >= 3 && stageReaction?.type === 'correct' && (
                  <div
                    style={{
                      marginTop: '14px',
                      paddingTop: '12px',
                      borderTop: '1.5px solid #BFEAD3',
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      color: '#175438',
                      animation: 'softFadeSlide 0.2s ease-out'
                    }}
                  >
                    +{stageReaction.points ?? activeQuestion.question.points} poin ke {stageReaction.teamName} !!
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {hasTimerStarted && !activeQuestion.isRevealed && (
          <div className={`stage-modal-timer ${isUrgent || isTimeUp ? 'urgent' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '1.15rem', color: isUrgent || isTimeUp ? 'var(--color-danger)' : 'var(--text-main)' }}>
                <span className={isTimerRunning ? 'stage-timer-icon-tick' : undefined} style={{ display: 'inline-flex' }}>
                  <Clock size={20} />
                </span>
                <span className="font-mono">
                  {isTimeUp ? 'Waktu Habis!' : `${timerRemaining}s`}
                </span>
              </div>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: isUrgent || isTimeUp ? 'var(--color-danger)' : 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {isTimeUp ? 'Time Over' : isTimerRunning ? 'Counting Down' : 'Paused'}
              </span>
            </div>
            <div className="stage-timer-progress-track">
              <div
                className={`stage-timer-progress-bar ${isUrgent || isTimeUp ? 'urgent' : ''}`}
                style={{ width: `${timerPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
