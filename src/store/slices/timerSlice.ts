import type { StateCreator } from 'zustand';
import { appendActivityLog } from '../../lib/activityLog';
import { sound } from '../../lib/soundEngine';
import { broadcastSync, tabId } from '../gameStoreSync';
import type { GameState, TimerActions } from '../gameStoreTypes';

export const createTimerSlice: StateCreator<GameState, [], [], TimerActions> = (set, get) => ({
  startTimer: () => {
    set({ isTimerRunning: true, timerOwnerTabId: tabId });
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
    set({
      timerRemaining: duration,
      timerDuration: duration,
      isTimerRunning: false,
      timerOwnerTabId: null
    });
    broadcastSync('TIMER_ACTION', { action: 'reset', duration });
    appendActivityLog('timer.reset', { durationSeconds: duration });
  },

  tickTimer: () => {
    const { timerRemaining, isTimerRunning, settings, timerOwnerTabId } = get();
    if (!isTimerRunning || timerOwnerTabId !== tabId) return;

    const soundMode = settings.timerSoundMode ?? 'last5';

    if (timerRemaining <= 1) {
      if (soundMode !== 'off') sound.playTimeUp();
      set({ timerRemaining: 0, isTimerRunning: false });
      broadcastSync('TIMER_SYNC', {
        timerRemaining: 0,
        isTimerRunning: false,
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
