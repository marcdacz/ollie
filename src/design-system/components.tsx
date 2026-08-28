import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  size?: 'default' | 'compact' | 'icon';
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
};

export function Button({ children, className = '', disabled, loading = false, size = 'default', variant = 'primary', ...props }: ButtonProps) {
  return (
    <button
      {...props}
      aria-busy={loading || undefined}
      className={`ollie-button ollie-button--${variant} ollie-button--${size} ${className}`.trim()}
      disabled={disabled || loading}
      type={props.type ?? 'button'}
    >
      {loading ? 'Working…' : children}
    </button>
  );
}

export type IconButtonProps = Omit<ButtonProps, 'children' | 'size'> & { children: ReactNode };

/** A labelled, square control for a single icon action. */
export function IconButton({ children, ...props }: IconButtonProps) {
  return <Button {...props} size="icon">{children}</Button>;
}

export function StatusMessage({ children, className = '', tone = 'success', ...props }: HTMLAttributes<HTMLParagraphElement> & { children: ReactNode; tone?: 'success' | 'warning' | 'danger' }) {
  return <p {...props} className={`ollie-status-message ollie-status-message--${tone} ${className}`.trim()} role={tone === 'danger' ? 'alert' : 'status'}>{children}</p>;
}
