import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from './useGameStore';
import { DEFAULT_GAME_DATA } from '../data/defaultData';
import type { AudienceItem, Category, Question } from '../types/game';

const SAMPLE_QUESTION: Question = {
  id: 'c1p100',
  points: 100,
  title: 'Test Song',
  artist: 'Test Artist',
  audio: 'audio/test.mp3'
};

const SAMPLE_CATEGORIES: Category[] = [{
  id: 'cat_1',
  category: 'Pop 2000s',
  questions: [SAMPLE_QUESTION]
}];

const SAMPLE_AUDIENCE: AudienceItem[] = [{
  id: 'aud_1',
  number: 1,
  title: 'Audience Song',
  artist: 'Audience Artist',
  audio: 'audio/aud.mp3'
}];

function resetStateForTest() {
  useGameStore.setState({
    categories: SAMPLE_CATEGORIES,
    playedCellIds: [],
    teams: [
      { id: 't1', name: 'Tim Merah', score: 0, color: '#FF3B30' },
      { id: 't2', name: 'Tim Biru', score: 0, color: '#007AFF' }
    ],
    tiebreakers: [{ category: 'TB', question: SAMPLE_QUESTION }],
    playedTiebreakerIndices: [],
    audienceQuestions: SAMPLE_AUDIENCE,
    playedAudienceIds: [],
    settings: {
      winnerCount: 3,
      enableTieBreaker: true,
      timerDuration: 20,
      penaltyOnWrong: false,
      eventTitle: 'Anisong Jeopardy',
      theme: 'visual-novel',
      sfxEnabled: false,
      sfxVolume: 0.7,
      sfxProfile: 'arcade',
      timerSoundMode: 'last5',
      showMascotNavbar: true,
      showMascotModal: true,
      showMascotStage: true,
      showMascotSetup: true,
      showStageTimerAlways: false,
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
    useGameStore.getState().openQuestion(SAMPLE_QUESTION, 'Pop 2000s');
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

  it('undoes a pending score for the active question and reopens it for correction', () => {
    const question = SAMPLE_QUESTION;
    useGameStore.getState().openQuestion(question, 'Pop 2000s');
    useGameStore.getState().markAnswerCorrect('t1');

    // Score is deferred until modal closes
    expect(useGameStore.getState().teams.find(team => team.id === 't1')?.score).toBe(0);
    expect(useGameStore.getState().activeQuestion?.pendingScores?.length).toBe(1);

    useGameStore.getState().undoLastScore('pending');

    expect(useGameStore.getState().teams.find(team => team.id === 't1')?.score).toBe(0);
    expect(useGameStore.getState().activeQuestion?.pendingScores).toEqual([]);
    expect(useGameStore.getState().activeQuestion?.isRevealed).toBe(false);
    expect(useGameStore.getState().stageReaction).toBeNull();
    expect(useGameStore.getState().timerRemaining).toBe(useGameStore.getState().settings.timerDuration);
  });

  it('defers team score updates until closeQuestion(true) is called', () => {
    useGameStore.getState().openQuestion(SAMPLE_QUESTION, 'Pop 2000s');
    useGameStore.getState().markAnswerCorrect('t1', 200);

    // Still 0 while modal is open
    expect(useGameStore.getState().teams.find(team => team.id === 't1')?.score).toBe(0);
    expect(useGameStore.getState().scoreHistory).toEqual([]);

    useGameStore.getState().closeQuestion(true);

    // Committed upon closing
    expect(useGameStore.getState().teams.find(team => team.id === 't1')?.score).toBe(200);
    expect(useGameStore.getState().scoreHistory[0]?.delta).toBe(200);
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
    expect(useGameStore.getState().settings.eventTitle).toBe('Anisong Jeopardy');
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

  it('marks the active question as expired when the operator-triggered timer reaches 0', () => {
    const question = SAMPLE_QUESTION;
    useGameStore.getState().openQuestion(question, 'Pop 2000s');
    useGameStore.setState({ timerRemaining: 1 });
    useGameStore.getState().startTimer();

    useGameStore.getState().tickTimer();

    const state = useGameStore.getState();
    expect(state.timerRemaining).toBe(0);
    expect(state.isTimerRunning).toBe(false);
    expect(state.activeQuestion?.isExpired).toBe(true);
  });

  it('syncs audience quiz question open, reveal, close, and stageDisplayMode', () => {
    useGameStore.getState().setActiveView('audience');
    expect(useGameStore.getState().stageDisplayMode).toBe('audience');

    const aud = SAMPLE_AUDIENCE[0];
    useGameStore.getState().openAudienceQuestion(aud);
    expect(useGameStore.getState().activeAudienceQuestion).toEqual({ item: aud, isRevealed: false });

    useGameStore.getState().revealAudienceAnswer();
    expect(useGameStore.getState().activeAudienceQuestion?.isRevealed).toBe(true);

    useGameStore.getState().closeAudienceQuestion(true);
    expect(useGameStore.getState().activeAudienceQuestion).toBeNull();
    expect(useGameStore.getState().playedAudienceIds).toContain(aud.id);

    useGameStore.getState().setActiveView('game');
    expect(useGameStore.getState().stageDisplayMode).toBe('board');
  });

  it('automatically opens the leaderboard when the last question is closed', () => {
    const q1 = { ...SAMPLE_QUESTION, id: 'q_only_1' };
    useGameStore.setState({
      categories: [{ id: 'cat_1', category: 'Anime OP', questions: [q1] }],
      playedCellIds: [],
      isLeaderboardOpen: false
    });

    useGameStore.getState().openQuestion(q1, 'Anime OP');
    useGameStore.getState().closeQuestion(true);

    expect(useGameStore.getState().playedCellIds).toEqual(['q_only_1']);
    expect(useGameStore.getState().isLeaderboardOpen).toBe(true);
  });

  it('syncs playbackPhase transitions (idle -> countdown -> playing)', () => {
    useGameStore.getState().openQuestion(SAMPLE_QUESTION, 'Pop 2000s');
    expect(useGameStore.getState().activeQuestion?.playbackPhase).toBe('idle');
    expect(useGameStore.getState().activeQuestion?.isPlaying).toBe(false);

    useGameStore.getState().setPlaybackState('countdown');
    expect(useGameStore.getState().activeQuestion?.playbackPhase).toBe('countdown');
    expect(useGameStore.getState().activeQuestion?.isPlaying).toBe(false);

    useGameStore.getState().setPlaybackState('playing');
    expect(useGameStore.getState().activeQuestion?.playbackPhase).toBe('playing');
    expect(useGameStore.getState().activeQuestion?.isPlaying).toBe(true);

    useGameStore.getState().setPlaybackState('idle');
    expect(useGameStore.getState().activeQuestion?.playbackPhase).toBe('idle');
    expect(useGameStore.getState().activeQuestion?.isPlaying).toBe(false);
  });
});
