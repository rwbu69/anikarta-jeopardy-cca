import type {
  ActiveQuestionState,
  AudienceItem,
  Category,
  GameSettings,
  Question,
  ScoreHistoryEntry,
  StageReactionState,
  Team,
  TiebreakerItem,
  ViewMode
} from '../types/game';

export interface GameState {
  categories: Category[];
  playedCellIds: string[];
  teams: Team[];
  tiebreakers: TiebreakerItem[];
  playedTiebreakerIndices: number[];
  audienceQuestions: AudienceItem[];
  playedAudienceIds: string[];
  settings: GameSettings;
  scoreHistory: ScoreHistoryEntry[];
  activeQuestion: ActiveQuestionState | null;
  stageReaction: StageReactionState | null;
  activeView: ViewMode;
  isSetupCompleted: boolean;
  isLeaderboardOpen: boolean;
  isTiebreakerModalOpen: boolean;
  timerRemaining: number;
  timerDuration: number;
  isTimerRunning: boolean;
  timerOwnerTabId: string | null;

  initFromStorage: () => void;
  requestSync: () => void;
  setActiveView: (view: ViewMode) => void;
  setupGame: (teams: { name: string; color: string }[], winnerCount: number, enableTieBreaker: boolean) => void;
  updateTeams: (teams: { id: string; name: string; color: string }[]) => void;
  openQuestion: (question: Question, categoryName: string, isTiebreaker?: boolean, tbIndex?: number) => void;
  revealAnswer: () => void;
  markAnswerCorrect: (teamId: string, points?: number) => void;
  markAnswerWrong: (teamId?: string, points?: number) => void;
  clearStageReaction: () => void;
  closeQuestion: (markAsPlayed?: boolean) => void;
  toggleMediaPlayback: (isPlaying?: boolean) => void;
  awardPoints: (teamId: string, points?: number) => void;
  penalizePoints: (teamId: string, points?: number) => void;
  adjustScore: (teamId: string, delta: number) => void;
  undoLastScore: (expectedEntryId?: string) => void;
  resetProgress: () => void;
  resetEntireGame: () => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: (newDuration?: number) => void;
  tickTimer: () => void;
  openTiebreakerModal: () => void;
  closeTiebreakerModal: () => void;
  openLeaderboard: () => void;
  closeLeaderboard: () => void;
  toggleAudiencePlayed: (id: string) => void;
  resetAudienceProgress: () => void;
  toggleSfx: () => void;
  saveCategories: (categories: Category[]) => void;
  saveTiebreakers: (tiebreakers: TiebreakerItem[]) => void;
  saveAudienceQuestions: (questions: AudienceItem[]) => void;
  updateSettings: (settings: Partial<GameSettings>) => void;
  importAllData: (data: unknown) => void;
  restoreDefaults: () => void;
}

export type GameActions = Pick<GameState,
  | 'setupGame'
  | 'updateTeams'
  | 'openQuestion'
  | 'revealAnswer'
  | 'markAnswerCorrect'
  | 'markAnswerWrong'
  | 'clearStageReaction'
  | 'closeQuestion'
  | 'toggleMediaPlayback'
  | 'awardPoints'
  | 'penalizePoints'
  | 'adjustScore'
  | 'undoLastScore'
  | 'resetProgress'
  | 'resetEntireGame'
>;

export type TimerActions = Pick<GameState,
  | 'startTimer'
  | 'pauseTimer'
  | 'resetTimer'
  | 'tickTimer'
>;

export type ContentActions = Pick<GameState,
  | 'openTiebreakerModal'
  | 'closeTiebreakerModal'
  | 'openLeaderboard'
  | 'closeLeaderboard'
  | 'toggleAudiencePlayed'
  | 'resetAudienceProgress'
  | 'toggleSfx'
  | 'saveCategories'
  | 'saveTiebreakers'
  | 'saveAudienceQuestions'
  | 'updateSettings'
  | 'importAllData'
  | 'restoreDefaults'
>;
