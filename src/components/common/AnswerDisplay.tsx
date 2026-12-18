import React from 'react';

interface AnswerDisplayProps {
  animeTitle?: string;
  title: string;
  artist: string;
  trivia?: string;
  variant?: 'operator' | 'stage';
}

export const AnswerDisplay: React.FC<AnswerDisplayProps> = ({
  animeTitle,
  title,
  artist,
  trivia,
  variant = 'operator'
}) => {
  const isStage = variant === 'stage';

  if (animeTitle) {
    return (
      <>
        <div
          className="revealed-title"
          style={{ fontSize: isStage ? '2.2rem' : '1.35rem' }}
        >
          {animeTitle}
        </div>
        <div
          className="revealed-artist"
          style={{
            fontSize: isStage ? '1.35rem' : '1rem',
            fontWeight: 700,
            marginTop: isStage ? '6px' : '2px'
          }}
        >
          {title} — {artist}
        </div>
        {trivia && (
          <p style={{ marginTop: '6px', fontSize: '0.85rem', color: '#2F7C58', fontStyle: 'italic' }}>
            {trivia}
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <div
        className="revealed-title"
        style={{ fontSize: isStage ? '2.2rem' : '1.35rem' }}
      >
        {title}
      </div>
      <div
        className="revealed-artist"
        style={{
          fontSize: isStage ? '1.5rem' : '0.98rem',
          ...(isStage ? { marginTop: '6px' } : {})
        }}
      >
        {artist}
      </div>
      {trivia && (
        <p style={{ marginTop: '6px', fontSize: '0.85rem', color: '#2F7C58', fontStyle: 'italic' }}>
          {trivia}
        </p>
      )}
    </>
  );
};
