import React, { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'correct' | 'wrong';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = React.memo(({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  children,
  disabled,
  style,
  ...props
}: ButtonProps) => {
  const base: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    letterSpacing: '-0.01em',
    border: 'none',
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    transition: 'all 200ms ease',
    outline: 'none',
    position: 'relative',
    overflow: 'hidden',
    width: fullWidth ? '100%' : undefined,
    opacity: disabled || loading ? 0.5 : 1,
  };

  const sizes: Record<Size, React.CSSProperties> = {
    sm: { fontSize: 'var(--fs-sm)', padding: '8px 16px', borderRadius: 'var(--radius-md)' },
    md: { fontSize: 'var(--fs-base)', padding: '12px 24px', borderRadius: 'var(--radius-md)' },
    lg: { fontSize: 'var(--fs-lg)', padding: '16px 32px', borderRadius: 'var(--radius-lg)' },
  };

  const variants: Record<Variant, React.CSSProperties> = {
    primary: {
      background: 'var(--clr-accent)',
      color: '#000',
      boxShadow: '0 0 24px rgba(0,229,255,0.3)',
    },
    secondary: {
      background: 'var(--clr-surface)',
      color: 'var(--clr-text)',
      border: '1px solid var(--clr-border)',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--clr-text-2)',
      border: '1px solid var(--clr-border)',
    },
    danger: {
      background: 'var(--clr-wrong)',
      color: '#fff',
    },
    correct: {
      background: 'var(--clr-correct)',
      color: '#000',
      boxShadow: '0 0 24px rgba(0,255,135,0.35)',
    },
    wrong: {
      background: 'var(--clr-wrong)',
      color: '#fff',
      boxShadow: '0 0 24px rgba(255,51,102,0.35)',
    },
  };

  return (
    <button
      disabled={disabled || loading}
      style={{ ...base, ...sizes[size], ...variants[variant], ...style }}
      {...props}
    >
      {loading ? (
        <span style={{
          width: 16, height: 16,
          border: '2px solid currentColor',
          borderTopColor: 'transparent',
          borderRadius: '50%',
          display: 'inline-block',
          animation: 'spin 0.7s linear infinite',
        }} />
      ) : children}
    </button>
  );
});
Button.displayName = 'Button';
