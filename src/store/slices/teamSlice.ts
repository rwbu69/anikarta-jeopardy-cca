import type { StateCreator } from 'zustand';
import type { ScoreHistoryEntry, Team } from '../../types/game';
import { appendActivityLog } from '../../lib/activityLog';
import { sound } from '../../lib/soundEngine';
import { broadcastSync } from '../gameStoreSync';
import { persistState } from '../gameStoreStorage';
import type { GameState, TeamActions } from '../gameStoreTypes';

export const createTeamSlice: StateCreator<GameState, [], [], TeamActions> = (set, get) => ({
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
    appendActivityLog('teams.updated', {
      teamCount: teams.length,
      removedTeamIds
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
    const newHistory = [historyEntry, ...scoreHistory].slice(0, 30);

    set({ teams: updatedTeams, scoreHistory: newHistory });
    persistState(get());
    broadcastSync('SYNC_STATE', { teams: updatedTeams, scoreHistory: newHistory });
    appendActivityLog('score.manually_adjusted', {
      teamId,
      delta,
      scoreAfter: updatedTeams.find(team => team.id === teamId)?.score
    });
  },

  undoLastScore: (expectedEntryId) => {
    const { scoreHistory, teams, activeQuestion, settings } = get();
    const pendingScores = activeQuestion?.pendingScores ?? [];

    if (activeQuestion && pendingScores.length > 0 && (!expectedEntryId || expectedEntryId === 'pending')) {
      const removedPending = pendingScores[pendingScores.length - 1];
      const remainingPending = pendingScores.slice(0, -1);
      const duration = settings.timerDuration || 20;
      const reopenedQuestion = {
        ...activeQuestion,
        isRevealed: false,
        pendingScores: remainingPending
      };

      sound.playClick();
      set({
        activeQuestion: reopenedQuestion,
        stageReaction: null,
        timerRemaining: duration,
        timerDuration: duration,
        isTimerRunning: false,
        hasTimerStarted: false,
        timerOwnerTabId: null
      });
      broadcastSync('OPEN_QUESTION', reopenedQuestion);
      broadcastSync('TIMER_ACTION', { action: 'reset', duration });
      appendActivityLog('score.undo', {
        teamId: removedPending.teamId,
        delta: -removedPending.delta,
        questionId: removedPending.questionId,
        reopenedQuestion: true,
        pending: true
      });
      return;
    }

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
        hasTimerStarted: false,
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
  }
});
