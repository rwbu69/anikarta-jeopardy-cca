import React, { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { Button } from '../components/ui';
import { ConfirmationDialog } from '../components/modals/ConfirmationDialog';
import { QuestionBankTab } from './admin/QuestionBankTab';
import { TiebreakerTab } from './admin/TiebreakerTab';
import { AudienceTab } from './admin/AudienceTab';
import { SettingsTab } from './admin/SettingsTab';
import { BackupTab } from './admin/BackupTab';
import { ActivityLogTab } from './admin/ActivityLogTab';

type AdminTab = 'questions' | 'tiebreaker' | 'audience' | 'settings' | 'backup' | 'activity';

export const AdminView: React.FC = () => {
  const { restoreDefaults } = useGameStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('questions');
  const [confirmRestore, setConfirmRestore] = useState(false);

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'questions', label: 'Question Bank' },
    { id: 'tiebreaker', label: 'Tie-Breaker' },
    { id: 'audience', label: 'Audience Quiz' },
    { id: 'settings', label: 'Settings & Theme' },
    { id: 'backup', label: 'Backup' },
    { id: 'activity', label: 'Activity Log' }
  ];

  return (
    <div className="board-container">
      <div className="content-container">
        <div style={{ width: '100%', marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 className="font-display" style={{ fontSize: '1.7rem' }}>Admin</h2>
          {activeTab === 'settings' && (
            <Button variant="danger" size="sm" onClick={() => setConfirmRestore(true)}>
              Reset ke Data Bawaan
            </Button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-2)', width: '100%', borderBottom: '2px solid var(--border-warm)', paddingBottom: 'var(--space-3)', marginBottom: 'var(--space-6)', overflowX: 'auto' }}>
          {tabs.map(tab => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? 'primary' : 'ghost'}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        {activeTab === 'questions' && <QuestionBankTab />}
        {activeTab === 'tiebreaker' && <TiebreakerTab />}
        {activeTab === 'audience' && <AudienceTab />}
        {activeTab === 'settings' && <SettingsTab />}
        {activeTab === 'backup' && <BackupTab />}
        {activeTab === 'activity' && <ActivityLogTab />}
      </div>

      <ConfirmationDialog
        open={confirmRestore}
        title="Reset ke data bawaan?"
        description="Soal, kategori, tie-breaker, kuis penonton, progres, skor, dan pengaturan akan dikembalikan ke bawaan."
        confirmLabel="Reset ke Bawaan"
        onCancel={() => setConfirmRestore(false)}
        onConfirm={() => {
          restoreDefaults();
          setConfirmRestore(false);
        }}
      />
    </div>
  );
};
