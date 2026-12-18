import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { useMediaUrl } from '../../lib/mediaDb';
import { Mascot } from './Mascot';

interface BrandHeaderProps {
  context: 'navbar' | 'stage';
}

export const BrandHeader: React.FC<BrandHeaderProps> = ({ context }) => {
  const settings = useGameStore((s) => s.settings);
  const { url: logoUrl } = useMediaUrl(settings.logoPath);

  const isStage = context === 'stage';
  const showMascot = isStage
    ? settings.showMascotStage !== false
    : settings.showMascotNavbar !== false;
  const iconSize = isStage ? 44 : 38;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: isStage ? '14px' : '12px' }}>
      {logoUrl ? (
        <img
          src={logoUrl}
          alt="Logo Acara"
          style={{
            height: `${iconSize}px`,
            width: `${iconSize}px`,
            objectFit: 'contain',
            borderRadius: '10px',
            flexShrink: 0
          }}
        />
      ) : (
        showMascot && <Mascot variant="avatar" size={iconSize} />
      )}
      <span
        className={isStage ? 'font-display' : 'nav-title'}
        style={isStage ? { fontSize: '1.8rem', fontWeight: 800 } : undefined}
      >
        {settings.eventTitle || 'Anisong Jeopardy'}
      </span>
    </div>
  );
};
