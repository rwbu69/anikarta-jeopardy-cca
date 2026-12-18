import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { Button, Tooltip } from '../ui';
import {
  X,
  Undo2,
  CheckCircle2,
  XCircle,
  Eye
} from 'lucide-react';
import { ConfirmationDialog } from './ConfirmationDialog';
import { QuestionMediaPlayer } from './QuestionMediaPlayer';
import { AnswerDisplay } from '../common/AnswerDisplay';

function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65 ? '#2D211B' : '#FFFFFF';
}

export const OperatorQuestionModal: React.FC = () => {
  const {
    settings,
    categories,
    playedCellIds,
    activeQuestion,
    stageReaction,
    revealAnswer,
    markAnswerCorrect,
    markAnswerWrong,
    closeQuestion,
    teams,
    undoLastScore,
    scoreHistory,
    timerRemaining,
    timerDuration,
    isTimerRunning,
    startTimer,
    pauseTimer,
    resetTimer,
  } = useGameStore();

  const [manualTeamId, setManualTeamId] = useState<string>('');
  const [pendingScoreAction, setPendingScoreAction] = useState<{ type: 'correct' | 'wrong'; teamId: string; teamName: string } | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [pendingUndoEntryId, setPendingUndoEntryId] = useState<string | null>(null);

  const selectedTeamId = teams.some(t => t.id === manualTeamId) ? manualTeamId : '';
  const pendingScore = activeQuestion?.pendingScores?.slice(-1)[0] ?? null;
  const currentQuestionScore = scoreHistory[0]?.questionId === activeQuestion?.question.id
    ? scoreHistory[0]
    : null;
  const activeUndoTarget = pendingScore
    ? { id: 'pending', teamName: pendingScore.teamName, delta: pendingScore.delta }
    : currentQuestionScore;

  const totalQuestions = categories.reduce((sum, cat) => sum + cat.questions.length, 0);
  const currentNumber = Math.min(totalQuestions, playedCellIds.length + 1);

  useEffect(() => {
    if (!activeQuestion) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setConfirmClose(true);
        return;
      }
      const num = parseInt(event.key, 10);
      if (!isNaN(num) && num >= 1 && num <= teams.length) {
        setManualTeamId(teams[num - 1].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeQuestion, teams]);

  if (!activeQuestion) return null;

  const { question, categoryName, isRevealed, isExpired } = activeQuestion;

  return (
    <div className="modal-overlay">
      <div className="op-modal-dialog">
        {/* Header: Category Pill + Counter (Left) & Points Badge + Close (Right) */}
        <div className="op-modal-header">
          <div className="op-header-left">
            <span className="op-category-pill">{categoryName}</span>
            {totalQuestions > 0 && (
              <span className="op-question-counter">
                {currentNumber} / {totalQuestions}
              </span>
            )}
          </div>
          <div className="op-header-right">
            <span className="op-points-badge">{question.points} PTS</span>
            <Tooltip content={isRevealed ? 'Tutup dan selesaikan soal (Esc)' : 'Tutup tanpa menandai selesai (Esc)'} position="bottom">
              <Button
                variant="secondary"
                isIconOnly
                size="sm"
                onClick={() => (isRevealed ? closeQuestion(true) : setConfirmClose(true))}
                aria-label="Tutup"
                icon={<X size={16} />}
                style={{ borderRadius: '10px' }}
              />
            </Tooltip>
          </div>
        </div>

        {/* Hero Stage Card (96px Countdown Ring + Separate Audio Play + Amber Error Strip) */}
        <QuestionMediaPlayer
          activeQuestion={activeQuestion}
          timerRemaining={timerRemaining}
          timerDuration={timerDuration}
          isTimerRunning={isTimerRunning}
          startTimer={startTimer}
          pauseTimer={pauseTimer}
          resetTimer={resetTimer}
        />

        {/* Quiet Solid Mint Answer Card */}
        <div className="op-answer-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px' }}>
            <span className="op-uppercase-label" style={{ color: '#276B4B' }}>
              Jawaban
            </span>
            <span
              className="op-uppercase-label"
              style={{
                padding: '2px 8px',
                borderRadius: '6px',
                background: isRevealed ? '#1B6342' : 'rgba(27, 99, 66, 0.1)',
                color: isRevealed ? '#FFFFFF' : '#276B4B'
              }}
            >
              {isRevealed ? 'Jawaban Terbuka' : 'Jawaban Belum Dibuka'}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12px' }}>
            <div style={{ minWidth: 0 }}>
              <AnswerDisplay
                animeTitle={question.animeTitle}
                title={question.title}
                artist={question.artist}
                trivia={question.trivia}
                variant="operator"
              />
            </div>
            {!isRevealed && (
              <Tooltip content={isExpired ? 'Tampilkan jawaban di Stage (0 poin)' : 'Aktif saat waktu habis (0s)'}>
                <Button
                  variant={isExpired ? 'rose' : 'secondary'}
                  size="sm"
                  disabled={!isExpired}
                  onClick={() => {
                    setManualTeamId('');
                    revealAnswer();
                  }}
                  style={{ borderRadius: '12px', flexShrink: 0 }}
                >
                  <Eye size={15} />
                  <span>Buka Jawaban</span>
                </Button>
              </Tooltip>
            )}
          </div>
        </div>

        {/* Stage Feedback Status (if triggered) */}
        {stageReaction && (
          <div style={{ textAlign: 'center', margin: '-8px 0' }}>
            <div className={`stage-reaction-banner ${stageReaction.type}`} style={{ fontSize: '0.88rem', padding: '6px 14px', marginBottom: 0 }}>
              {stageReaction.type === 'correct' ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
              <span>
                {stageReaction.type === 'correct'
                  ? `Stage: BENAR (${stageReaction.teamName} +${stageReaction.points})`
                  : `Stage: SALAH${stageReaction.teamName ? ` (${stageReaction.teamName})` : ''}`}
              </span>
            </div>
          </div>
        )}

        {/* Team Selector + Score Buttons */}
        {!isRevealed && (
          <div>
            <div
              className="op-team-grid"
              style={{ gridTemplateColumns: `repeat(${Math.min(teams.length, 3)}, minmax(0, 1fr))` }}
            >
              {teams.map((t, index) => {
                const isSelected = selectedTeamId === t.id;
                const contrastText = isSelected ? getContrastText(t.color) : 'var(--text-main)';
                return (
                  <button
                    key={t.id}
                    type="button"
                    className="op-team-tile"
                    aria-pressed={isSelected}
                    title={`Pilih ${t.name} (Tombol ${index + 1})`}
                    onClick={() => setManualTeamId(current => current === t.id ? '' : t.id)}
                    style={{
                      background: isSelected ? t.color : 'var(--bg-surface)',
                      borderColor: isSelected ? t.color : 'var(--border-pastel)',
                      color: contrastText
                    }}
                  >
                    {!isSelected && (
                      <span className="op-team-tile-accent" style={{ backgroundColor: t.color }} />
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, opacity: isSelected ? 0.85 : 0.6 }}>
                        [{index + 1}]
                      </span>
                      <span style={{ fontFamily: 'var(--font-heading)', fontSize: '0.95rem', fontWeight: 700 }}>
                        {t.score}
                      </span>
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {t.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="op-score-grid">
              <Button
                variant="success"
                size="lg"
                className="op-score-btn"
                disabled={!selectedTeamId || Boolean(isExpired)}
                onClick={() => {
                  const team = teams.find(t => t.id === selectedTeamId);
                  if (team) setPendingScoreAction({ type: 'correct', teamId: team.id, teamName: team.name });
                }}
              >
                <CheckCircle2 size={18} />
                <span>Benar (+{question.points})</span>
              </Button>

              <Button
                variant="danger"
                size="lg"
                className="op-score-btn"
                disabled={!selectedTeamId || Boolean(isExpired)}
                onClick={() => {
                  const team = teams.find(t => t.id === selectedTeamId);
                  if (team) setPendingScoreAction({ type: 'wrong', teamId: team.id, teamName: team.name });
                }}
              >
                <XCircle size={18} />
                <span>
                  {settings.penaltyOnWrong ? `Salah (-${question.points})` : 'Salah'}
                </span>
              </Button>
            </div>
          </div>
        )}

        {/* Footer: Skip (Left) & Buka Jawaban / Undo / Done (Right) */}
        <div className="op-modal-footer">
          {!isRevealed ? (
            <Tooltip content="Tutup dan tandai selesai tanpa memberi poin">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmSkip(true)}
                style={{ color: '#6B594F' }}
              >
                Skip
              </Button>
            </Tooltip>
          ) : (
            <div />
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {activeUndoTarget && (
              <Tooltip content="Batalkan skor yang baru diberikan">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPendingUndoEntryId(activeUndoTarget.id)}
                  style={{ borderRadius: '12px' }}
                >
                  <Undo2 size={14} />
                  <span>Undo</span>
                </Button>
              </Tooltip>
            )}

            {isRevealed && (
              <Button
                variant="rose"
                size="md"
                style={{ borderRadius: '16px', padding: '10px 22px' }}
                onClick={() => closeQuestion(true)}
              >
                Selesai
              </Button>
            )}
          </div>
        </div>
      </div>

      <ConfirmationDialog
        open={pendingScoreAction !== null}
        title={pendingScoreAction?.type === 'correct' ? 'Konfirmasi Jawaban Benar' : 'Konfirmasi Jawaban Salah'}
        description={pendingScoreAction?.type === 'correct'
          ? `Tambahkan +${question.points} poin ke ${pendingScoreAction.teamName} dan buka jawaban di Stage?`
          : settings.penaltyOnWrong
            ? `Tandai ${pendingScoreAction?.teamName} salah dan kurangi ${question.points} poin?`
            : `Tandai ${pendingScoreAction?.teamName} salah di Stage?`}
        confirmLabel={pendingScoreAction?.type === 'correct' ? `Benar (+${question.points})` : 'Tandai Salah'}
        destructive={pendingScoreAction?.type === 'wrong'}
        onCancel={() => setPendingScoreAction(null)}
        onConfirm={() => {
          if (!pendingScoreAction) return;
          if (pendingScoreAction.type === 'correct') {
            markAnswerCorrect(pendingScoreAction.teamId, question.points);
          } else {
            markAnswerWrong(pendingScoreAction.teamId, question.points);
          }
          setManualTeamId('');
          setPendingScoreAction(null);
        }}
      />

      <ConfirmationDialog
        open={confirmClose}
        title="Tutup Soal Ini?"
        description="Soal akan ditutup tanpa ditandai selesai, sehingga masih bisa dibuka lagi dari papan."
        confirmLabel="Tutup Soal"
        destructive={false}
        onCancel={() => setConfirmClose(false)}
        onConfirm={() => {
          setConfirmClose(false);
          closeQuestion(false);
        }}
      />

      <ConfirmationDialog
        open={confirmSkip}
        title="Lewati Soal Tanpa Poin?"
        description="Soal akan ditandai selesai dan tidak bisa dibuka lagi dari papan utama."
        confirmLabel="Lewati Soal"
        onCancel={() => setConfirmSkip(false)}
        onConfirm={() => {
          setConfirmSkip(false);
          closeQuestion(true);
        }}
      />

      <ConfirmationDialog
        open={pendingUndoEntryId !== null}
        title="Batalkan Skor Terakhir?"
        description={activeUndoTarget
          ? `Skor ${activeUndoTarget.teamName} akan dikembalikan (${activeUndoTarget.delta > 0 ? `-${activeUndoTarget.delta}` : `+${Math.abs(activeUndoTarget.delta)}`} poin) dan soal dibuka kembali.`
          : 'Skor terakhir akan dibatalkan.'}
        confirmLabel="Undo Skor"
        onCancel={() => setPendingUndoEntryId(null)}
        onConfirm={() => {
          if (pendingUndoEntryId) undoLastScore(pendingUndoEntryId);
          setPendingUndoEntryId(null);
        }}
      />
    </div>
  );
};
