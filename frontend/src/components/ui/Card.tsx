import React, { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'accent' | 'correct' | 'wrong';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card = React.memo(({
  variant = 'default',
  padding = 'md',
  children,
  style,
  ...props
}: CardProps) => {
  const padMap = { none: 0, sm: 'var(--sp-4)', md: 'var(--sp-6)', lg: 'var(--sp-8)' };

  const variantStyles: Record<string, React.CSSProperties> = {
    default: {
      background: 'var(--clr-surface)',
      border: '1px solid var(--clr-border)',
    },
    elevated: {
      background: 'var(--clr-bg-2)',
      border: '1px solid var(--clr-border)',
      boxShadow: 'var(--shadow-lg)',
    },
    accent: {
      background: 'var(--clr-surface)',
      border: '1px solid var(--clr-accent)',
      boxShadow: 'var(--shadow-accent)',
    },
    correct: {
      background: 'rgba(0,255,135,0.08)',
      border: '1px solid var(--clr-correct)',
      boxShadow: 'var(--shadow-correct)',
    },
    wrong: {
      background: 'rgba(255,51,102,0.08)',
      border: '1px solid var(--clr-wrong)',
      boxShadow: 'var(--shadow-wrong)',
    },
  };

  return (
    <div
      style={{
        borderRadius: 'var(--radius-lg)',
        padding: padMap[padding],
        transition: 'all var(--t-base)',
        ...variantStyles[variant],
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
});
Card.displayName = 'Card';
