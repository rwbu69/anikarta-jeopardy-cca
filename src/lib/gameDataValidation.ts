import type {
  AudienceItem,
  Category,
  GameSettings,
  TiebreakerItem
} from '../types/game';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function validateQuestion(value: unknown, context: string): void {
  if (!isRecord(value)) throw new Error(`${context} harus berupa object.`);
  if (!isString(value.id) || !isString(value.title) || !isString(value.artist) || !isString(value.audio)) {
    throw new Error(`${context} memiliki field id, title, artist, atau audio yang tidak valid.`);
  }
  if (typeof value.points !== 'number' || !Number.isFinite(value.points) || value.points < 0) {
    throw new Error(`${context}.points harus berupa angka.`);
  }
  if (value.video !== undefined && !isString(value.video)) {
    throw new Error(`${context}.video tidak valid.`);
  }
  if (value.snippetStart !== undefined && (typeof value.snippetStart !== 'number' || !Number.isFinite(value.snippetStart))) {
    throw new Error(`${context}.snippetStart tidak valid.`);
  }
  if (value.snippetDuration !== undefined && (typeof value.snippetDuration !== 'number' || !Number.isFinite(value.snippetDuration))) {
    throw new Error(`${context}.snippetDuration tidak valid.`);
  }
  if (value.trivia !== undefined && !isString(value.trivia)) {
    throw new Error(`${context}.trivia tidak valid.`);
  }
}

export function validateCategories(value: unknown): Category[] {
  if (!Array.isArray(value)) throw new Error('Data categories harus berupa array.');
  return value.map((category, categoryIndex) => {
    if (!isRecord(category) || !isString(category.id) || !isString(category.category) || !Array.isArray(category.questions)) {
      throw new Error(`Kategori ke-${categoryIndex + 1} tidak valid.`);
    }
    category.questions.forEach((question, questionIndex) =>
      validateQuestion(question, `Soal kategori "${category.category}" ke-${questionIndex + 1}`)
    );
    return category as unknown as Category;
  });
}

export function validateTiebreakers(value: unknown): TiebreakerItem[] {
  if (!Array.isArray(value)) throw new Error('Data tiebreakers harus berupa array.');
  return value.map((item, index) => {
    if (!isRecord(item) || !isString(item.category)) {
      throw new Error(`Tie-breaker ke-${index + 1} tidak valid.`);
    }
    validateQuestion(item.question, `Tie-breaker "${item.category}"`);
    return item as unknown as TiebreakerItem;
  });
}

export function validateAudience(value: unknown): AudienceItem[] {
  if (!Array.isArray(value)) throw new Error('Data audience harus berupa array.');
  return value.map((item, index) => {
    if (
      !isRecord(item) ||
      !isString(item.id) ||
      !isString(item.title) ||
      !isString(item.artist) ||
      !isString(item.audio) ||
      typeof item.number !== 'number'
    ) {
      throw new Error(`Soal penonton ke-${index + 1} tidak valid.`);
    }
    if (item.video !== undefined && !isString(item.video)) {
      throw new Error(`Soal penonton ke-${index + 1}.video tidak valid.`);
    }
    return item as unknown as AudienceItem;
  });
}

export function validateSettings(value: unknown): Partial<GameSettings> {
  if (!isRecord(value)) throw new Error('Data settings harus berupa object.');

  const numericKeys = ['winnerCount', 'timerDuration', 'sfxVolume'] as const;
  for (const key of numericKeys) {
    if (value[key] !== undefined && (typeof value[key] !== 'number' || !Number.isFinite(value[key]))) {
      throw new Error(`Settings.${key} harus berupa angka.`);
    }
  }

  const booleanKeys = [
    'enableTieBreaker',
    'penaltyOnWrong',
    'sfxEnabled',
    'showMascotNavbar',
    'showMascotModal',
    'showMascotStage',
    'showMascotSetup',
    'showStageTimerAlways',
    'showStageScoreboard'
  ] as const;
  for (const key of booleanKeys) {
    if (value[key] !== undefined && typeof value[key] !== 'boolean') {
      throw new Error(`Settings.${key} harus berupa boolean.`);
    }
  }

  if (value.theme !== undefined && value.theme !== 'visual-novel' && value.theme !== 'retro-karaoke') {
    throw new Error('Settings.theme tidak valid.');
  }
  if (value.sfxProfile !== undefined && value.sfxProfile !== 'arcade' && value.sfxProfile !== 'gameshow' && value.sfxProfile !== 'minimal') {
    throw new Error('Settings.sfxProfile tidak valid.');
  }
  if (value.timerSoundMode !== undefined && value.timerSoundMode !== 'off' && value.timerSoundMode !== 'last5' && value.timerSoundMode !== 'every') {
    throw new Error('Settings.timerSoundMode tidak valid.');
  }
  if (value.eventTitle !== undefined && !isString(value.eventTitle)) {
    throw new Error('Settings.eventTitle tidak valid.');
  }

  return value as unknown as Partial<GameSettings>;
}

export interface BackupPayload {
  categories?: Category[];
  tiebreakers?: TiebreakerItem[];
  audience?: AudienceItem[];
  settings?: Partial<GameSettings>;
  mediaBundle?: unknown;
}

export function validateBackupPayload(value: unknown): BackupPayload {
  if (!isRecord(value)) throw new Error('File backup harus berisi object JSON.');

  const result: BackupPayload = {};
  if (value.categories !== undefined) result.categories = validateCategories(value.categories);
  if (value.tiebreakers !== undefined) result.tiebreakers = validateTiebreakers(value.tiebreakers);
  if (value.audience !== undefined) result.audience = validateAudience(value.audience);
  if (value.settings !== undefined) result.settings = validateSettings(value.settings);
  if (value.mediaBundle !== undefined) result.mediaBundle = value.mediaBundle;
  return result;
}
