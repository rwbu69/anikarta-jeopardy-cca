import type { StateCreator } from 'zustand';
import type { ActiveQuestionState, ScoreHistoryEntry, StageReactionState, Team } from '../../types/game';
import { appendActivityLog } from '../../lib/activityLog';
import { sound } from '../../lib/soundEngine';
import { broadcastSync } from '../gameStoreSync';
import { persistState } from '../gameStoreStorage';
import type { GameActions, GameState } from '../gameStoreTypes';

export const createGameSlice: StateCreator<GameState, [], [], GameActions> = (set, get) => ({
  setupGame: (teamConfigs, winnerCount, enableTieBreaker) => {
    const teams: Team[] = teamConfigs.map((team, idx) => ({
      id: `t${idx + 1}`,
      name: team.name.trim() || `Tim ${idx + 1}`,
      score: 0,
      color: team.color
    }));

    set(state => {
      const updated = {
        teams,
        playedCellIds: [],
        playedTiebreakerIndices: [],
        scoreHistory: [],
        isSetupCompleted: true,
        settings: {
          ...state.settings,
          winnerCount,
          enableTieBreaker
        }
      };
      broadcastSync('SYNC_STATE', updated);
      return updated;
    });
    persistState(get());
    appendActivityLog('game.setup_completed', {
      teamCount: teams.length,
      winnerCount,
      tieBreakerEnabled: enableTieBreaker
    });
  },

  updateTeams: (teamConfigs) => {
    if (teamConfigs.length < 2 || teamConfigs.length > 6) {
      throw new Error('Jumlah tim harus antara 2 sampai 6.');
    }

    const ids = teamConfigs.map(team => team.id);
    if (new Set(ids).size !== ids.length) {
      throw new Error('Setiap tim harus memiliki ID yang unik.');
    }
    if (teamConfigs.some(team => !team.name.trim())) {
      throw new Error('Nama setiap tim wajib diisi.');
    }

    const currentTeams = get().teams;
    const currentById = new Map(currentTeams.map(team => [team.id, team]));
    const nextIds = new Set(ids);
    const removedTeamIds = currentTeams.filter(team => !nextIds.has(team.id)).map(team => team.id);
    const teams = teamConfigs.map(team => ({
      ...team,
      name: team.name.trim(),
      score: currentById.get(team.id)?.score ?? 0
    }));
    const scoreHistory = get().scoreHistory.filter(entry => nextIds.has(entry.teamId));

    set({ teams, scoreHistory });
    persistState(get());
    broadcastSync('SYNC_STATE', { teams, scoreHistory });
    appendActivityLog('teams.roster_updated', {
      teamCount: teams.length,
      addedTeamIds: teams.filter(team => !currentById.has(team.id)).map(team => team.id),
      removedTeamIds
    });
  },

  openQuestion: (question, categoryName, isTiebreaker = false, tbIndex = 0) => {
    sound.playClick();
    const active: ActiveQuestionState = {
      question,
      categoryName,
      isRevealed: false,
      isPlaying: false,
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

    get().awardPoints(teamId, points);
    const reaction: StageReactionState = {
      type: 'correct',
      teamName: targetTeam.name,
      points,
      timestamp: Date.now()
    };

    set(state => ({
      activeQuestion: state.activeQuestion ? { ...state.activeQuestion, isRevealed: true } : null,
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
      points
    });
  },

  markAnswerWrong: (teamId, customPoints) => {
    const { activeQuestion, teams, settings } = get();
    if (!activeQuestion) return;
    const resolvedTeamId = teamId || undefined;
    const targetTeam = resolvedTeamId ? teams.find(team => team.id === resolvedTeamId) : undefined;
    const points = customPoints ?? activeQuestion.question.points ?? 100;

    if (targetTeam && settings.penaltyOnWrong) {
      get().penalizePoints(targetTeam.id, points);
    } else {
      sound.playWrong();
    }

    const reaction: StageReactionState = {
      type: 'wrong',
      teamName: targetTeam?.name,
      points: targetTeam && settings.penaltyOnWrong ? -points : undefined,
      timestamp: Date.now()
    };

    set({ stageReaction: reaction });
    broadcastSync('STAGE_REACTION', reaction);
    appendActivityLog('answer.marked_wrong', {
      questionId: activeQuestion.question.id,
      teamId: targetTeam?.id ?? null,
      penaltyApplied: Boolean(targetTeam && settings.penaltyOnWrong),
      points: targetTeam && settings.penaltyOnWrong ? -points : 0
    });
  },

  clearStageReaction: () => {
    set({ stageReaction: null });
    broadcastSync('STAGE_REACTION', null);
  },

  closeQuestion: (markAsPlayed = true) => {
    const { activeQuestion, playedCellIds, playedTiebreakerIndices, categories } = get();
    if (!activeQuestion) return;
    appendActivityLog('question.closed', {
      questionId: activeQuestion.question.id,
      isTiebreaker: activeQuestion.isTiebreaker === true,
      markedAsPlayed: markAsPlayed
    });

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
      playedCellIds: updatedPlayed,
      playedTiebreakerIndices: updatedTbPlayed,
      isTimerRunning: false,
      timerOwnerTabId: null,
      isLeaderboardOpen: isCompleted
    });

    persistState(get());
    broadcastSync('CLOSE_QUESTION', {});
    broadcastSync('SYNC_STATE', {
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
      return { activeQuestion: { ...state.activeQuestion, isPlaying: newStatus } };
    });
  },

  awardPoints: (teamId, customPoints) => {
    const { activeQuestion, teams, scoreHistory } = get();
    const points = customPoints ?? activeQuestion?.question.points ?? 100;
    const targetTeam = teams.find(team => team.id === teamId);
    if (!targetTeam) return;

    sound.playCorrect();

    const updatedTeams = teams.map(team =>
      team.id === teamId ? { ...team, score: team.score + points } : team
    );
    const historyEntry: ScoreHistoryEntry = {
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      teamId,
      teamName: targetTeam.name,
      delta: points,
      questionId: activeQuestion?.question.id,
      source: 'answer',
      questionTitle: activeQuestion?.question.title,
      timestamp: Date.now()
    };
    const newHistory = [historyEntry, ...scoreHistory].slice(0, 30);

    set({ teams: updatedTeams, scoreHistory: newHistory });
    persistState(get());
    broadcastSync('SYNC_STATE', { teams: updatedTeams, scoreHistory: newHistory });
  },

  penalizePoints: (teamId, customPoints) => {
    const { activeQuestion, teams, scoreHistory } = get();
    const points = customPoints ?? activeQuestion?.question.points ?? 100;
    const targetTeam = teams.find(team => team.id === teamId);
    if (!targetTeam) return;

    sound.playWrong();

    const updatedTeams = teams.map(team =>
      team.id === teamId ? { ...team, score: team.score - points } : team
    );
    const historyEntry: ScoreHistoryEntry = {
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      teamId,
      teamName: targetTeam.name,
      delta: -points,
      questionId: activeQuestion?.question.id,
      source: 'answer',
      questionTitle: activeQuestion?.question.title,
      timestamp: Date.now()
    };
    const newHistory = [historyEntry, ...scoreHistory].slice(0, 30);

    set({ teams: updatedTeams, scoreHistory: newHistory });
    persistState(get());
    broadcastSync('SYNC_STATE', { teams: updatedTeams, scoreHistory: newHistory });
  },

  adjustScore: (teamId, delta) => {
    const { teams, scoreHistory } = get();
    const targetTeam = teams.find(team => team.id === teamId);
    if (!targetTeam) return;

    if (delta > 0) sound.playCorrect();
    else sound.playWrong();

    const updatedTeams = teams.map(team =>
      team.id === teamId ? { ...team, score: team.score + delta } : team
    );
    const historyEntry: ScoreHistoryEntry = {
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      teamId,
      teamName: targetTeam.name,
      delta,
      source: 'manual',
      timestamp: Date.now()
    };

    set({ teams: updatedTeams, scoreHistory: [historyEntry, ...scoreHistory].slice(0, 30) });
    persistState(get());
    broadcastSync('SYNC_STATE', {
      teams: updatedTeams,
      scoreHistory: [historyEntry, ...scoreHistory].slice(0, 30)
    });
    appendActivityLog('score.manually_adjusted', {
      teamId,
      delta,
      scoreAfter: updatedTeams.find(team => team.id === teamId)?.score
    });
  },

  undoLastScore: (expectedEntryId) => {
    const { scoreHistory, teams, activeQuestion, settings } = get();
    if (scoreHistory.length === 0) return;

    const [lastEntry, ...remainingHistory] = scoreHistory;
    if (expectedEntryId && lastEntry.id !== expectedEntryId) return;
    const updatedTeams = teams.map(team =>
      team.id === lastEntry.teamId ? { ...team, score: team.score - lastEntry.delta } : team
    );
    const shouldReopenQuestion = Boolean(
      activeQuestion?.isRevealed
      && activeQuestion.question.id === lastEntry.questionId
    );
    const reopenedQuestion = shouldReopenQuestion && activeQuestion
      ? { ...activeQuestion, isRevealed: false }
      : activeQuestion;
    const duration = settings.timerDuration || 20;

    sound.playClick();
    set({
      teams: updatedTeams,
      scoreHistory: remainingHistory,
      ...(shouldReopenQuestion ? {
        activeQuestion: reopenedQuestion,
        stageReaction: null,
        timerRemaining: duration,
        timerDuration: duration,
        isTimerRunning: false,
        timerOwnerTabId: null
      } : {})
    });
    persistState(get());
    broadcastSync('SYNC_STATE', { teams: updatedTeams, scoreHistory: remainingHistory });
    if (shouldReopenQuestion && reopenedQuestion) {
      broadcastSync('OPEN_QUESTION', reopenedQuestion);
      broadcastSync('TIMER_ACTION', { action: 'reset', duration });
    }
    appendActivityLog('score.undo', {
      teamId: lastEntry.teamId,
      delta: -lastEntry.delta,
      questionId: lastEntry.questionId ?? null,
      reopenedQuestion: shouldReopenQuestion
    });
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
