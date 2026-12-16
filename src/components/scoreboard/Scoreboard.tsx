import React, { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { Plus, Minus } from 'lucide-react';
import { Button } from '../ui';
import { ConfirmationDialog } from '../modals/ConfirmationDialog';

interface ScoreboardProps {
  allowDirectAdjust?: boolean;
}

export const Scoreboard: React.FC<ScoreboardProps> = ({ allowDirectAdjust = false }) => {
  const { teams, adjustScore } = useGameStore();
  const [pendingAdjustment, setPendingAdjustment] = useState<{ teamId: string; teamName: string; delta: number } | null>(null);

  // Sort descending by score, tiebreaker alphabetical
  const sortedTeams = [...teams].sort((a, b) => {
    if (b.score === a.score) return a.id.localeCompare(b.id);
    return b.score - a.score;
  });

  return (
    <div className="floating-scoreboard-dock" aria-label="Papan Skor Tim">
      {sortedTeams.map((team, index) => {
        const isRank1 = index === 0 && team.score > 0;

        return (
          <div 
            key={team.id} 
            className={`team-pill-card ${isRank1 ? 'rank-1' : ''}`}
            title={`Peringkat #${index + 1}: ${team.name} (${team.score} Poin)`}
          >
            <div 
              className="team-pill-swatch" 
              style={{ backgroundColor: team.color }} 
            />
            
            <span className="team-pill-name">
              {team.name}
            </span>



            <span className="team-pill-score">
              {team.score}
            </span>

            {allowDirectAdjust && (
              <div style={{ display: 'flex', gap: 'var(--space-1)', marginLeft: 'var(--space-2)' }}>
                <Button
                  size="sm"
                  isIconOnly
                  style={{ padding: '2px 4px', minWidth: '24px', minHeight: '24px', borderRadius: '7px' }}
                  onClick={() => setPendingAdjustment({ teamId: team.id, teamName: team.name, delta: 100 })}
                  title="Tambah 100 poin"
                  icon={<Plus size={11} />}
                />
                <Button
                  size="sm"
                  isIconOnly
                  style={{ padding: '2px 4px', minWidth: '24px', minHeight: '24px', borderRadius: '7px' }}
                  onClick={() => setPendingAdjustment({ teamId: team.id, teamName: team.name, delta: -100 })}
                  title="Kurang 100 poin"
                  icon={<Minus size={11} />}
                />
              </div>
            )}
          </div>
        );
      })}
      <ConfirmationDialog
        open={!!pendingAdjustment}
        title={pendingAdjustment?.delta && pendingAdjustment.delta > 0 ? 'Tambah poin?' : 'Kurangi poin?'}
        description={
          pendingAdjustment
            ? `${pendingAdjustment.teamName} akan ${pendingAdjustment.delta > 0 ? 'mendapat' : 'kehilangan'} ${Math.abs(pendingAdjustment.delta)} poin.`
            : ''
        }
        confirmLabel={pendingAdjustment?.delta && pendingAdjustment.delta > 0 ? 'Tambah Poin' : 'Kurangi Poin'}
        onCancel={() => setPendingAdjustment(null)}
        onConfirm={() => {
          if (!pendingAdjustment) return;
          adjustScore(pendingAdjustment.teamId, pendingAdjustment.delta);
          setPendingAdjustment(null);
        }}
      />
    </div>
  );
};
