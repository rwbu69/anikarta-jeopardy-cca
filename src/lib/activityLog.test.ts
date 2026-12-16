import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACTIVITY_LOG_LIMIT,
  appendActivityLog,
  clearActivityLog,
  readActivityLog
} from './activityLog';

describe('activityLog', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists new events first and limits the stored history', () => {
    for (let index = 0; index < ACTIVITY_LOG_LIMIT + 5; index += 1) {
      appendActivityLog('test.event', { index });
    }

    const entries = readActivityLog();
    expect(entries).toHaveLength(ACTIVITY_LOG_LIMIT);
    expect(entries[0].details.index).toBe(ACTIVITY_LOG_LIMIT + 4);
    expect(entries.at(-1)?.details.index).toBe(5);
  });

  it('clears persisted events', () => {
    appendActivityLog('test.event');
    clearActivityLog();

    expect(readActivityLog()).toEqual([]);
  });
});
