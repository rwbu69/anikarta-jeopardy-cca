import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AVAILABLE_TEAM_COLORS } from '../../data/defaultData';
import { Button } from '../ui';
import { ConfirmationDialog } from './ConfirmationDialog';

interface TeamConfig {
  id: string;
  name: string;
  color: string;
}

interface TeamManagementModalProps {
  onClose: () => void;
}

function createTeamId(): string {
  return `team_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const TeamManagementModal: React.FC<TeamManagementModalProps> = ({ onClose }) => {
  const { teams, updateTeams } = useGameStore();
  const [teamConfigs, setTeamConfigs] = useState<TeamConfig[]>(() =>
    teams.map(({ id, name, color }) => ({ id, name, color }))
  );
  const [pendingRemovalSave, setPendingRemovalSave] = useState<TeamConfig[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const removedTeams = (configs: TeamConfig[]) => {
    const configIds = new Set(configs.map(team => team.id));
    return teams.filter(team => !configIds.has(team.id));
  };

  const applyRoster = (configs: TeamConfig[]) => {
    try {
      updateTeams(configs);
      setPendingRemovalSave(null);
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Gagal menyimpan konfigurasi tim.');
    }
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (teamConfigs.some(team => !team.name.trim())) {
      setError('Nama setiap tim wajib diisi.');
      return;
    }

    const removed = removedTeams(teamConfigs);
    if (removed.length > 0) {
      setPendingRemovalSave(teamConfigs);
      return;
    }

    applyRoster(teamConfigs);
  };

  return (
    <>
      <div className="modal-overlay">
        <div
          className="vn-modal-dialogue"
          style={{
            maxWidth: 'var(--modal-max-md)',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          <Button
            variant="ghost"
            isIconOnly
            size="sm"
            className="vn-modal-close-btn"
            onClick={onClose}
            aria-label="Tutup pengaturan tim"
            icon={<X size={16} />}
          />
          <h2 className="font-display" style={{ fontSize: '1.6rem', marginBottom: '8px' }}>Atur Tim</h2>
          <p style={{ color: 'var(--text-sub)', marginBottom: '18px' }}>
            Mengubah nama atau warna tidak mengubah skor. Tim baru mulai dari 0 poin.
          </p>

          <form onSubmit={handleSave}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: 'calc(90vh - 290px)', minHeight: 0, overflowY: 'auto', marginBottom: '16px' }}>
              {teamConfigs.map((team, index) => (
                <div key={team.id} className="vn-panel-card" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <strong style={{ color: 'var(--text-sub)' }}>TIM {index + 1} · {teams.find(item => item.id === team.id)?.score ?? 0} poin</strong>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      isIconOnly
                      disabled={teamConfigs.length <= 2}
                      aria-label={`Hapus ${team.name || `Tim ${index + 1}`}`}
                      onClick={() => setTeamConfigs(current => current.filter(item => item.id !== team.id))}
                      icon={<Trash2 size={14} />}
                    />
                  </div>
                  <input
                    className="form-input"
                    value={team.name}
                    onChange={event => setTeamConfigs(current => current.map(item =>
                      item.id === team.id ? { ...item, name: event.target.value } : item
                    ))}
                    aria-label={`Nama Tim ${index + 1}`}
                    required
                  />
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                    {AVAILABLE_TEAM_COLORS.map(color => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Pilih warna ${color} untuk ${team.name}`}
                        aria-pressed={team.color === color}
                        onClick={() => setTeamConfigs(current => current.map(item =>
                          item.id === team.id ? { ...item, color } : item
                        ))}
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          backgroundColor: color,
                          border: '2px solid #FFFFFF',
                          boxShadow: team.color === color
                            ? '0 0 0 2.5px var(--color-accent-rose)'
                            : '0 1px 4px rgba(66, 50, 41, 0.15)',
                          cursor: 'pointer'
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {teamConfigs.length < 6 && (
              <Button
                type="button"
                variant="secondary"
                icon={<Plus size={16} />}
                onClick={() => setTeamConfigs(current => [
                  ...current,
                  {
                    id: createTeamId(),
                    name: `Tim ${current.length + 1}`,
                    color: AVAILABLE_TEAM_COLORS[current.length % AVAILABLE_TEAM_COLORS.length]
                  }
                ])}
              >
                Tambah Tim
              </Button>
            )}

            {error && (
              <p role="alert" style={{ color: 'var(--color-danger)', fontWeight: 700, marginTop: '12px' }}>
                {error}
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
              <Button type="button" variant="secondary" onClick={onClose}>Batal</Button>
              <Button type="submit" variant="primary">Simpan Tim</Button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmationDialog
        open={pendingRemovalSave !== null}
        title="Hapus tim dari permainan?"
        description={
          pendingRemovalSave
            ? `Skor dan riwayat skor ${removedTeams(pendingRemovalSave).map(team => team.name).join(', ')} akan dihapus. Skor tim lain dan progres papan tetap.`
            : ''
        }
        confirmLabel="Hapus Tim"
        onCancel={() => setPendingRemovalSave(null)}
        onConfirm={() => {
          if (pendingRemovalSave) applyRoster(pendingRemovalSave);
        }}
      />
    </>
  );
};
