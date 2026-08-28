import type { ReactNode } from 'react';

interface PageHeaderProps {
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  description?: ReactNode;
  title?: ReactNode;
}

/**
 * Standard title row for configuration surfaces.
 *
 * Actions sit alongside the title, while supporting copy remains below it.
 */
export function PageHeader({ actions, children, className, description, title }: PageHeaderProps) {
  return (
    <header className={className ? `desktop-proposal__page-header ${className}` : 'desktop-proposal__page-header'}>
      <div className='desktop-proposal__page-heading'>
        {children}
        {title ? <h1>{title}</h1> : null}
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className='desktop-proposal__page-actions'>{actions}</div> : null}
    </header>
  );
}
