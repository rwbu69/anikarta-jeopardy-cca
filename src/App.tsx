import { useEffect, useRef, useState } from 'react';
import { useGameStore } from './store/useGameStore';
import { Navbar } from './components/common/Navbar';
import { BoardGrid } from './components/board/BoardGrid';
import { Scoreboard } from './components/scoreboard/Scoreboard';
import { HostQuestionModal } from './components/modals/HostQuestionModal';
import { SetupModal } from './components/modals/SetupModal';
import { TeamManagementModal } from './components/modals/TeamManagementModal';
import { TiebreakerModal } from './components/modals/TiebreakerModal';
import { LeaderboardModal } from './components/modals/LeaderboardModal';
import { StageView } from './views/StageView';
import { AudienceQuizView } from './views/AudienceQuizView';
import { AdminView } from './views/AdminView';
import { Button } from './components/ui';
import { Users } from 'lucide-react';
import { appendActivityLog } from './lib/activityLog';

export function App() {
  const [isTeamManagerOpen, setIsTeamManagerOpen] = useState(false);
  const hasLoggedStartup = useRef(false);
  const { 
    activeView, 
    setActiveView, 
    initFromStorage,
    activeQuestion,
    isTimerRunning,
    tickTimer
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

  // If in dedicated Stage Mode, render StageView directly
  if (activeView === 'stage') {
    return <StageView />;
  }

  return (
    <div className="app-container">
      <Navbar />

      {activeView === 'game' && (
        <>
          <main className="board-container">
            <div className="operator-heading">
              <div>
                <span className="operator-eyebrow">Layar Kontrol</span>
                <h1>Operator</h1>
              </div>
              <Button
                variant="secondary"
                icon={<Users size={16} />}
                onClick={() => setIsTeamManagerOpen(true)}
              >
                Atur Tim
              </Button>
            </div>
            <BoardGrid />
          </main>
          <Scoreboard allowDirectAdjust />
          <HostQuestionModal key={activeQuestion?.question.id ?? 'closed'} />
          <SetupModal />
          {isTeamManagerOpen && (
            <TeamManagementModal onClose={() => setIsTeamManagerOpen(false)} />
          )}
          <TiebreakerModal />
          <LeaderboardModal />
        </>
      )}

      {activeView === 'audience' && <AudienceQuizView />}
      {activeView === 'admin' && <AdminView />}
    </div>
  );
}

export default App;
