export type ActivityLogLevel = 'info' | 'warning' | 'error';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  level: ActivityLogLevel;
  event: string;
  details: Record<string, unknown>;
}

export const ACTIVITY_LOG_LIMIT = 500;

const STORAGE_KEY = 'anikarta_activity_log_v1';
const UPDATE_EVENT = 'anikarta:activity-log-updated';

function isActivityLogEntry(value: unknown): value is ActivityLogEntry {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === 'string'
    && typeof entry.timestamp === 'string'
    && (entry.level === 'info' || entry.level === 'warning' || entry.level === 'error')
    && typeof entry.event === 'string'
    && typeof entry.details === 'object'
    && entry.details !== null
    && !Array.isArray(entry.details);
}

function notifyActivityLogUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }
}

export function readActivityLog(): ActivityLogEntry[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Activity log data is not an array.');
    }

    return parsed.filter(isActivityLogEntry).slice(0, ACTIVITY_LOG_LIMIT);
  } catch (error) {
    console.error('Failed to read activity log:', error);
    return [];
  }
}

export function appendActivityLog(
  event: string,
  details: Record<string, unknown> = {},
  level: ActivityLogLevel = 'info'
): void {
  if (typeof window === 'undefined') return;

  const entry: ActivityLogEntry = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    level,
    event,
    details
  };

  try {
    const entries = readActivityLog();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([entry, ...entries].slice(0, ACTIVITY_LOG_LIMIT)));
    notifyActivityLogUpdated();
  } catch (error) {
    console.error('Failed to save activity log:', error);
  }
}

export function clearActivityLog(): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(STORAGE_KEY);
    notifyActivityLogUpdated();
  } catch (error) {
    console.error('Failed to clear activity log:', error);
  }
}

export function subscribeToActivityLog(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const handleUpdate = () => listener();
  window.addEventListener(UPDATE_EVENT, handleUpdate);
  window.addEventListener('storage', handleUpdate);

  return () => {
    window.removeEventListener(UPDATE_EVENT, handleUpdate);
    window.removeEventListener('storage', handleUpdate);
  };
}
