import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'accent' | 'success' | 'danger' | 'warn' | 'neutral' | 'purple';
  size?: 'sm' | 'md';
}

export const Badge = React.memo(({ children, variant = 'accent', size = 'md' }: BadgeProps) => {
  const colors = {
    accent:  { bg: 'rgba(0,229,255,0.12)', color: 'var(--clr-accent)', border: 'rgba(0,229,255,0.3)' },
    success: { bg: 'rgba(0,255,135,0.12)', color: 'var(--clr-correct)', border: 'rgba(0,255,135,0.3)' },
    danger:  { bg: 'rgba(255,51,102,0.12)', color: 'var(--clr-wrong)', border: 'rgba(255,51,102,0.3)' },
    warn:    { bg: 'rgba(255,184,0,0.12)', color: 'var(--clr-warn)', border: 'rgba(255,184,0,0.3)' },
    neutral: { bg: 'rgba(136,153,176,0.12)', color: 'var(--clr-text-2)', border: 'rgba(136,153,176,0.3)' },
    purple:  { bg: 'rgba(124,58,237,0.12)', color: '#A78BFA', border: 'rgba(124,58,237,0.3)' },
  };
  const c = colors[variant];

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      padding: size === 'sm' ? '2px 8px' : '4px 12px',
      borderRadius: 'var(--radius-full)',
      fontSize: size === 'sm' ? 'var(--fs-xs)' : 'var(--fs-sm)',
      fontFamily: 'var(--font-mono)',
      fontWeight: 600,
      background: c.bg,
      color: c.color,
      border: `1px solid ${c.border}`,
      letterSpacing: '0.02em',
    }}>
      {children}
    </span>
  );
});
Badge.displayName = 'Badge';


interface StatChipProps {
  label: string;
  value: string | number;
  icon?: string;
  highlight?: boolean;
  color?: string;
}

export const StatChip = React.memo(({ label, value, icon, highlight, color }: StatChipProps) => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    padding: 'var(--sp-4) var(--sp-5)',
    background: highlight ? 'rgba(0,229,255,0.08)' : 'var(--clr-surface)',
    border: `1px solid ${highlight ? 'rgba(0,229,255,0.3)' : 'var(--clr-border)'}`,
    borderRadius: 'var(--radius-lg)',
    minWidth: 90,
  }}>
    {icon && <span style={{ fontSize: 20 }}>{icon}</span>}
    <span style={{
      fontFamily: 'var(--font-mono)',
      fontSize: 'var(--fs-xl)',
      fontWeight: 700,
      color: color || (highlight ? 'var(--clr-accent)' : 'var(--clr-text)'),
      animation: 'number-count 0.3s ease',
    }}>
      {value}
    </span>
    <span style={{
      fontSize: 'var(--fs-xs)',
      color: 'var(--clr-text-2)',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      fontFamily: 'var(--font-mono)',
    }}>
      {label}
    </span>
  </div>
));
StatChip.displayName = 'StatChip';
