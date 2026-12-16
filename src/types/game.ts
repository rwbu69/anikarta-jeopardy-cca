export interface Question {
  id: string;
  points: number;
  title: string;
  artist: string;
  audio: string;
  video?: string;
  snippetStart?: number; // seconds
  snippetDuration?: number; // seconds
  trivia?: string;
}

export interface Category {
  id: string;
  category: string;
  questions: Question[];
}

export interface Team {
  id: string;
  name: string;
  score: number;
  color: string;
}

export interface TiebreakerItem {
  category: string;
  question: Question;
}

export interface AudienceItem {
  id: string;
  number: number;
  title: string;
  artist: string;
  audio: string;
  video?: string;
  isPlayed?: boolean;
}

export interface ColorPalette {
  id: string;
  name: string;
  isBuiltIn?: boolean;
  colors: {
    bgPage: string;
    bgSurface: string;
    textMain: string;
    accentPrimary: string;
    accentRose: string;
    borderPastel: string;
  };
}

export interface StageReactionState {
  type: 'correct' | 'wrong';
  teamName?: string;
  points?: number;
  timestamp: number;
}

export interface GameSettings {
  winnerCount: number;
  enableTieBreaker: boolean;
  timerDuration: number;
  penaltyOnWrong: boolean;
  eventTitle: string;
  logoPath?: string;
  theme: 'visual-novel' | 'retro-karaoke';
  // SFX Customization
  sfxEnabled: boolean;
  sfxVolume: number; // 0.0 - 1.0
  sfxProfile: 'arcade' | 'gameshow' | 'minimal';
  timerSoundMode?: 'off' | 'last5' | 'every';
  // Mascot & Text Customization
  mascotImage?: string;
  mascotSetupText?: string;
  mascotListeningText?: string;
  mascotPodiumText?: string;
  stageIdleText?: string;
  showMascotNavbar: boolean;
  showMascotModal: boolean;
  showMascotStage: boolean;
  showMascotSetup: boolean;
  // Stage Display & Palette Customization
  showStageTimerAlways?: boolean;
  showStageScoreboard?: boolean;
  activePaletteId?: string;
  customPalettes?: ColorPalette[];
}

export interface ActiveQuestionState {
  question: Question;
  categoryName: string;
  isRevealed: boolean;
  isPlaying: boolean;
  isTiebreaker?: boolean;
  tbIndex?: number;
}

export interface ScoreHistoryEntry {
  id: string;
  teamId: string;
  teamName: string;
  delta: number;
  questionId?: string;
  source?: 'answer' | 'manual';
  questionTitle?: string;
  timestamp: number;
}

export type ViewMode = 'game' | 'stage' | 'audience' | 'admin';
