import React from 'react';

interface DifficultyBarProps {
  difficulty: number;
  max?: number;
  showLabel?: boolean;
}

const DIFFICULTY_LABELS = ['', 'Novice', 'Easy', 'Basic', 'Moderate', 'Intermediate',
  'Advanced', 'Expert', 'Master', 'Elite', 'Legendary'];

const DIFFICULTY_COLORS = [
  '', '#00FF87', '#2EFF6A', '#8BFF2E', '#FFD700', '#FFB800',
  '#FF8C00', '#FF5500', '#FF2222', '#CC00FF', '#00E5FF'
];

export const DifficultyBar = React.memo(({ difficulty, max = 10, showLabel = true }: DifficultyBarProps) => {
  const pct = (difficulty / max) * 100;
  const color = DIFFICULTY_COLORS[Math.min(difficulty, 10)] || '#00E5FF';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-2)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'var(--font-mono)' }}>
            Difficulty
          </span>
          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color, fontFamily: 'var(--font-mono)' }}>
            {difficulty}/{max} · {DIFFICULTY_LABELS[difficulty] || ''}
          </span>
        </div>
      )}
      <div style={{
        height: 6,
        background: 'var(--clr-bg-3)',
        borderRadius: 'var(--radius-full)',
        overflow: 'hidden',
        position: 'relative',
      }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: color,
          borderRadius: 'var(--radius-full)',
          transition: 'width 0.5s cubic-bezier(0.4,0,0.2,1)',
          boxShadow: `0 0 10px ${color}66`,
        }} />
      </div>
      <div style={{ display: 'flex', gap: 3 }}>
        {Array.from({ length: max }, (_, i) => (
          <div key={i} style={{
            flex: 1,
            height: 4,
            borderRadius: 2,
            background: i < difficulty ? color : 'var(--clr-bg-3)',
            transition: 'background 0.3s ease',
            opacity: i < difficulty ? 1 : 0.4,
          }} />
        ))}
      </div>
    </div>
  );
});
DifficultyBar.displayName = 'DifficultyBar';
