import type { StateCreator } from 'zustand';
import type { ActiveQuestionState, PendingQuestionScore, ScoreHistoryEntry, StageReactionState } from '../../types/game';
import { appendActivityLog } from '../../lib/activityLog';
import { sound } from '../../lib/soundEngine';
import { broadcastSync } from '../gameStoreSync';
import { persistState } from '../gameStoreStorage';
import type { GameState, QuestionActions } from '../gameStoreTypes';

export const createQuestionSlice: StateCreator<GameState, [], [], QuestionActions> = (set, get) => ({
  openQuestion: (question, categoryName, isTiebreaker = false, tbIndex = 0) => {
    sound.playClick();
    const active: ActiveQuestionState = {
      question,
      categoryName,
      isRevealed: false,
      isPlaying: false,
      playbackPhase: 'idle',
      isTiebreaker,
      tbIndex
    };
    const duration = get().settings.timerDuration || 20;

    set({
      activeQuestion: active,
      stageReaction: null,
      timerRemaining: duration,
      timerDuration: duration,
      isTimerRunning: false,
      hasTimerStarted: false,
      timerOwnerTabId: null
    });

    broadcastSync('OPEN_QUESTION', active);
    broadcastSync('TIMER_ACTION', { action: 'reset', duration });
    appendActivityLog('question.opened', {
      questionId: question.id,
      categoryName,
      points: question.points,
      isTiebreaker
    });
  },

  revealAnswer: () => {
    sound.playClick();
    set(state => {
      if (!state.activeQuestion) return {};
      const active = { ...state.activeQuestion, isRevealed: true };
      broadcastSync('REVEAL_ANSWER', {});
      appendActivityLog('question.answer_revealed', {
        questionId: active.question.id,
        isTiebreaker: active.isTiebreaker === true
      });
      return { activeQuestion: active };
    });
  },

  markAnswerCorrect: (teamId, customPoints) => {
    const { activeQuestion, teams } = get();
    if (!activeQuestion) return;
    const points = customPoints ?? activeQuestion.question.points ?? 100;
    const targetTeam = teams.find(team => team.id === teamId);
    if (!targetTeam) return;

    sound.playCorrect();
    const pendingEntry: PendingQuestionScore = {
      teamId,
      teamName: targetTeam.name,
      delta: points,
      questionId: activeQuestion.question.id,
      questionTitle: activeQuestion.question.title
    };
    const reaction: StageReactionState = {
      type: 'correct',
      teamName: targetTeam.name,
      points,
      timestamp: Date.now()
    };

    set(state => ({
      activeQuestion: state.activeQuestion
        ? {
            ...state.activeQuestion,
            isRevealed: true,
            pendingScores: [...(state.activeQuestion.pendingScores ?? []), pendingEntry]
          }
        : null,
      stageReaction: reaction,
      isTimerRunning: false,
      timerOwnerTabId: null
    }));

    broadcastSync('REVEAL_ANSWER', {});
    broadcastSync('STAGE_REACTION', reaction);
    broadcastSync('TIMER_ACTION', { action: 'pause' });
    appendActivityLog('answer.marked_correct', {
      questionId: activeQuestion.question.id,
      teamId,
      points,
      deferredUntilClose: true
    });
  },

  markAnswerWrong: (teamId, customPoints) => {
    const { activeQuestion, teams, settings } = get();
    if (!activeQuestion) return;
    const resolvedTeamId = teamId || undefined;
    const targetTeam = resolvedTeamId ? teams.find(team => team.id === resolvedTeamId) : undefined;
    const points = customPoints ?? activeQuestion.question.points ?? 100;

    sound.playWrong();
    const pendingPenalty: PendingQuestionScore | null = (targetTeam && settings.penaltyOnWrong)
      ? {
          teamId: targetTeam.id,
          teamName: targetTeam.name,
          delta: -points,
          questionId: activeQuestion.question.id,
          questionTitle: activeQuestion.question.title
        }
      : null;

    const reaction: StageReactionState = {
      type: 'wrong',
      teamName: targetTeam?.name,
      points: pendingPenalty ? -points : undefined,
      timestamp: Date.now()
    };

    set(state => ({
      activeQuestion: state.activeQuestion && pendingPenalty
        ? {
            ...state.activeQuestion,
            pendingScores: [...(state.activeQuestion.pendingScores ?? []), pendingPenalty]
          }
        : state.activeQuestion,
      stageReaction: reaction
    }));
    broadcastSync('STAGE_REACTION', reaction);
    appendActivityLog('answer.marked_wrong', {
      questionId: activeQuestion.question.id,
      teamId: targetTeam?.id ?? null,
      penaltyApplied: Boolean(pendingPenalty),
      points: pendingPenalty ? -points : 0,
      deferredUntilClose: Boolean(pendingPenalty)
    });
  },

  clearStageReaction: () => {
    set({ stageReaction: null });
    broadcastSync('STAGE_REACTION', null);
  },

  closeQuestion: (markAsPlayed = true) => {
    const { activeQuestion, playedCellIds, playedTiebreakerIndices, categories, teams, scoreHistory } = get();
    if (!activeQuestion) return;
    appendActivityLog('question.closed', {
      questionId: activeQuestion.question.id,
      isTiebreaker: activeQuestion.isTiebreaker === true,
      markedAsPlayed: markAsPlayed
    });

    const pendingScores = markAsPlayed ? (activeQuestion.pendingScores ?? []) : [];
    const updatedTeams = pendingScores.length > 0
      ? teams.map(team => {
          const teamDelta = pendingScores
            .filter(entry => entry.teamId === team.id)
            .reduce((sum, entry) => sum + entry.delta, 0);
          return teamDelta !== 0 ? { ...team, score: team.score + teamDelta } : team;
        })
      : teams;

    const newHistoryEntries: ScoreHistoryEntry[] = pendingScores.map((entry, idx) => ({
      id: `hist_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      teamId: entry.teamId,
      teamName: entry.teamName,
      delta: entry.delta,
      questionId: entry.questionId,
      source: 'answer',
      questionTitle: entry.questionTitle,
      timestamp: Date.now()
    }));
    const updatedHistory = newHistoryEntries.length > 0
      ? [...newHistoryEntries.reverse(), ...scoreHistory].slice(0, 30)
      : scoreHistory;

    const updatedPlayed = [...playedCellIds];
    const updatedTbPlayed = [...playedTiebreakerIndices];

    if (markAsPlayed) {
      if (activeQuestion.isTiebreaker && typeof activeQuestion.tbIndex === 'number') {
        if (!updatedTbPlayed.includes(activeQuestion.tbIndex)) {
          updatedTbPlayed.push(activeQuestion.tbIndex);
        }
      } else if (!updatedPlayed.includes(activeQuestion.question.id)) {
        updatedPlayed.push(activeQuestion.question.id);
      }
    }

    const totalQuestions = categories.reduce((sum, category) => sum + category.questions.length, 0);
    const isCompleted = updatedPlayed.length >= totalQuestions && totalQuestions > 0;

    set({
      activeQuestion: null,
      stageReaction: null,
      teams: updatedTeams,
      scoreHistory: updatedHistory,
      playedCellIds: updatedPlayed,
      playedTiebreakerIndices: updatedTbPlayed,
      isTimerRunning: false,
      hasTimerStarted: false,
      timerOwnerTabId: null,
      isLeaderboardOpen: isCompleted
    });

    persistState(get());
    broadcastSync('CLOSE_QUESTION', { isCompleted });
    broadcastSync('SYNC_STATE', {
      teams: updatedTeams,
      scoreHistory: updatedHistory,
      playedCellIds: updatedPlayed,
      playedTiebreakerIndices: updatedTbPlayed,
      isLeaderboardOpen: isCompleted,
      timerOwnerTabId: null
    });

    if (isCompleted) sound.playFanfare();
  },

  toggleMediaPlayback: (isPlaying) => {
    set(state => {
      if (!state.activeQuestion) return {};
      const newStatus = isPlaying !== undefined ? isPlaying : !state.activeQuestion.isPlaying;
      return {
        activeQuestion: {
          ...state.activeQuestion,
          isPlaying: newStatus,
          playbackPhase: newStatus ? 'playing' : 'idle'
        }
      };
    });
  },

  setPlaybackState: (phase) => {
    set(state => {
      if (!state.activeQuestion) return {};
      return {
        activeQuestion: {
          ...state.activeQuestion,
          isPlaying: phase === 'playing',
          playbackPhase: phase
        }
      };
    });
    broadcastSync('PLAYBACK_STATE', { phase });
  },

  resetProgress: () => {
    const { teams, settings } = get();
    const updatedTeams = teams.map(team => ({ ...team, score: 0 }));
    const duration = settings.timerDuration || 20;
    set({
      playedCellIds: [],
      playedTiebreakerIndices: [],
      teams: updatedTeams,
      scoreHistory: [],
      activeQuestion: null,
      stageReaction: null,
      isLeaderboardOpen: false,
      isTiebreakerModalOpen: false,
      timerRemaining: duration,
      timerDuration: duration,
      isTimerRunning: false,
      hasTimerStarted: false,
      timerOwnerTabId: null
    });
    persistState(get());
    broadcastSync('SYNC_STATE', {
      playedCellIds: [],
      playedTiebreakerIndices: [],
      teams: updatedTeams,
      scoreHistory: [],
      isLeaderboardOpen: false,
      activeQuestion: null,
      stageReaction: null,
      timerRemaining: duration,
      timerDuration: duration,
      isTimerRunning: false,
      hasTimerStarted: false,
      timerOwnerTabId: null
    });
    broadcastSync('TIMER_ACTION', { action: 'reset', duration });
    appendActivityLog('game.board_reset', {
      teamCount: updatedTeams.length,
      audienceProgressPreserved: true
    });
  },

  resetEntireGame: () => {
    get().resetProgress();
    set({ isSetupCompleted: false });
    persistState(get());
    broadcastSync('SYNC_STATE', { isSetupCompleted: false });
    appendActivityLog('game.setup_reopened');
  }
});
