import type { StateCreator } from 'zustand';
import { DEFAULT_AUDIENCE_DATA, DEFAULT_GAME_DATA, DEFAULT_TIEBREAKER } from '../../data/defaultData';
import { appendActivityLog } from '../../lib/activityLog';
import { applyPaletteToDocument, getActivePalette } from '../../lib/palette';
import { applyFontsToDocument } from '../../lib/fonts';
import { sound } from '../../lib/soundEngine';
import { validateBackupPayload } from '../../lib/gameDataValidation';
import { DEFAULT_SETTINGS } from '../gameStoreDefaults';
import { broadcastSync } from '../gameStoreSync';
import { persistState } from '../gameStoreStorage';
import type { ContentActions, GameState } from '../gameStoreTypes';

export const createContentSlice: StateCreator<GameState, [], [], ContentActions> = (set, get) => ({
  openTiebreakerModal: () => {
    set({ isTiebreakerModalOpen: true });
    appendActivityLog('tiebreaker.opened');
  },

  closeTiebreakerModal: () => set({ isTiebreakerModalOpen: false }),

  openLeaderboard: () => {
    sound.playFanfare();
    set({ isLeaderboardOpen: true });
    broadcastSync('SYNC_STATE', { isLeaderboardOpen: true });
    appendActivityLog('leaderboard.opened');
  },

  closeLeaderboard: () => {
    set({ isLeaderboardOpen: false });
    broadcastSync('SYNC_STATE', { isLeaderboardOpen: false });
  },

  toggleAudiencePlayed: (id) => {
    const current = get().playedAudienceIds;
    const updated = current.includes(id)
      ? current.filter(itemId => itemId !== id)
      : [...current, id];
    set({ playedAudienceIds: updated });
    persistState(get());
    broadcastSync('SYNC_STATE', { playedAudienceIds: updated });
    appendActivityLog(updated.includes(id) ? 'audience.card_completed' : 'audience.card_reopened', {
      audienceCardId: id
    });
  },

  resetAudienceProgress: () => {
    set({ playedAudienceIds: [], activeAudienceQuestion: null });
    persistState(get());
    broadcastSync('SYNC_STATE', { playedAudienceIds: [] });
    broadcastSync('CLOSE_AUDIENCE_QUESTION', {});
    appendActivityLog('audience.progress_reset');
  },

  openAudienceQuestion: (item) => {
    sound.playClick();
    const active = { item, isRevealed: false };
    set({ activeAudienceQuestion: active });
    broadcastSync('OPEN_AUDIENCE_QUESTION', active);
  },

  revealAudienceAnswer: () => {
    sound.playClick();
    set(state => {
      if (!state.activeAudienceQuestion) return {};
      return { activeAudienceQuestion: { ...state.activeAudienceQuestion, isRevealed: true } };
    });
    broadcastSync('REVEAL_AUDIENCE_ANSWER', {});
  },

  closeAudienceQuestion: (markAsPlayed = false) => {
    const current = get().activeAudienceQuestion;
    if (!current) return;
    const updatedPlayed = markAsPlayed && !get().playedAudienceIds.includes(current.item.id)
      ? [...get().playedAudienceIds, current.item.id]
      : get().playedAudienceIds;

    set({
      activeAudienceQuestion: null,
      playedAudienceIds: updatedPlayed
    });
    persistState(get());
    broadcastSync('CLOSE_AUDIENCE_QUESTION', {});
    broadcastSync('SYNC_STATE', { playedAudienceIds: updatedPlayed });
  },

  saveCategories: (categories) => {
    set({ categories });
    persistState(get());
    broadcastSync('SYNC_STATE', { categories });
    appendActivityLog('question_bank.updated', {
      categoryCount: categories.length,
      questionCount: categories.reduce((count, category) => count + category.questions.length, 0)
    });
  },

  saveTiebreakers: (tiebreakers) => {
    set({ tiebreakers });
    persistState(get());
    broadcastSync('SYNC_STATE', { tiebreakers });
    appendActivityLog('tiebreakers.updated', { count: tiebreakers.length });
  },

  saveAudienceQuestions: (audienceQuestions) => {
    set({ audienceQuestions });
    persistState(get());
    broadcastSync('SYNC_STATE', { audienceQuestions });
  },

  toggleSfx: () => {
    const next = !get().settings.sfxEnabled;
    sound.setEnabled(next);
    get().updateSettings({ sfxEnabled: next });
    if (next) sound.playClick();
  },

  updateSettings: (newSettings) => {
    if (newSettings.sfxEnabled !== undefined) sound.setEnabled(newSettings.sfxEnabled);
    if (newSettings.sfxVolume !== undefined) sound.setVolume(newSettings.sfxVolume);
    if (newSettings.sfxProfile !== undefined) sound.setProfile(newSettings.sfxProfile);

    set(state => {
      const merged = { ...state.settings, ...newSettings };
      applyPaletteToDocument(getActivePalette(merged.activePaletteId, merged.customPalettes));
      void applyFontsToDocument(merged);
      broadcastSync('SYNC_STATE', { settings: merged });
      return {
        settings: merged,
        ...(newSettings.timerDuration !== undefined && !state.isTimerRunning
          ? { timerDuration: newSettings.timerDuration, timerRemaining: newSettings.timerDuration }
          : {})
      };
    });
    persistState(get());
  },

  importAllData: (data) => {
    const validated = validateBackupPayload(data);
    set(state => {
      const mergedSettings = validated.settings
        ? { ...state.settings, ...validated.settings }
        : state.settings;
      applyPaletteToDocument(getActivePalette(mergedSettings.activePaletteId, mergedSettings.customPalettes));
      void applyFontsToDocument(mergedSettings);
      const duration = mergedSettings.timerDuration || 20;
      const resetTeams = state.teams.map(team => ({ ...team, score: 0 }));
      const updated = {
        categories: validated.categories ?? state.categories,
        tiebreakers: validated.tiebreakers ?? state.tiebreakers,
        audienceQuestions: validated.audience ?? state.audienceQuestions,
        teams: resetTeams,
        settings: mergedSettings,
        timerDuration: duration,
        timerRemaining: duration,
        playedCellIds: [],
        playedTiebreakerIndices: [],
        playedAudienceIds: [],
        scoreHistory: [],
        activeQuestion: null,
        stageReaction: null,
        isLeaderboardOpen: false,
        isTiebreakerModalOpen: false,
        isTimerRunning: false,
        timerOwnerTabId: null
      };
      broadcastSync('SYNC_STATE', updated);
      return updated;
    });
    persistState(get());
    appendActivityLog('backup.configuration_imported', {
      categoryCount: validated.categories?.length,
      tiebreakerCount: validated.tiebreakers?.length,
      audienceQuestionCount: validated.audience?.length,
      teamRosterPreserved: true,
      matchProgressReset: true
    });
  },

  restoreDefaults: () => {
    const resetTeams = get().teams.map(team => ({ ...team, score: 0 }));
    const defaults = {
      categories: DEFAULT_GAME_DATA,
      tiebreakers: DEFAULT_TIEBREAKER,
      audienceQuestions: DEFAULT_AUDIENCE_DATA,
      playedCellIds: [],
      playedTiebreakerIndices: [],
      playedAudienceIds: [],
      teams: resetTeams,
      scoreHistory: [],
      settings: { ...DEFAULT_SETTINGS },
      activeQuestion: null,
      stageReaction: null,
      isLeaderboardOpen: false,
      isTimerRunning: false,
      timerRemaining: DEFAULT_SETTINGS.timerDuration,
      timerDuration: DEFAULT_SETTINGS.timerDuration,
      timerOwnerTabId: null
    };
    applyPaletteToDocument(getActivePalette(DEFAULT_SETTINGS.activePaletteId, DEFAULT_SETTINGS.customPalettes));
    void applyFontsToDocument(DEFAULT_SETTINGS);
    sound.setEnabled(DEFAULT_SETTINGS.sfxEnabled);
    sound.setVolume(DEFAULT_SETTINGS.sfxVolume);
    sound.setProfile(DEFAULT_SETTINGS.sfxProfile);
    set(defaults);
    persistState(get());
    broadcastSync('SYNC_STATE', defaults);
    appendActivityLog('game.defaults_restored');
  }
});
