import React, { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { BrandHeader } from './BrandHeader';
import { Button, Tooltip } from '../ui';
import { openStageWindow } from '../../lib/platform';
import { ConfirmationDialog } from '../modals/ConfirmationDialog';
import { 
  Trophy, 
  RotateCcw, 
  Settings, 
  ExternalLink,
  Volume2,
  VolumeX
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const [confirmReset, setConfirmReset] = useState(false);
  const { 
    categories, 
    playedCellIds, 
    activeView, 
    setActiveView, 
    openLeaderboard, 
    resetProgress,
    toggleSfx
  } = useGameStore();
  const sfxEnabled = useGameStore((s) => s.settings.sfxEnabled);

  const totalQuestions = categories.reduce((acc, cat) => acc + cat.questions.length, 0);
  const playedCount = playedCellIds.length;

  const handleOpenStageWindow = () => {
    void openStageWindow();
  };

  const handleReset = () => {
    resetProgress();
    setConfirmReset(false);
  };

  return (
    <header className="top-navbar">
      {/* Brand & Mascot */}
      <div className="nav-left">
        <BrandHeader context="navbar" />
        <span className="progress-pill">
          Lagu: {playedCount} / {totalQuestions}
        </span>
      </div>

      {/* Middle: Clean Text-Only Primary View Tabs */}
      <nav 
        style={{
          display: 'flex',
          background: 'var(--bg-card-alt)',
          border: '1.5px solid var(--border-pastel)',
          borderRadius: 'var(--border-radius-sm)',
          padding: '3px',
          gap: '3px'
        }}
        aria-label="Navigasi Halaman Utama"
      >
        <Button
          variant="ghost"
          size="sm"
          isActive={activeView === 'game'}
          onClick={() => setActiveView('game')}
        >
          Operator
        </Button>

        <Button
          variant="ghost"
          size="sm"
          isActive={activeView === 'stage'}
          onClick={() => setActiveView('stage')}
          title="Preview Stage di jendela ini"
        >
          Stage
        </Button>

        <Button
          variant="ghost"
          size="sm"
          isActive={activeView === 'audience'}
          onClick={() => setActiveView('audience')}
        >
          Kuis Penonton
        </Button>
      </nav>

      {/* Right: Icon-Only Quick Utility Actions (Standardized with Button Component) */}
      <div className="nav-right">
        {/* SFX Quick Toggle */}
        <Tooltip content={sfxEnabled ? 'Suara SFX: Aktif (Klik untuk Mematikan)' : 'Suara SFX: Mati (Klik untuk Menyalakan)'} position="bottom">
          <Button
            variant={sfxEnabled ? 'success' : 'secondary'}
            isIconOnly
            size="sm"
            onClick={toggleSfx}
            aria-label={sfxEnabled ? 'Matikan Suara SFX' : 'Nyalakan Suara SFX'}
          >
            {sfxEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </Button>
        </Tooltip>

        {/* External Projector Screen Launcher */}
        <Tooltip content="Buka Stage di jendela baru (untuk proyektor)" position="bottom">
          <Button
            variant="secondary"
            isIconOnly
            size="sm"
            onClick={handleOpenStageWindow}
            aria-label="Buka Layar Panggung di Tab Baru"
          >
            <ExternalLink size={16} />
          </Button>
        </Tooltip>

        {/* Podium Modal */}
        <Tooltip content="Buka Papan Peringkat Podium" position="bottom">
          <Button
            variant="rose"
            isIconOnly
            size="sm"
            onClick={openLeaderboard}
            aria-label="Buka Podium Juara"
          >
            <Trophy size={16} />
          </Button>
        </Tooltip>

        {/* Admin Panel */}
        <Tooltip content="Pengaturan Acara, SFX, & Bank Soal" position="bottom">
          <Button
            variant={activeView === 'admin' ? 'primary' : 'secondary'}
            isIconOnly
            size="sm"
            onClick={() => setActiveView('admin')}
            aria-label="Buka Menu Admin"
          >
            <Settings size={16} />
          </Button>
        </Tooltip>

        {/* Reset Progress */}
        <Tooltip content="Reset game (skor, papan utama, tie-breaker, & timer)" position="bottom">
          <Button
            variant="danger"
            size="sm"
            icon={<RotateCcw size={15} />}
            onClick={() => setConfirmReset(true)}
            aria-label="Reset Game"
          >
            Reset Game
          </Button>
        </Tooltip>
      </div>
      <ConfirmationDialog
        open={confirmReset}
        title="Reset Game?"
        description="Skor tim, progres papan utama, tie-breaker, dan timer akan direset. Progres Kuis Penonton tidak berubah. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Reset Game"
        onCancel={() => setConfirmReset(false)}
        onConfirm={handleReset}
      />
    </header>
  );
};
