import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from './useGameStore';
import { DEFAULT_GAME_DATA, DEFAULT_TIEBREAKER, DEFAULT_AUDIENCE_DATA } from '../data/defaultData';

function resetStateForTest() {
  useGameStore.setState({
    categories: DEFAULT_GAME_DATA,
    playedCellIds: [],
    teams: [
      { id: 't1', name: 'Tim Merah', score: 0, color: '#FF3B30' },
      { id: 't2', name: 'Tim Biru', score: 0, color: '#007AFF' }
    ],
    tiebreakers: DEFAULT_TIEBREAKER,
    playedTiebreakerIndices: [],
    audienceQuestions: DEFAULT_AUDIENCE_DATA,
    playedAudienceIds: [],
    settings: {
      winnerCount: 3,
      enableTieBreaker: true,
      timerDuration: 20,
      penaltyOnWrong: false,
      eventTitle: 'CCA ANIKARTA',
      theme: 'visual-novel',
      sfxEnabled: false,
      sfxVolume: 0.7,
      sfxProfile: 'arcade',
      timerSoundMode: 'last5',
      showMascotNavbar: true,
      showMascotModal: true,
      showMascotStage: true,
      showMascotSetup: true,
      showStageTimerAlways: true,
      showStageScoreboard: true,
      activePaletteId: 'warna_anikarta',
      customPalettes: []
    },
    scoreHistory: [],
    activeQuestion: null,
    stageReaction: null,
    activeView: 'game',
    isSetupCompleted: true,
    isLeaderboardOpen: false,
    isTiebreakerModalOpen: false,
    timerRemaining: 20,
    timerDuration: 20,
    isTimerRunning: false,
    timerOwnerTabId: null,
  });
  localStorage.clear();
}

describe('useGameStore', () => {
  beforeEach(resetStateForTest);

  it('awards points and undoes the latest score entry', () => {
    useGameStore.getState().openQuestion(DEFAULT_GAME_DATA[0].questions[0], 'Pop 2000s');
    useGameStore.getState().awardPoints('t1', 300);

    expect(useGameStore.getState().teams.find(team => team.id === 't1')?.score).toBe(300);
    expect(useGameStore.getState().scoreHistory).toHaveLength(1);

    useGameStore.getState().undoLastScore();

    expect(useGameStore.getState().teams.find(team => team.id === 't1')?.score).toBe(0);
    expect(useGameStore.getState().scoreHistory).toHaveLength(0);
  });

  it('runs the timer only from the tab that owns it', () => {
    useGameStore.setState({ timerRemaining: 3, timerDuration: 3 });

    useGameStore.getState().startTimer();
    const ownerId = useGameStore.getState().timerOwnerTabId;
    expect(ownerId).not.toBeNull();
    expect(useGameStore.getState().isTimerRunning).toBe(true);

    useGameStore.getState().tickTimer();
    expect(useGameStore.getState().timerRemaining).toBe(2);

    useGameStore.getState().pauseTimer();
    expect(useGameStore.getState().isTimerRunning).toBe(false);
  });

  it('syncs and resets audience progress', () => {
    const id = useGameStore.getState().audienceQuestions[0].id;
    useGameStore.getState().toggleAudiencePlayed(id);
    expect(useGameStore.getState().playedAudienceIds).toContain(id);

    useGameStore.getState().resetAudienceProgress();
    expect(useGameStore.getState().playedAudienceIds).toEqual([]);
  });

  it('resets the board timer and scores without resetting audience progress', () => {
    const audienceId = useGameStore.getState().audienceQuestions[0].id;
    useGameStore.setState({
      playedCellIds: ['c1p100'],
      playedTiebreakerIndices: [0],
      playedAudienceIds: [audienceId],
      timerRemaining: 3,
      isTimerRunning: true,
      timerOwnerTabId: 'test-owner'
    });

    useGameStore.getState().resetProgress();
    const state = useGameStore.getState();

    expect(state.playedCellIds).toEqual([]);
    expect(state.playedTiebreakerIndices).toEqual([]);
    expect(state.teams.every(team => team.score === 0)).toBe(true);
    expect(state.playedAudienceIds).toEqual([audienceId]);
    expect(state.timerRemaining).toBe(state.settings.timerDuration);
    expect(state.isTimerRunning).toBe(false);
    expect(state.timerOwnerTabId).toBeNull();
  });

  it('preserves scores for retained teams and starts added teams at zero', () => {
    useGameStore.setState({
      teams: [
        { id: 't1', name: 'Old name', score: 200, color: '#FF3B30' },
        { id: 't2', name: 'Remove me', score: 100, color: '#007AFF' }
      ],
      scoreHistory: [{
        id: 'score_old',
        teamId: 't2',
        teamName: 'Remove me',
        delta: 100,
        source: 'manual',
        timestamp: 1
      }]
    });

    useGameStore.getState().updateTeams([
      { id: 't1', name: 'Renamed', color: '#FF9500' },
      { id: 't3', name: 'New team', color: '#FFCC00' }
    ]);

    expect(useGameStore.getState().teams).toEqual([
      { id: 't1', name: 'Renamed', score: 200, color: '#FF9500' },
      { id: 't3', name: 'New team', score: 0, color: '#FFCC00' }
    ]);
    expect(useGameStore.getState().scoreHistory).toEqual([]);
  });

  it('undoes a score for the active question and reopens it for correction', () => {
    const question = DEFAULT_GAME_DATA[0].questions[0];
    useGameStore.getState().openQuestion(question, 'Pop 2000s');
    useGameStore.getState().markAnswerCorrect('t1');
    const scoreEntry = useGameStore.getState().scoreHistory[0];

    useGameStore.getState().undoLastScore(scoreEntry.id);

    expect(useGameStore.getState().teams.find(team => team.id === 't1')?.score).toBe(0);
    expect(useGameStore.getState().activeQuestion?.isRevealed).toBe(false);
    expect(useGameStore.getState().stageReaction).toBeNull();
    expect(useGameStore.getState().timerRemaining).toBe(useGameStore.getState().settings.timerDuration);
  });

  it('rejects invalid backup payloads', () => {
    expect(() => useGameStore.getState().importAllData({
      categories: [{ id: 'broken', category: 'Broken', questions: 'not-an-array' }]
    })).toThrow();
  });

  it('imports valid data and restores default state', () => {
    useGameStore.getState().importAllData({
      categories: [{
        id: 'cat_test',
        category: 'Test',
        questions: [{ id: 'q_test', points: 100, title: 'Test', artist: 'Artist', audio: 'audio/test.mp3' }]
      }],
      settings: { eventTitle: 'Event Test', timerDuration: 15 }
    });

    expect(useGameStore.getState().categories[0].category).toBe('Test');
    expect(useGameStore.getState().settings.eventTitle).toBe('Event Test');
    expect(useGameStore.getState().timerRemaining).toBe(15);

    useGameStore.getState().restoreDefaults();

    expect(useGameStore.getState().categories).toEqual(DEFAULT_GAME_DATA);
    expect(useGameStore.getState().settings.eventTitle).toBe('CCA ANIKARTA');
    expect(useGameStore.getState().settings.timerDuration).toBe(20);
  });

  it('imports configuration while preserving the roster and resetting match scores and progress', () => {
    useGameStore.setState({
      teams: [
        { id: 't1', name: 'Keep this team', score: 300, color: '#FF3B30' },
        { id: 't2', name: 'Keep this team too', score: 200, color: '#007AFF' }
      ],
      playedCellIds: ['c1p100'],
      playedAudienceIds: ['aud_1'],
      scoreHistory: [{
        id: 'score_before_import',
        teamId: 't1',
        teamName: 'Keep this team',
        delta: 300,
        source: 'manual',
        timestamp: 1
      }]
    });

    useGameStore.getState().importAllData({
      categories: DEFAULT_GAME_DATA,
      settings: { eventTitle: 'Imported event' }
    });

    const state = useGameStore.getState();
    expect(state.teams.map(team => team.name)).toEqual(['Keep this team', 'Keep this team too']);
    expect(state.teams.every(team => team.score === 0)).toBe(true);
    expect(state.playedCellIds).toEqual([]);
    expect(state.playedAudienceIds).toEqual([]);
    expect(state.scoreHistory).toEqual([]);
  });
});
