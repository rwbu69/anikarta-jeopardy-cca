import { create } from 'zustand';
import type { GameState } from './gameStoreTypes';
import { DEFAULT_SETTINGS } from './gameStoreDefaults';
import { loadStoredState } from './gameStoreStorage';
import { broadcastSync, syncChannel } from './gameStoreSync';
import { createContentSlice } from './slices/contentSlice';
import { createTeamSlice } from './slices/teamSlice';
import { createQuestionSlice } from './slices/questionSlice';
import { createTimerSlice } from './slices/timerSlice';
import { DEFAULT_GAME_DATA, DEFAULT_TIEBREAKER, DEFAULT_AUDIENCE_DATA } from '../data/defaultData';
import { sound } from '../lib/soundEngine';
import { applyPaletteToDocument, getActivePalette } from '../lib/palette';
import { applyFontsToDocument } from '../lib/fonts';

export { type GameState } from './gameStoreTypes';

export const useGameStore = create<GameState>()((...args) => {
  const [set, get] = args;

  return {
    categories: DEFAULT_GAME_DATA,
    playedCellIds: [],
    teams: [
      { id: 't1', name: 'Tim Merah', score: 0, color: '#FF3B30' },
      { id: 't2', name: 'Tim Biru', score: 0, color: '#007AFF' },
      { id: 't3', name: 'Tim Kuning', score: 0, color: '#FFCC00' }
    ],
    tiebreakers: DEFAULT_TIEBREAKER,
    playedTiebreakerIndices: [],
    audienceQuestions: DEFAULT_AUDIENCE_DATA,
    playedAudienceIds: [],
    settings: { ...DEFAULT_SETTINGS },
    scoreHistory: [],

    activeQuestion: null,
    activeAudienceQuestion: null,
    stageDisplayMode: 'board',
    stageReaction: null,
    activeView: 'game',
    previousView: 'game',
    isSetupCompleted: false,
    isLeaderboardOpen: false,
    isTiebreakerModalOpen: false,

    timerRemaining: 20,
    timerDuration: 20,
    isTimerRunning: false,
    hasTimerStarted: false,
    timerOwnerTabId: null,

    initFromStorage: () => {
      const saved = loadStoredState();
      if (saved && Object.keys(saved).length > 0) {
        set(state => {
          const mergedSettings = saved.settings
            ? { ...state.settings, ...saved.settings }
            : state.settings;
          applyPaletteToDocument(getActivePalette(mergedSettings.activePaletteId, mergedSettings.customPalettes));
          void applyFontsToDocument(mergedSettings);
          return {
            ...state,
            ...saved,
            settings: mergedSettings,
            timerDuration: mergedSettings.timerDuration ?? state.timerDuration,
            timerRemaining: mergedSettings.timerDuration ?? state.timerDuration
          };
        });

        sound.setEnabled(saved.settings?.sfxEnabled ?? false);
        sound.setVolume(saved.settings?.sfxVolume ?? 0.7);
        sound.setProfile(saved.settings?.sfxProfile ?? 'arcade');
      } else {
        sound.setEnabled(false);
        sound.setVolume(0.7);
        sound.setProfile('arcade');
        applyPaletteToDocument(getActivePalette());
        void applyFontsToDocument();
      }

      if (syncChannel) {
        syncChannel.onmessage = (event) => {
          const { type, payload } = event.data;
          if (!type) return;

          switch (type) {
            case 'REQUEST_SYNC': {
              const state = get();
              if (state.activeView !== 'stage') {
                broadcastSync('SYNC_STATE', {
                  categories: state.categories,
                  playedCellIds: state.playedCellIds,
                  teams: state.teams,
                  tiebreakers: state.tiebreakers,
                  playedTiebreakerIndices: state.playedTiebreakerIndices,
                  settings: state.settings,
                  activeQuestion: state.activeQuestion,
                  activeAudienceQuestion: state.activeAudienceQuestion,
                  stageDisplayMode: state.stageDisplayMode,
                  stageReaction: state.stageReaction,
                  timerRemaining: state.timerRemaining,
                  timerDuration: state.timerDuration,
                  isTimerRunning: state.isTimerRunning,
                  hasTimerStarted: state.hasTimerStarted,
                  timerOwnerTabId: state.timerOwnerTabId,
                  isLeaderboardOpen: state.isLeaderboardOpen
                });
              }
              break;
            }
            case 'SYNC_STATE':
              set(state => {
                const nextSettings = payload.settings
                  ? { ...state.settings, ...payload.settings }
                  : state.settings;
                if (payload.settings) {
                  sound.setEnabled(nextSettings.sfxEnabled ?? false);
                  sound.setVolume(nextSettings.sfxVolume ?? 0.7);
                  sound.setProfile(nextSettings.sfxProfile ?? 'arcade');
                  applyPaletteToDocument(getActivePalette(nextSettings.activePaletteId, nextSettings.customPalettes));
                  void applyFontsToDocument(nextSettings);
                }
                return { ...state, ...payload, settings: nextSettings };
              });
              break;
            case 'OPEN_QUESTION':
              set({ activeQuestion: payload, stageReaction: null, hasTimerStarted: false });
              break;
            case 'OPEN_AUDIENCE_QUESTION':
              set({ activeAudienceQuestion: payload });
              break;
            case 'REVEAL_AUDIENCE_ANSWER':
              set(state => state.activeAudienceQuestion
                ? { activeAudienceQuestion: { ...state.activeAudienceQuestion, isRevealed: true } }
                : {});
              break;
            case 'CLOSE_AUDIENCE_QUESTION':
              set({ activeAudienceQuestion: null });
              break;
            case 'REVEAL_ANSWER':
              set(state => state.activeQuestion
                ? { activeQuestion: { ...state.activeQuestion, isRevealed: true } }
                : {});
              break;
            case 'PLAYBACK_STATE':
              set(state => state.activeQuestion
                ? {
                    activeQuestion: {
                      ...state.activeQuestion,
                      isPlaying: payload.phase === 'playing',
                      playbackPhase: payload.phase
                    }
                  }
                : {});
              break;
            case 'STAGE_REACTION':
              set({ stageReaction: payload });
              break;
            case 'CLOSE_QUESTION':
              set({
                activeQuestion: null,
                stageReaction: null,
                isTimerRunning: false,
                hasTimerStarted: false,
                ...(payload?.isCompleted ? { isLeaderboardOpen: true } : {})
              });
              break;
            case 'TIMER_ACTION':
              if (payload.action === 'start') {
                set({ isTimerRunning: true, hasTimerStarted: true, timerOwnerTabId: payload.ownerTabId || null });
              }
              if (payload.action === 'pause') {
                set({ isTimerRunning: false, timerOwnerTabId: payload.ownerTabId || null });
              }
              if (payload.action === 'reset') {
                set(state => ({
                  isTimerRunning: false,
                  hasTimerStarted: false,
                  timerOwnerTabId: null,
                  timerRemaining: payload.duration,
                  timerDuration: payload.duration,
                  activeQuestion: state.activeQuestion
                    ? { ...state.activeQuestion, isExpired: false }
                    : null
                }));
              }
              break;
            case 'TIMER_SYNC':
              set(state => ({
                timerRemaining: payload.timerRemaining,
                isTimerRunning: payload.isTimerRunning,
                timerOwnerTabId: payload.ownerTabId || null,
                activeQuestion: payload.expired && state.activeQuestion && !state.activeQuestion.isRevealed
                  ? { ...state.activeQuestion, isExpired: true }
                  : state.activeQuestion
              }));
              if (payload.soundEvent === 'tick') sound.playTick();
              if (payload.soundEvent === 'timeUp') sound.playTimeUp();
              break;
          }
        };
      }
    },

    requestSync: () => {
      broadcastSync('REQUEST_SYNC', {});
    },

    setActiveView: (view) => {
      set(state => {
        const nextDisplayMode = view === 'audience'
          ? 'audience'
          : view === 'game'
            ? 'board'
            : state.stageDisplayMode;
        if (nextDisplayMode !== state.stageDisplayMode) {
          broadcastSync('SYNC_STATE', { stageDisplayMode: nextDisplayMode });
        }
        return {
          activeView: view,
          stageDisplayMode: nextDisplayMode,
          previousView: view === 'stage'
            ? (state.activeView !== 'stage' ? state.activeView : state.previousView)
            : view
        };
      });
    },

    goBackFromStage: () => {
      const prev = get().previousView;
      set({ activeView: prev === 'stage' ? 'game' : prev });
    },

    ...createTeamSlice(...args),
    ...createQuestionSlice(...args),
    ...createTimerSlice(...args),
    ...createContentSlice(...args)
  };
});
