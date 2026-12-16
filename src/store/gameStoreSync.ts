export const syncChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window
  ? new BroadcastChannel('anikarta_stage_sync')
  : null;

export const tabId = typeof window === 'undefined'
  ? 'server'
  : `tab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export function broadcastSync(type: string, payload: unknown) {
  syncChannel?.postMessage({ type, payload, timestamp: Date.now() });
}
