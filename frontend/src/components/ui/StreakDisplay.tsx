import React, { useEffect, useRef } from 'react';

interface StreakDisplayProps {
  streak: number;
  maxStreak: number;
  multiplier: number;
}

export const StreakDisplay = React.memo(({ streak, maxStreak, multiplier }: StreakDisplayProps) => {
  const prevStreakRef = useRef(streak);
  const flashRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (streak > prevStreakRef.current && flashRef.current) {
      flashRef.current.style.animation = 'none';
      void flashRef.current.offsetWidth;
      flashRef.current.style.animation = 'pulse-glow 0.5s ease';
    }
    prevStreakRef.current = streak;
  }, [streak]);

  const flames = streak >= 10 ? 3 : streak >= 5 ? 2 : streak >= 2 ? 1 : 0;

  return (
    <div ref={flashRef} style={{
      display: 'flex',
      alignItems: 'center',
      gap: 'var(--sp-3)',
      padding: 'var(--sp-3) var(--sp-5)',
      background: streak > 0 ? 'rgba(255,184,0,0.08)' : 'var(--clr-surface)',
      border: `1px solid ${streak > 0 ? 'rgba(255,184,0,0.3)' : 'var(--clr-border)'}`,
      borderRadius: 'var(--radius-lg)',
      transition: 'all 0.3s ease',
    }}>
      <div style={{ position: 'relative' }}>
        <span style={{ fontSize: 28 }}>
          {flames >= 3 ? '🔥🔥🔥' : flames === 2 ? '🔥🔥' : flames === 1 ? '🔥' : '❄️'}
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--fs-2xl)',
            fontWeight: 800,
            color: streak > 0 ? 'var(--clr-warn)' : 'var(--clr-text-3)',
            lineHeight: 1,
            transition: 'all 0.3s ease',
          }}>
            {streak}
          </span>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-2)', fontFamily: 'var(--font-mono)' }}>
            streak
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {multiplier > 1 && (
            <span style={{
              fontSize: 'var(--fs-xs)',
              fontFamily: 'var(--font-mono)',
              color: 'var(--clr-warn)',
              fontWeight: 700,
              background: 'rgba(255,184,0,0.15)',
              padding: '1px 6px',
              borderRadius: 4,
            }}>
              ×{multiplier}
            </span>
          )}
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-3)', fontFamily: 'var(--font-mono)' }}>
            best: {maxStreak}
          </span>
        </div>
      </div>
    </div>
  );
});
StreakDisplay.displayName = 'StreakDisplay';
