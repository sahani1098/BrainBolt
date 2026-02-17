import React from 'react';
import { AnswerResult } from '@/types';

interface FeedbackOverlayProps {
  result: AnswerResult;
  onNext: () => void;
  loading: boolean;
}

export const FeedbackOverlay = React.memo(({ result, onNext, loading }: FeedbackOverlayProps) => {
  const { correct, scoreDelta, newStreak, streakMultiplier, newDifficulty, correctAnswer } = result;

  return (
    <div style={{
      marginTop: 'var(--sp-6)',
      padding: 'var(--sp-6)',
      background: correct ? 'rgba(0,255,135,0.06)' : 'rgba(255,51,102,0.06)',
      border: `1px solid ${correct ? 'var(--clr-correct)' : 'var(--clr-wrong)'}`,
      borderRadius: 'var(--radius-xl)',
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--sp-4)',
      animation: 'bounce-in 0.4s cubic-bezier(0.34,1.56,0.64,1)',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
          <span style={{ fontSize: 32 }}>{correct ? '🎯' : '💥'}</span>
          <div>
            <div style={{
              fontSize: 'var(--fs-xl)',
              fontWeight: 800,
              color: correct ? 'var(--clr-correct)' : 'var(--clr-wrong)',
              lineHeight: 1,
            }}>
              {correct ? 'Correct!' : 'Wrong!'}
            </div>
            {!correct && (
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--clr-text-2)', marginTop: 2 }}>
                Answer: <span style={{ color: 'var(--clr-correct)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{correctAnswer}</span>
              </div>
            )}
          </div>
        </div>

        {/* Score delta */}
        {correct && scoreDelta > 0 && (
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--fs-2xl)',
            fontWeight: 800,
            color: 'var(--clr-accent)',
            textShadow: '0 0 16px rgba(0,229,255,0.5)',
          }}>
            +{scoreDelta}
          </div>
        )}
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
        {correct && newStreak > 0 && (
          <Pill icon="🔥" label={`Streak ${newStreak}`} color="var(--clr-warn)" />
        )}
        {streakMultiplier > 1 && correct && (
          <Pill icon="⚡" label={`×${streakMultiplier} multiplier`} color="var(--clr-accent)" />
        )}
        <Pill
          icon={correct ? '📈' : '📉'}
          label={`Difficulty → ${newDifficulty}`}
          color={correct ? 'var(--clr-correct)' : 'var(--clr-wrong)'}
        />
      </div>

      {/* Next button */}
      <button
        onClick={onNext}
        disabled={loading}
        style={{
          marginTop: 'var(--sp-2)',
          padding: 'var(--sp-4) var(--sp-8)',
          background: correct ? 'var(--clr-correct)' : 'var(--clr-accent)',
          border: 'none',
          borderRadius: 'var(--radius-md)',
          color: '#000',
          fontSize: 'var(--fs-base)',
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          cursor: loading ? 'wait' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          alignSelf: 'flex-start',
          transition: 'all 0.2s ease',
        }}
      >
        {loading ? (
          <span style={{ width: 16, height: 16, border: '2px solid #000', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
        ) : (
          <>Next Question →</>
        )}
      </button>
    </div>
  );
});
FeedbackOverlay.displayName = 'FeedbackOverlay';

function Pill({ icon, label, color }: { icon: string; label: string; color: string }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '4px 10px',
      background: `${color}18`,
      border: `1px solid ${color}44`,
      borderRadius: 'var(--radius-full)',
      fontSize: 'var(--fs-sm)',
      color,
      fontFamily: 'var(--font-mono)',
      fontWeight: 600,
    }}>
      {icon} {label}
    </span>
  );
}
