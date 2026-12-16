import React, { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui';
import { ConfirmationDialog } from '../../components/modals/ConfirmationDialog';
import {
  clearActivityLog,
  readActivityLog,
  subscribeToActivityLog,
  type ActivityLogEntry
} from '../../lib/activityLog';

function downloadActivityLog(entries: ActivityLogEntry[]): void {
  const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `anikarta_activity_log_${Date.now()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export const ActivityLogTab: React.FC = () => {
  const [entries, setEntries] = useState<ActivityLogEntry[]>(readActivityLog);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => subscribeToActivityLog(() => setEntries(readActivityLog())), []);

  return (
    <div className="vn-panel" style={{ padding: '24px', width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h3 className="font-display" style={{ fontSize: '1.3rem', marginBottom: '8px' }}>Activity Log</h3>
          <p style={{ color: 'var(--text-sub)', marginBottom: '20px' }}>
            Catatan lokal untuk membantu menelusuri jalannya game dan error. Maksimal 500 event terbaru tersimpan di browser ini.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button
            variant="primary"
            icon={<Download size={16} />}
            onClick={() => downloadActivityLog(entries)}
            disabled={entries.length === 0}
          >
            Export JSON
          </Button>
          <Button
            variant="danger"
            icon={<Trash2 size={16} />}
            onClick={() => setConfirmClear(true)}
            disabled={entries.length === 0}
          >
            Clear Log
          </Button>
        </div>
      </div>

      {entries.length === 0 ? (
        <p style={{ color: 'var(--text-sub)' }}>Belum ada log. Event akan tercatat saat game digunakan.</p>
      ) : (
        <div style={{ maxHeight: '55vh', overflow: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {entries.map(entry => (
            <details key={entry.id} className="vn-panel-card" style={{ padding: '10px 14px' }}>
              <summary style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', flexWrap: 'wrap' }}>
                <time dateTime={entry.timestamp} className="font-mono" style={{ color: 'var(--text-sub)', fontSize: '0.8rem' }}>
                  {new Date(entry.timestamp).toLocaleString()}
                </time>
                <strong style={{
                  color: entry.level === 'error'
                    ? 'var(--color-danger)'
                    : entry.level === 'warning'
                      ? 'var(--color-accent-rose)'
                      : 'var(--text-main)'
                }}>
                  {entry.level.toUpperCase()}
                </strong>
                <span>{entry.event}</span>
              </summary>
              <pre style={{ margin: '10px 0 0', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: '0.78rem' }}>
                {JSON.stringify(entry.details, null, 2)}
              </pre>
            </details>
          ))}
        </div>
      )}

      <ConfirmationDialog
        open={confirmClear}
        title="Hapus activity log?"
        description="Semua log yang tersimpan di browser ini akan dihapus. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Hapus Log"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearActivityLog();
          setConfirmClear(false);
        }}
      />
    </div>
  );
};
