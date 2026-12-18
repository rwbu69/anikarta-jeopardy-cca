import type { GameSettings } from '../types/game';

export const DEFAULT_SETTINGS: GameSettings = {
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
};
