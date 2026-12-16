import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { Button } from '../ui';
import {
  X,
  Undo2,
  CheckCircle2,
  XCircle,
  Eye
} from 'lucide-react';
import { Mascot } from '../common/Mascot';
import { ConfirmationDialog } from './ConfirmationDialog';
import { QuestionAudioPanel } from './QuestionAudioPanel';

export const HostQuestionModal: React.FC = () => {
  const {
    settings,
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
  const currentQuestionScore = scoreHistory[0]?.questionId === activeQuestion?.question.id
    ? scoreHistory[0]
    : null;

  // Escape closes the active question; Space is handled by the audio panel.
  useEffect(() => {
    if (!activeQuestion) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setConfirmClose(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeQuestion]);

  if (!activeQuestion) return null;

  const { question, categoryName, isRevealed } = activeQuestion;

  return (
    <div className="modal-overlay">
      <div className="vn-modal-dialogue">
        {/* Close Button Top-Right */}
        <Button
          variant="secondary"
          isIconOnly
          size="sm"
          className="vn-modal-close-btn"
          onClick={() => setConfirmClose(true)}
          title="Tutup (Batal / Salah Klik)"
          aria-label="Tutup"
          icon={<X size={16} />}
        />

        {/* Nameplate */}
        <div className="dialogue-nameplate">
          <span>{categoryName}</span>
          <span style={{ opacity: 0.35 }}>•</span>
          <span style={{ color: 'var(--color-accent-rose)', fontWeight: 800 }}>{question.points} PTS</span>
        </div>

        <QuestionAudioPanel
          activeQuestion={activeQuestion}
          timerRemaining={timerRemaining}
          isTimerRunning={isTimerRunning}
          startTimer={startTimer}
          pauseTimer={pauseTimer}
          resetTimer={resetTimer}
        />

        {/* Answer Preview (Operator-only until revealed) */}
        <div
          className="revealed-answer-box"
          title={isRevealed ? 'Sudah tampil di Stage' : 'Cuma tampil di operator sampai di-reveal ke Stage'}
          style={{
            marginBottom: '16px',
            borderStyle: isRevealed ? 'solid' : 'dashed'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#1B6342', marginBottom: '4px' }}>
                {isRevealed ? 'Revealed on Stage' : 'Answer'}
              </div>
              <div className="revealed-title">{question.title}</div>
              <div className="revealed-artist">{question.artist}</div>
              {question.trivia && (
                <p style={{ marginTop: '6px', fontSize: '0.86rem', color: '#2F7C58', fontStyle: 'italic' }}>
                  {question.trivia}
                </p>
              )}
            </div>

            {settings.showMascotModal !== false && (
              <Mascot variant="compact" size={78} />
            )}
          </div>
        </div>

        {/* Stage Feedback Status (if triggered) */}
        {stageReaction && (
          <div style={{ textAlign: 'center' }}>
            <div className={`stage-reaction-banner ${stageReaction.type}`} style={{ fontSize: '0.9rem', padding: '6px 14px' }}>
              {stageReaction.type === 'correct' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              <span>
                {stageReaction.type === 'correct'
                  ? `Stage: BENAR (${stageReaction.teamName} +${stageReaction.points})`
                  : `Stage: SALAH${stageReaction.teamName ? ` (${stageReaction.teamName})` : ''}`}
              </span>
            </div>
          </div>
        )}

        {/* Interactive Operator Controls */}
        {!isRevealed ? (
          <div>
            <div
              title="Pilih tim yang menjawab"
              style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '12px' }}
            >
              <span style={{ width: '100%', color: 'var(--text-sub)', fontSize: '0.82rem', fontWeight: 600 }}>
                {selectedTeamId
                  ? `Tim dipilih: ${teams.find(team => team.id === selectedTeamId)?.name}. Klik lagi atau batalkan pilihan untuk mengganti.`
                  : 'Pilih tim yang menjawab sebelum memberi penilaian.'}
              </span>
              {teams.map(t => {
                const isSelected = selectedTeamId === t.id;
                return (
                  <Button
                    key={t.id}
                    variant={isSelected ? 'primary' : 'secondary'}
                    size="sm"
                    style={{
                      borderLeft: `4px solid ${t.color}`,
                      fontWeight: 700
                    }}
                    aria-pressed={isSelected}
                    onClick={() => setManualTeamId(current => current === t.id ? '' : t.id)}
                  >
                    {t.name}
                  </Button>
                );
              })}
              {selectedTeamId && (
                <Button variant="ghost" size="sm" onClick={() => setManualTeamId('')}>
                  Batal Pilih Tim
                </Button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
              <Button
                variant="success"
                size="lg"
                disabled={!selectedTeamId}
                onClick={() => {
                  const team = teams.find(t => t.id === selectedTeamId);
                  if (team) setPendingScoreAction({ type: 'correct', teamId: team.id, teamName: team.name });
                }}
                title="Tandai benar, tambah poin, dan tampilkan jawaban di Stage"
              >
                <CheckCircle2 size={18} />
                <span>Benar (+{question.points})</span>
              </Button>

              <Button
                variant="danger"
                size="lg"
                disabled={!selectedTeamId}
                onClick={() => {
                  const team = teams.find(t => t.id === selectedTeamId);
                  if (team) setPendingScoreAction({ type: 'wrong', teamId: team.id, teamName: team.name });
                }}
                title={settings.penaltyOnWrong ? 'Tandai salah, kurangi poin, dan reset bel' : 'Tandai salah dan reset bel'}
              >
                <XCircle size={18} />
                <span>
                  {settings.penaltyOnWrong ? `Salah (-${question.points})` : 'Salah'}
                </span>
              </Button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--color-divider)' }}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setManualTeamId('');
                  revealAnswer();
                }}
                title="Buka jawaban di Stage tanpa memberi poin"
              >
                <Eye size={14} />
                <span>Reveal</span>
              </Button>

              <button
                type="button"
                title="Tutup soal dan tandai sudah dimainkan tanpa poin"
                style={{ background: 'none', border: 'none', color: 'var(--text-sub)', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline' }}
                onClick={() => setConfirmSkip(true)}
              >
                Skip
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--color-divider)', flexWrap: 'wrap' }}>
            {currentQuestionScore ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPendingUndoEntryId(currentQuestionScore.id)}
                title="Batalkan penilaian soal ini dan buka kembali pemilihan tim"
              >
                <Undo2 size={13} />
                <span>Undo & Koreksi</span>
              </Button>
            ) : <div />}

            <Button
              variant="rose"
              size="md"
              style={{ padding: '10px 24px' }}
              onClick={() => setConfirmSkip(true)}
            >
              Done
            </Button>
          </div>
        )}
      </div>
      <ConfirmationDialog
        open={!!pendingScoreAction}
        title={pendingScoreAction?.type === 'correct' ? 'Konfirmasi jawaban benar?' : 'Konfirmasi jawaban salah?'}
        description={
          pendingScoreAction
            ? pendingScoreAction.type === 'correct'
              ? `${pendingScoreAction.teamName} akan mendapat +${question.points} poin. Jawaban juga akan ditampilkan di Stage.`
              : settings.penaltyOnWrong
                ? `${pendingScoreAction.teamName} akan dikurangi ${question.points} poin.`
                : `${pendingScoreAction.teamName} tidak akan mendapat atau kehilangan poin.`
            : ''
        }
        confirmLabel={pendingScoreAction?.type === 'correct' ? 'Konfirmasi Benar' : 'Konfirmasi Salah'}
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
        open={pendingUndoEntryId !== null}
        title="Koreksi penilaian?"
        description={
          currentQuestionScore
            ? `Skor ${currentQuestionScore.teamName} akan dikembalikan sebesar ${Math.abs(currentQuestionScore.delta)} poin dan jawaban kembali disembunyikan dari Stage.`
            : 'Penilaian terakhir untuk soal ini tidak lagi tersedia.'
        }
        confirmLabel="Undo & Koreksi"
        onCancel={() => setPendingUndoEntryId(null)}
        onConfirm={() => {
          if (pendingUndoEntryId) undoLastScore(pendingUndoEntryId);
          setManualTeamId('');
          setPendingUndoEntryId(null);
        }}
      />
      <ConfirmationDialog
        open={confirmSkip}
        title="Selesaikan soal ini?"
        description="Soal akan ditandai selesai. Poin tidak akan ditambahkan atau dikurangi."
        confirmLabel="Selesaikan"
        onCancel={() => setConfirmSkip(false)}
        onConfirm={() => {
          setConfirmSkip(false);
          closeQuestion(true);
        }}
      />
      <ConfirmationDialog
        open={confirmClose}
        title="Tutup soal?"
        description="Soal akan ditutup sebagai belum dimainkan. Skor tidak akan berubah."
        confirmLabel="Tutup Soal"
        onCancel={() => setConfirmClose(false)}
        onConfirm={() => {
          setConfirmClose(false);
          closeQuestion(false);
        }}
      />
    </div>
  );
};
