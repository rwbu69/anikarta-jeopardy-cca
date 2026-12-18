import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../store/useGameStore';
import { AudienceQuizView } from './AudienceQuizView';

describe('AudienceQuizView', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const audienceId = 'aud_test_1';
    useGameStore.setState({
      audienceQuestions: [{ id: audienceId, number: 1, title: 'Test Song', artist: 'Test Artist', audio: '' }],
      playedAudienceIds: [audienceId]
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.querySelectorAll('.confirmation-overlay').forEach(element => element.remove());
  });

  it('confirms and applies an audience progress reset from the main page', () => {
    act(() => root.render(<AudienceQuizView />));
    const resetButton = Array.from(container.querySelectorAll('button'))
      .find(button => button.textContent?.includes('Reset Kartu Penonton'));

    expect(resetButton).toBeDefined();
    act(() => resetButton?.click());

    const confirmButton = Array.from(document.body.querySelectorAll('button'))
      .find(button => button.textContent?.trim() === 'Reset Kartu');
    expect(confirmButton).toBeDefined();

    act(() => confirmButton?.click());

    expect(useGameStore.getState().playedAudienceIds).toEqual([]);
  });
});
