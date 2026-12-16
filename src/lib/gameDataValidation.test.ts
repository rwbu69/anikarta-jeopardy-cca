import { describe, expect, it } from 'vitest';
import { validateBackupPayload, validateCategories } from './gameDataValidation';

describe('game data validation', () => {
  it('accepts a valid minimal backup', () => {
    const payload = validateBackupPayload({
      categories: [{
        id: 'cat_test',
        category: 'Test',
        questions: [{
          id: 'q_test',
          points: 100,
          title: 'Song',
          artist: 'Artist',
          audio: 'audio/song.mp3'
        }]
      }]
    });

    expect(payload.categories?.[0].category).toBe('Test');
  });

  it('rejects malformed category questions', () => {
    expect(() => validateCategories([{
      id: 'cat_test',
      category: 'Test',
      questions: [{ id: 'q_test', points: '100', title: 'Song', artist: 'Artist', audio: '' }]
    }])).toThrow();
  });

  it('rejects invalid settings types', () => {
    expect(() => validateBackupPayload({
      settings: { timerDuration: 'soon' }
    })).toThrow();
  });
});
