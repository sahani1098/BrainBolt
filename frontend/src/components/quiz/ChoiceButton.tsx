import React from 'react';

interface ChoiceButtonProps {
  label: string;
  text: string;
  selected: boolean;
  correct: boolean | null;
  disabled: boolean;
  onClick: () => void;
}

export const ChoiceButton = React.memo(({
  label, text, selected, correct, disabled, onClick
}: ChoiceButtonProps) => {
  const isRevealed = correct !== null;
  const isCorrect = isRevealed && correct;
  const isWrong = isRevealed && selected && !correct;

  let bg = 'var(--clr-surface)';
  let border = 'var(--clr-border)';
  let color = 'var(--clr-text)';
  let shadow = 'none';

  if (!isRevealed && selected) {
    bg = 'rgba(0,229,255,0.12)';
    border = 'var(--clr-accent)';
    color = 'var(--clr-accent)';
  } else if (isCorrect) {
    bg = 'rgba(0,255,135,0.12)';
    border = 'var(--clr-correct)';
    color = 'var(--clr-correct)';
    shadow = '0 0 20px rgba(0,255,135,0.25)';
  } else if (isWrong) {
    bg = 'rgba(255,51,102,0.12)';
    border = 'var(--clr-wrong)';
    color = 'var(--clr-wrong)';
    shadow = '0 0 20px rgba(255,51,102,0.25)';
  } else if (isRevealed && !selected) {
    bg = 'var(--clr-bg-2)';
    border = 'var(--clr-bg-3)';
    color = 'var(--clr-text-3)';
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--sp-4)',
        width: '100%',
        padding: 'var(--sp-4) var(--sp-5)',
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 'var(--radius-lg)',
        color,
        cursor: disabled ? 'default' : 'pointer',
        transition: 'all 200ms ease',
        textAlign: 'left',
        boxShadow: shadow,
        animation: isWrong ? 'shake 0.4s ease' : undefined,
      }}
      onMouseEnter={e => {
        if (!disabled && !selected) {
          (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,229,255,0.06)';
          (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(0,229,255,0.4)';
        }
      }}
      onMouseLeave={e => {
        if (!disabled && !selected) {
          (e.currentTarget as HTMLButtonElement).style.background = 'var(--clr-surface)';
          (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--clr-border)';
        }
      }}
    >
      {/* Label bubble */}
      <span style={{
        flexShrink: 0,
        width: 32,
        height: 32,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: isCorrect ? 'var(--clr-correct)' : isWrong ? 'var(--clr-wrong)' : 'var(--clr-bg-3)',
        color: (isCorrect || isWrong) ? '#000' : 'var(--clr-text)',
        borderRadius: 'var(--radius-md)',
        fontSize: 'var(--fs-sm)',
        fontFamily: 'var(--font-mono)',
        fontWeight: 700,
        transition: 'all 200ms ease',
      }}>
        {isCorrect ? '✓' : isWrong ? '✗' : label}
      </span>
      {/* Answer text */}
      <span style={{
        fontSize: 'var(--fs-md)',
        fontFamily: 'var(--font-display)',
        fontWeight: 500,
        lineHeight: 1.4,
      }}>
        {text}
      </span>
    </button>
  );
});
ChoiceButton.displayName = 'ChoiceButton';
