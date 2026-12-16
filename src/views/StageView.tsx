import React, { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';
import { BoardGrid } from '../components/board/BoardGrid';
import { Scoreboard } from '../components/scoreboard/Scoreboard';
import { LeaderboardModal } from '../components/modals/LeaderboardModal';
import { Mascot } from '../components/common/Mascot';
import { useMediaUrl } from '../lib/mediaDb';
import { CheckCircle2, Clock, Disc3, XCircle } from 'lucide-react';

export const StageView: React.FC = () => {
  const { 
    settings, 
    activeQuestion, 
    stageReaction,
    timerRemaining, 
    isTimerRunning,
    requestSync
  } = useGameStore();

  const { url: logoUrl } = useMediaUrl(settings.logoPath);

  useEffect(() => {
    requestSync();
  }, [requestSync]);

  const showTimerInHeader = settings.showStageTimerAlways !== false;
  const showScoreboard = settings.showStageScoreboard !== false;
  const isUrgent = timerRemaining <= 5 && timerRemaining > 0;
  const isTimeUp = timerRemaining === 0;

  return (
    <div className="app-container" style={{ minHeight: '100vh', background: 'var(--bg-page)' }}>
      {/* Projector Header (Cinema Clean) */}
      <header 
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'var(--space-4) var(--space-7)',
          background: 'var(--bg-surface)',
          borderBottom: '2px solid var(--border-pastel)',
          gap: '16px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Event Logo"
              style={{ height: '42px', width: '42px', objectFit: 'contain', borderRadius: '10px' }}
            />
          ) : (
            settings.showMascotStage !== false && (
              <Mascot variant="avatar" size={44} />
            )
          )}
          <span className="font-display" style={{ fontSize: '1.8rem', fontWeight: 800 }}>
            {settings.eventTitle || 'CCA ANIKARTA'}
          </span>
        </div>

        {/* Stage Timer (Displayed once, operator-triggered) */}
        {showTimerInHeader && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              className={`timer-pill ${isUrgent || isTimeUp ? 'urgent' : ''}`}
              style={{
                fontSize: '1.15rem',
                padding: '8px 16px',
                border: isTimerRunning ? '2px solid var(--color-accent-rose)' : '2px solid var(--border-pastel)'
              }}
              title="Timer dikontrol oleh Operator"
            >
              <Clock size={18} />
              <span className="font-mono" style={{ fontWeight: 800 }}>
                {isTimeUp ? "TIME'S UP" : `${timerRemaining}s`}
              </span>
              {isTimerRunning && (
                <span style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.75 }}>
                  • LIVE
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Board Area */}
      <main className="board-container">
        <BoardGrid readOnly />
      </main>

      {/* Projector Question Overlay */}
      {activeQuestion && (
        <div className="modal-overlay">
          <div className="vn-modal-dialogue" style={{ maxWidth: 'var(--modal-max-lg)', textAlign: 'center' }}>
            {/* Category Nameplate */}
            <div className="dialogue-nameplate" style={{ fontSize: '1.1rem', padding: '8px 24px', marginBottom: 'var(--space-5)' }}>
              <span>{activeQuestion.categoryName}</span>
              <span style={{ opacity: 0.4 }}>•</span>
              <span style={{ color: 'var(--color-accent-rose)' }}>{activeQuestion.question.points} PTS</span>
            </div>

            {/* Interactive Operator Reaction Banner (Benar / Salah) */}
            {stageReaction && (
              <div>
                <div className={`stage-reaction-banner ${stageReaction.type}`}>
                  {stageReaction.type === 'correct' ? (
                    <CheckCircle2 size={22} />
                  ) : (
                    <XCircle size={22} />
                  )}
                  <span>
                    {stageReaction.type === 'correct'
                      ? `BENAR! ${stageReaction.teamName ? `${stageReaction.teamName} ` : ''}+${stageReaction.points ?? activeQuestion.question.points} PTS`
                      : `SALAH! ${stageReaction.teamName ? `(${stageReaction.teamName})` : ''}${stageReaction.points ? ` ${stageReaction.points} PTS` : ''}`}
                  </span>
                </div>
              </div>
            )}

            {/* Question Dialogue Box or Revealed Answer */}
            <div className="dialogue-textbox" style={{ minHeight: '180px', padding: 'var(--space-7)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-6)', marginBottom: 0 }}>
              {settings.showMascotStage !== false && (
                <Mascot variant="compact" size={120} />
              )}
              <div style={{ flex: 1, textAlign: 'center' }}>
                {!activeQuestion.isRevealed ? (
                  <div>
                    <div style={{ display: 'inline-flex', marginBottom: '12px' }}>
                      <Disc3 size={44} color="var(--color-accent-rose)" className="animate-spin" />
                    </div>
                    <div className="dialogue-text" style={{ fontSize: '1.8rem' }}>
                      {settings.stageIdleText || 'Dengarkan Cuplikan Lagu'}
                    </div>
                  </div>
                ) : (
                  <div className="revealed-answer-box" style={{ padding: 'var(--space-5)', marginBottom: 0 }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#175438', marginBottom: '6px' }}>
                      Answer
                    </div>
                    <div className="revealed-title" style={{ fontSize: '2.2rem' }}>
                      {activeQuestion.question.title}
                    </div>
                    <div className="revealed-artist" style={{ fontSize: '1.5rem', marginTop: '6px' }}>
                      {activeQuestion.question.artist}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Live Scoreboard */}
      {showScoreboard && <Scoreboard allowDirectAdjust={false} />}

      {/* Podium Winner Modal */}
      <LeaderboardModal />
    </div>
  );
};
