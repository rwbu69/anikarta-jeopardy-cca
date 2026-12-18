import type { StateCreator } from 'zustand';
import { appendActivityLog } from '../../lib/activityLog';
import { sound } from '../../lib/soundEngine';
import { broadcastSync, tabId } from '../gameStoreSync';
import type { GameState, TimerActions } from '../gameStoreTypes';

export const createTimerSlice: StateCreator<GameState, [], [], TimerActions> = (set, get) => ({
  startTimer: () => {
    set({ isTimerRunning: true, hasTimerStarted: true, timerOwnerTabId: tabId });
    broadcastSync('TIMER_ACTION', { action: 'start', ownerTabId: tabId });
    appendActivityLog('timer.started', { remainingSeconds: get().timerRemaining });
  },

  pauseTimer: () => {
    set(state => ({
      isTimerRunning: false,
      timerOwnerTabId: state.timerOwnerTabId === tabId ? null : state.timerOwnerTabId
    }));
    broadcastSync('TIMER_ACTION', { action: 'pause', ownerTabId: tabId });
    appendActivityLog('timer.paused', { remainingSeconds: get().timerRemaining });
  },

  resetTimer: (newDuration) => {
    const duration = newDuration ?? get().settings.timerDuration ?? 20;
    set(state => ({
      timerRemaining: duration,
      timerDuration: duration,
      isTimerRunning: false,
      hasTimerStarted: false,
      timerOwnerTabId: null,
      activeQuestion: state.activeQuestion
        ? { ...state.activeQuestion, isExpired: false }
        : null
    }));
    broadcastSync('TIMER_ACTION', { action: 'reset', duration });
    appendActivityLog('timer.reset', { durationSeconds: duration });
  },

  tickTimer: () => {
    const { timerRemaining, isTimerRunning, settings, timerOwnerTabId } = get();
    if (!isTimerRunning || timerOwnerTabId !== tabId) return;

    const soundMode = settings.timerSoundMode ?? 'last5';

    if (timerRemaining <= 1) {
      if (soundMode !== 'off') sound.playTimeUp();
      set(state => ({
        timerRemaining: 0,
        isTimerRunning: false,
        activeQuestion: state.activeQuestion && !state.activeQuestion.isRevealed
          ? { ...state.activeQuestion, isExpired: true }
          : state.activeQuestion
      }));
      broadcastSync('TIMER_SYNC', {
        timerRemaining: 0,
        isTimerRunning: false,
        expired: true,
        ownerTabId: tabId,
        soundEvent: soundMode !== 'off' ? 'timeUp' : undefined
      });
      appendActivityLog('timer.finished', { durationSeconds: get().timerDuration });
      return;
    }

    const next = timerRemaining - 1;
    const shouldTick = soundMode === 'every' || (soundMode === 'last5' && next <= 5);
    if (shouldTick) sound.playTick();
    set({ timerRemaining: next });
    broadcastSync('TIMER_SYNC', {
      timerRemaining: next,
      isTimerRunning: true,
      ownerTabId: tabId,
      soundEvent: shouldTick ? 'tick' : undefined
    });
  }
});
