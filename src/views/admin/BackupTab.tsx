import React, { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { Button } from '../../components/ui';
import { exportMediaAsDataUrl, importMediaFromDataUrl, isIdbUri } from '../../lib/mediaDb';
import { validateBackupPayload, type BackupPayload } from '../../lib/gameDataValidation';
import { appendActivityLog } from '../../lib/activityLog';
import { ConfirmationDialog } from '../../components/modals/ConfirmationDialog';

interface BackupMedia {
  name: string;
  mimeType: string;
  dataUrl: string;
}

interface PendingBackupImport {
  payload: BackupPayload;
  mediaBundle: Record<string, BackupMedia>;
  fileName: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateMediaBundle(value: unknown): Record<string, BackupMedia> {
  if (value === undefined) return {};
  if (!isRecord(value)) throw new Error('mediaBundle harus berupa object.');

  const media: Record<string, BackupMedia> = {};
  for (const [uri, item] of Object.entries(value)) {
    if (
      !isRecord(item)
      || typeof item.name !== 'string'
      || typeof item.mimeType !== 'string'
      || typeof item.dataUrl !== 'string'
      || !item.dataUrl.startsWith('data:')
    ) {
      throw new Error(`Data media "${uri}" tidak valid.`);
    }
    media[uri] = {
      name: item.name,
      mimeType: item.mimeType,
      dataUrl: item.dataUrl
    };
  }
  return media;
}

export const BackupTab: React.FC = () => {
  const { categories, tiebreakers, audienceQuestions, settings, importAllData } = useGameStore();
  const [importError, setImportError] = React.useState<string | null>(null);
  const [importSuccess, setImportSuccess] = React.useState(false);
  const [pendingImport, setPendingImport] = useState<PendingBackupImport | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const exportBackup = async () => {
    const uris = new Set<string>();
    categories.forEach(category => category.questions.forEach(question => {
      if (isIdbUri(question.audio)) uris.add(question.audio);
      if (question.video && isIdbUri(question.video)) uris.add(question.video);
    }));
    tiebreakers.forEach(item => {
      if (isIdbUri(item.question.audio)) uris.add(item.question.audio);
      if (item.question.video && isIdbUri(item.question.video)) uris.add(item.question.video);
    });
    audienceQuestions.forEach(item => {
      if (isIdbUri(item.audio)) uris.add(item.audio);
      if (item.video && isIdbUri(item.video)) uris.add(item.video);
    });
    if (settings.mascotImage && isIdbUri(settings.mascotImage)) uris.add(settings.mascotImage);
    if (settings.logoPath && isIdbUri(settings.logoPath)) uris.add(settings.logoPath);
    if (settings.customHeadingFontUri && isIdbUri(settings.customHeadingFontUri)) uris.add(settings.customHeadingFontUri);
    if (settings.customBodyFontUri && isIdbUri(settings.customBodyFontUri)) uris.add(settings.customBodyFontUri);

    const mediaBundle: Record<string, { name: string; mimeType: string; dataUrl: string }> = {};
    for (const uri of uris) {
      const exported = await exportMediaAsDataUrl(uri);
      if (exported) mediaBundle[uri] = exported;
    }
    const payload = { categories, tiebreakers, audience: audienceQuestions, settings, mediaBundle };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `anikarta_quiz_backup_${Date.now()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPendingImport(null);
    setImportSuccess(false);
    const reader = new FileReader();
    reader.onload = async (loadEvent) => {
      setImportError(null);
      setImportSuccess(false);
      try {
        const result = loadEvent.target?.result;
        if (typeof result !== 'string') throw new Error('Isi file tidak dapat dibaca.');
        const parsed: unknown = JSON.parse(result);
        const validated = validateBackupPayload(parsed);
        if (!validated.categories && !validated.tiebreakers && !validated.audience && !validated.settings) {
          throw new Error('File backup tidak berisi data konfigurasi.');
        }
        const mediaBundle = isRecord(parsed) ? validateMediaBundle(parsed.mediaBundle) : {};
        setPendingImport({ payload: validated, mediaBundle, fileName: file.name });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Format backup tidak valid.';
        setImportError(`Gagal membaca file JSON: ${message}`);
        appendActivityLog('backup.import_validation_failed', {
          message,
          stack: error instanceof Error ? error.stack : undefined
        }, 'error');
      }
    };
    reader.onerror = () => {
      const message = reader.error?.message ?? 'File tidak dapat dibaca.';
      setImportError(`Gagal membaca file JSON: ${message}`);
      appendActivityLog('backup.file_read_failed', { message }, 'error');
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const confirmImport = async () => {
    if (!pendingImport || isImporting) return;
    setIsImporting(true);
    setImportError(null);
    try {
      for (const [uri, item] of Object.entries(pendingImport.mediaBundle)) {
        await importMediaFromDataUrl(uri, item.name, item.mimeType, item.dataUrl);
      }
      importAllData(pendingImport.payload);
      setPendingImport(null);
      setImportSuccess(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Format backup tidak valid.';
      setImportError(`Gagal mengimpor backup: ${message}`);
      appendActivityLog('backup.import_failed', {
        message,
        stack: error instanceof Error ? error.stack : undefined
      }, 'error');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="panel" style={{ padding: '24px', width: '100%' }}>
      <h3 className="font-display" style={{ fontSize: '1.3rem', marginBottom: '8px' }}>Backup & Pemulihan Data</h3>
      <p style={{ color: 'var(--text-sub)', marginBottom: '24px' }}>Unduh atau pulihkan soal, pengaturan, dan media yang tersimpan.</p>
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <Button variant="primary" icon={<Download size={18} />} onClick={exportBackup}>Ekspor Backup JSON</Button>
        <label className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <Upload size={18} />
          <span>Impor File JSON</span>
          <input type="file" accept=".json" style={{ display: 'none' }} onChange={importBackup} />
        </label>
      </div>
      {importSuccess && (
        <p style={{ color: 'var(--color-success)', fontWeight: 700, marginTop: '16px' }}>Backup berhasil diimpor.</p>
      )}
      {importError && (
        <p style={{ color: 'var(--color-danger)', fontWeight: 700, marginTop: '16px' }}>{importError}</p>
      )}
      <ConfirmationDialog
        open={pendingImport !== null}
        title="Impor backup konfigurasi?"
        description={
          pendingImport
            ? `File "${pendingImport.fileName}" akan mengganti konten soal dan pengaturan yang ada. Skor serta progres papan dan kuis penonton akan direset, tetapi roster tim tetap dipertahankan. Media di dalam backup juga akan diimpor.`
            : ''
        }
        confirmLabel={isImporting ? 'Mengimpor...' : 'Impor & Reset Progres'}
        confirmDisabled={isImporting}
        onCancel={() => {
          if (!isImporting) setPendingImport(null);
        }}
        onConfirm={() => void confirmImport()}
      />
    </div>
  );
};
