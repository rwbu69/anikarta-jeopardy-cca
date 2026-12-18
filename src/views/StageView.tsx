import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { BoardGrid } from '../components/board/BoardGrid';
import { Scoreboard } from '../components/scoreboard/Scoreboard';
import { LeaderboardModal } from '../components/modals/LeaderboardModal';
import { StageQuestionOverlay } from '../components/stage/StageQuestionOverlay';
import { StageAudienceOverlay } from '../components/stage/StageAudienceOverlay';
import { BrandHeader } from '../components/common/BrandHeader';
import { Button, Tooltip } from '../components/ui';
import { toggleStageFullscreen } from '../lib/platform';

export const StageView: React.FC = () => {
  const {
    settings,
    activeQuestion,
    activeAudienceQuestion,
    stageDisplayMode,
    audienceQuestions,
    playedAudienceIds,
    stageReaction,
    timerRemaining,
    timerDuration,
    isTimerRunning,
    hasTimerStarted,
    requestSync
  } = useGameStore();

  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    requestSync();
  }, [requestSync]);

  const handleToggleFullscreen = async () => {
    try {
      const next = await toggleStageFullscreen();
      setIsFullscreen(next);
    } catch {
      // Ignore fullscreen denial
    }
  };

  const showScoreboard = settings.showStageScoreboard !== false && stageDisplayMode !== 'audience';

  return (
    <div className="app-container" style={{ minHeight: '100vh', background: 'var(--bg-page)' }}>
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
        <BrandHeader context="stage" />

        <Tooltip content={isFullscreen ? 'Keluar Fullscreen' : 'Fullscreen Stage'} position="bottom">
          <Button
            variant="secondary"
            isIconOnly
            size="sm"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Stage'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </Button>
        </Tooltip>
      </header>

      <main className="board-container">
        {stageDisplayMode === 'audience' ? (
          <div className="content-container">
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
                  <div
                    key={item.id}
                    className={`point-tile tier-200 ${isPlayed ? 'played' : ''}`}
                    style={{ minHeight: '86px', cursor: 'default' }}
                  >
                    <span className="font-mono" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                      #{item.number}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <BoardGrid readOnly />
        )}
      </main>

      {activeQuestion && (
        <StageQuestionOverlay
          activeQuestion={activeQuestion}
          stageReaction={stageReaction}
          settings={settings}
          timerRemaining={timerRemaining}
          timerDuration={timerDuration}
          isTimerRunning={isTimerRunning}
          hasTimerStarted={hasTimerStarted}
        />
      )}

      {activeAudienceQuestion && (
        <StageAudienceOverlay
          activeAudience={activeAudienceQuestion}
          settings={settings}
        />
      )}

      {showScoreboard && <Scoreboard allowDirectAdjust={false} />}

      <LeaderboardModal />
    </div>
  );
};
