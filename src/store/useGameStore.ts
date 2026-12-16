import { create } from 'zustand';
import type { GameState } from './gameStoreTypes';
import { DEFAULT_SETTINGS } from './gameStoreDefaults';
import { loadStoredState } from './gameStoreStorage';
import { broadcastSync, syncChannel } from './gameStoreSync';
import { createContentSlice } from './slices/contentSlice';
import { createGameSlice } from './slices/gameSlice';
import { createTimerSlice } from './slices/timerSlice';
import { DEFAULT_GAME_DATA, DEFAULT_TIEBREAKER, DEFAULT_AUDIENCE_DATA } from '../data/defaultData';
import { sound } from '../lib/soundEngine';
import { applyPaletteToDocument, getActivePalette } from '../lib/palette';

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
    stageReaction: null,
    activeView: 'game',
    isSetupCompleted: false,
    isLeaderboardOpen: false,
    isTiebreakerModalOpen: false,

    timerRemaining: 20,
    timerDuration: 20,
    isTimerRunning: false,
    timerOwnerTabId: null,

    initFromStorage: () => {
      const saved = loadStoredState();
      if (saved && Object.keys(saved).length > 0) {
        set(state => {
          const mergedSettings = saved.settings
            ? { ...state.settings, ...saved.settings }
            : state.settings;
          applyPaletteToDocument(getActivePalette(mergedSettings.activePaletteId, mergedSettings.customPalettes));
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
                  stageReaction: state.stageReaction,
                  timerRemaining: state.timerRemaining,
                  timerDuration: state.timerDuration,
                  isTimerRunning: state.isTimerRunning,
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
                }
                return { ...state, ...payload, settings: nextSettings };
              });
              break;
            case 'OPEN_QUESTION':
              set({ activeQuestion: payload, stageReaction: null });
              break;
            case 'REVEAL_ANSWER':
              set(state => state.activeQuestion
                ? { activeQuestion: { ...state.activeQuestion, isRevealed: true } }
                : {});
              break;
            case 'STAGE_REACTION':
              set({ stageReaction: payload });
              break;
            case 'CLOSE_QUESTION':
              set({ activeQuestion: null, stageReaction: null, isTimerRunning: false });
              break;
            case 'TIMER_ACTION':
              if (payload.action === 'start') {
                set({ isTimerRunning: true, timerOwnerTabId: payload.ownerTabId || null });
              }
              if (payload.action === 'pause') {
                set({ isTimerRunning: false, timerOwnerTabId: payload.ownerTabId || null });
              }
              if (payload.action === 'reset') {
                set({
                  isTimerRunning: false,
                  timerOwnerTabId: null,
                  timerRemaining: payload.duration,
                  timerDuration: payload.duration
                });
              }
              break;
            case 'TIMER_SYNC':
              set({
                timerRemaining: payload.timerRemaining,
                isTimerRunning: payload.isTimerRunning,
                timerOwnerTabId: payload.ownerTabId || null
              });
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
      set({ activeView: view });
    },

    ...createGameSlice(...args),
    ...createTimerSlice(...args),
    ...createContentSlice(...args)
  };
});
