import { useEffect, useRef, useState } from 'react';
import { useGameStore } from './store/useGameStore';
import { Navbar } from './components/common/Navbar';
import { BoardGrid } from './components/board/BoardGrid';
import { Scoreboard } from './components/scoreboard/Scoreboard';
import { OperatorQuestionModal } from './components/modals/OperatorQuestionModal';
import { SetupModal } from './components/modals/SetupModal';
import { TeamManagementModal } from './components/modals/TeamManagementModal';
import { TiebreakerModal } from './components/modals/TiebreakerModal';
import { LeaderboardModal } from './components/modals/LeaderboardModal';
import { StageView } from './views/StageView';
import { AudienceQuizView } from './views/AudienceQuizView';
import { AdminView } from './views/AdminView';
import { Button } from './components/ui';
import { Swords, Undo2, Users } from 'lucide-react';
import { appendActivityLog } from './lib/activityLog';

export function App() {
  const [isTeamManagerOpen, setIsTeamManagerOpen] = useState(false);
  const hasLoggedStartup = useRef(false);
  const isStandaloneStage = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('view') === 'stage';
  const { 
    activeView, 
    setActiveView, 
    initFromStorage,
    activeQuestion,
    isTimerRunning,
    tickTimer,
    settings,
    tiebreakers,
    openTiebreakerModal,
    scoreHistory,
    undoLastScore
  } = useGameStore();

  useEffect(() => {
    initFromStorage();

    // Check URL parameters for direct view routing (e.g. ?view=stage for projector)
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    if (viewParam === 'stage') {
      setActiveView('stage');
    } else if (viewParam === 'host') {
      setActiveView('game');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (viewParam === 'audience') {
      setActiveView('audience');
    } else if (viewParam === 'admin') {
      setActiveView('admin');
    }

    if (!hasLoggedStartup.current) {
      appendActivityLog('app.started', { requestedView: viewParam ?? 'game' });
      hasLoggedStartup.current = true;
    }

  }, [initFromStorage, setActiveView]);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      appendActivityLog('runtime.window_error', {
        message: event.message,
        source: event.filename,
        line: event.lineno,
        column: event.colno,
        stack: event.error instanceof Error ? event.error.stack : undefined
      }, 'error');
    };
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      appendActivityLog('runtime.unhandled_rejection', {
        message: reason instanceof Error ? reason.message : String(reason),
        stack: reason instanceof Error ? reason.stack : undefined
      }, 'error');
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Global operator timer loop (runs only on non-stage tabs so Stage stays synced via BroadcastChannel)
  useEffect(() => {
    if (!isTimerRunning || activeView === 'stage') return;
    const interval = setInterval(() => {
      tickTimer();
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning, activeView, tickTimer]);

  // Only hide Navbar when opened in a dedicated projector window (?view=stage)
  if (isStandaloneStage) {
    return <StageView />;
  }

  return (
    <div className="app-container">
      <Navbar />

      {activeView === 'game' && (
        <>
          <main className="board-container">
            <div className="operator-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Users size={15} />}
                  onClick={() => setIsTeamManagerOpen(true)}
                  title="Edit nama, warna, atau jumlah tim"
                >
                  Atur Tim
                </Button>
                {settings.enableTieBreaker !== false && tiebreakers.length > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Swords size={15} />}
                    onClick={openTiebreakerModal}
                    title="Buka babak Tie-Breaker"
                  >
                    Tie-Breaker
                  </Button>
                )}
              </div>

              {scoreHistory.length > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Undo2 size={14} />}
                  onClick={() => undoLastScore()}
                  title="Batalkan perubahan skor terakhir"
                >
                  Undo Skor
                </Button>
              )}
            </div>
            <BoardGrid />
          </main>
          <Scoreboard allowDirectAdjust />
          <OperatorQuestionModal key={activeQuestion?.question.id ?? 'closed'} />
          <SetupModal />
          {isTeamManagerOpen && (
            <TeamManagementModal onClose={() => setIsTeamManagerOpen(false)} />
          )}
          <TiebreakerModal />
          <LeaderboardModal />
        </>
      )}

      {activeView === 'stage' && <StageView />}
      {activeView === 'audience' && <AudienceQuizView />}
      {activeView === 'admin' && <AdminView />}
    </div>
  );
}

export default App;
