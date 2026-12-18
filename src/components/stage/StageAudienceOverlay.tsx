import React, { useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';
import type { ActiveAudienceState, GameSettings } from '../../types/game';
import { useMediaUrl } from '../../lib/mediaDb';
import { Mascot } from '../common/Mascot';
import { AnswerDisplay } from '../common/AnswerDisplay';

interface StageAudienceOverlayProps {
  activeAudience: ActiveAudienceState;
  settings: GameSettings;
}

export const StageAudienceOverlay: React.FC<StageAudienceOverlayProps> = ({
  activeAudience,
  settings
}) => {
  const { item, isRevealed } = activeAudience;
  const { url: revealVideoUrl } = useMediaUrl(item.video);
  const [revealStep, setRevealStep] = useState<{ id: string; step: 2 } | null>(null);

  const showingAnswer = isRevealed && revealStep?.id === item.id;

  useEffect(() => {
    if (!isRevealed) return;
    const suspenseMs = settings.revealSuspenseMs ?? 2000;
    const timer = setTimeout(() => setRevealStep({ id: item.id, step: 2 }), suspenseMs);
    return () => clearTimeout(timer);
  }, [isRevealed, item.id, settings.revealSuspenseMs]);

  return (
    <div className="modal-overlay">
      <div className="modal-dialog" style={{ maxWidth: 'var(--modal-max-lg)', textAlign: 'center' }}>
        <div className="dialogue-nameplate" style={{ fontSize: '1.1rem', padding: '8px 24px', marginBottom: 'var(--space-5)' }}>
          <span>Kuis Penonton</span>
          <span style={{ opacity: 0.4 }}>•</span>
          <span style={{ color: 'var(--color-accent-rose)' }}>#{item.number}</span>
        </div>

        <div className="dialogue-textbox" style={{ minHeight: '180px', padding: 'var(--space-7)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-6)', marginBottom: 0 }}>
          {settings.showMascotStage !== false && (
            <Mascot variant="compact" size={120} />
          )}
          <div style={{ flex: 1, textAlign: 'center' }}>
            {!isRevealed ? (
              <div>
                <div style={{ display: 'inline-flex', marginBottom: '12px' }}>
                  <Disc3 size={44} color="var(--color-accent-rose)" className="animate-spin" />
                </div>
                <div className="dialogue-text" style={{ fontSize: '1.8rem' }}>
                  Jawabannya apa ya?
                </div>
              </div>
            ) : !showingAnswer ? (
              <div className="dialogue-text" style={{ fontSize: '1.75rem', animation: 'softFadeSlide 0.2s ease-out' }}>
                Jawaban yang benar adalah....
              </div>
            ) : (
              <div className="revealed-answer-box" style={{ padding: 'var(--space-5)', marginBottom: 0 }}>
                {revealVideoUrl && (
                  <video
                    src={revealVideoUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    style={{
                      width: '100%',
                      maxHeight: '220px',
                      borderRadius: '10px',
                      marginBottom: '12px',
                      background: '#1E1815',
                      objectFit: 'contain'
                    }}
                  />
                )}
                <AnswerDisplay
                  animeTitle={item.animeTitle}
                  title={item.title}
                  artist={item.artist}
                  variant="stage"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
