import React, { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { AVAILABLE_TEAM_COLORS } from '../../data/defaultData';
import { Mascot } from '../common/Mascot';
import { Button } from '../ui';


export const SetupModal: React.FC = () => {
  const { isSetupCompleted, setupGame, settings, categories } = useGameStore();
  const hasAnyQuestions = categories.some(c => c.questions.length > 0);
  const [teamCount, setTeamCount] = useState<number>(3);
  const [winnerCount, setWinnerCount] = useState<number>(settings.winnerCount || 3);
  const [enableTieBreaker, setEnableTieBreaker] = useState<boolean>(settings.enableTieBreaker !== false);

  const [teamConfigs, setTeamConfigs] = useState<{ name: string; color: string }[]>([
    { name: 'Tim Merah', color: AVAILABLE_TEAM_COLORS[0] },
    { name: 'Tim Biru', color: AVAILABLE_TEAM_COLORS[5] },
    { name: 'Tim Kuning', color: AVAILABLE_TEAM_COLORS[2] },
    { name: 'Tim Hijau', color: AVAILABLE_TEAM_COLORS[3] },
    { name: 'Tim Ungu', color: AVAILABLE_TEAM_COLORS[6] },
    { name: 'Tim Oranye', color: AVAILABLE_TEAM_COLORS[1] }
  ]);

  if (isSetupCompleted || !hasAnyQuestions) return null;

  const handleTeamCountChange = (count: number) => {
    setTeamCount(count);
  };

  const updateTeamName = (index: number, name: string) => {
    setTeamConfigs(prev => {
      const copy = [...prev];
      copy[index].name = name;
      return copy;
    });
  };

  const updateTeamColor = (index: number, color: string) => {
    setTeamConfigs(prev => {
      const copy = [...prev];
      copy[index].color = color;
      return copy;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const activeTeams = teamConfigs.slice(0, teamCount);
    setupGame(activeTeams, winnerCount, enableTieBreaker);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-dialog">
        {/* Welcoming Header (Single source of truth) */}
        {settings.showMascotSetup !== false ? (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Mascot 
              variant="companion" 
              size={72} 
              speechBubble={settings.mascotSetupText || 'Selamat datang! Atur team dulu sebelum mulai.'}
            />
          </div>
        ) : (
          <h2 className="font-display" style={{ fontSize: '1.6rem', marginBottom: 'var(--space-4)', color: 'var(--text-main)' }}>
            Setup Team
          </h2>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
            <div>
              <label className="form-label">Jumlah Team</label>
              <select
                className="form-input"
                value={teamCount}
                onChange={(e) => handleTeamCountChange(parseInt(e.target.value))}
              >
                <option value={2}>2 Teams</option>
                <option value={3}>3 Teams</option>
                <option value={4}>4 Teams</option>
                <option value={5}>5 Teams</option>
                <option value={6}>6 Teams</option>
              </select>
            </div>

            <div>
              <label className="form-label">Podium</label>
              <select
                className="form-input"
                value={winnerCount}
                onChange={(e) => setWinnerCount(parseInt(e.target.value))}
              >
                <option value={1}>Top 1</option>
                <option value={2}>Top 2</option>
                <option value={3}>Top 3</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <input
              type="checkbox"
              id="cbTieBreaker"
              checked={enableTieBreaker}
              onChange={(e) => setEnableTieBreaker(e.target.checked)}
              style={{ width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <label htmlFor="cbTieBreaker" style={{ fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer' }} title="Aktifkan babak penentu jika skor seri">
              Enable Tie-Breaker
            </label>
          </div>

          {/* Teams Input List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-5)' }}>
            {Array.from({ length: teamCount }).map((_, idx) => (
              <div 
                key={idx} 
                className="panel-card"
                style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.78rem', color: 'var(--text-sub)', minWidth: '48px' }}>
                    TEAM {idx + 1}
                  </span>
                  <input
                    type="text"
                    className="form-input"
                    value={teamConfigs[idx].name}
                    onChange={(e) => updateTeamName(idx, e.target.value)}
                    placeholder={`Nama Team ${idx + 1}`}
                    required
                    style={{ borderLeft: `5px solid ${teamConfigs[idx].color}`, padding: '7px 12px', flex: 1 }}
                  />
                </div>
                
                {/* Color Swatches */}
                <div style={{ display: 'flex', gap: '6px', paddingLeft: '58px' }}>
                  {AVAILABLE_TEAM_COLORS.map(color => {
                    const isSelected = teamConfigs[idx].color === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '6px',
                          backgroundColor: color,
                          border: '2px solid #FFFFFF',
                          boxShadow: isSelected ? '0 0 0 2px var(--color-accent-rose)' : '0 1px 3px rgba(66, 50, 41, 0.15)',
                          cursor: 'pointer',
                          transition: 'box-shadow 0.15s ease'
                        }}
                        onClick={() => updateTeamColor(idx, color)}
                        aria-label={`Pilih warna ${color}`}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <Button 
            type="submit" 
            variant="primary" 
            size="lg" 
            fullWidth
          >
            Start Game
          </Button>
        </form>
      </div>
    </div>
  );
};
