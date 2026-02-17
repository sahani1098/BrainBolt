import React, { useEffect, useRef, useState } from 'react';

interface ScoreDisplayProps {
  score: number;
  delta?: number | null;
  rank?: number | null;
  label?: string;
}

export const ScoreDisplay = React.memo(({ score, delta, rank, label = 'SCORE' }: ScoreDisplayProps) => {
  const [displayScore, setDisplayScore] = useState(score);
  const [showDelta, setShowDelta] = useState(false);
  const animRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (score !== displayScore) {
      let start = displayScore;
      const end = score;
      const diff = end - start;
      const duration = 500;
      const steps = 20;
      const stepTime = duration / steps;
      let step = 0;
      const timer = setInterval(() => {
        step++;
        setDisplayScore(Math.round(start + (diff * step) / steps));
        if (step >= steps) {
          clearInterval(timer);
          setDisplayScore(end);
        }
      }, stepTime);
      return () => clearInterval(timer);
    }
  }, [score]);

  useEffect(() => {
    if (delta && delta > 0) {
      setShowDelta(true);
      animRef.current = setTimeout(() => setShowDelta(false), 1500);
      return () => { if (animRef.current) clearTimeout(animRef.current); };
    }
  }, [delta]);

  return (
    <div style={{ position: 'relative', textAlign: 'center' }}>
      <div style={{
        padding: 'var(--sp-4) var(--sp-6)',
        background: 'var(--clr-surface)',
        border: '1px solid var(--clr-border)',
        borderRadius: 'var(--radius-lg)',
        minWidth: 140,
      }}>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--fs-3xl)',
          fontWeight: 800,
          color: 'var(--clr-accent)',
          lineHeight: 1,
          textShadow: '0 0 20px rgba(0,229,255,0.4)',
        }}>
          {displayScore.toLocaleString()}
        </div>
        <div style={{
          fontSize: 'var(--fs-xs)',
          color: 'var(--clr-text-2)',
          letterSpacing: '0.1em',
          fontFamily: 'var(--font-mono)',
          marginTop: 4,
        }}>
          {label}
          {rank && (
            <span style={{ marginLeft: 8, color: 'var(--clr-warn)' }}>
              #{rank}
            </span>
          )}
        </div>
      </div>
      {showDelta && delta && delta > 0 && (
        <div style={{
          position: 'absolute',
          top: -28,
          right: 8,
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--fs-md)',
          fontWeight: 800,
          color: 'var(--clr-correct)',
          animation: 'slide-up 0.4s ease forwards',
          pointerEvents: 'none',
        }}>
          +{delta}
        </div>
      )}
    </div>
  );
});
ScoreDisplay.displayName = 'ScoreDisplay';
