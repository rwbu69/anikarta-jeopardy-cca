import type { GameState } from './gameStoreTypes';
import { appendActivityLog } from '../lib/activityLog';

const STORAGE_KEY = 'anikarta_v2_store';

export function loadStoredState(): Partial<GameState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (error) {
    console.error('Failed to parse saved state:', error);
    appendActivityLog('storage.state_read_failed', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    }, 'error');
  }
  return {};
}

export function persistState(state: Partial<GameState>) {
  if (typeof window === 'undefined') return;
  try {
    const toSave = {
      categories: state.categories,
      playedCellIds: state.playedCellIds,
      teams: state.teams,
      tiebreakers: state.tiebreakers,
      playedTiebreakerIndices: state.playedTiebreakerIndices,
      audienceQuestions: state.audienceQuestions,
      playedAudienceIds: state.playedAudienceIds,
      settings: state.settings,
      isSetupCompleted: state.isSetupCompleted,
      scoreHistory: state.scoreHistory
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch (error) {
    console.error('Failed to save state:', error);
    appendActivityLog('storage.state_write_failed', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    }, 'error');
  }
}
