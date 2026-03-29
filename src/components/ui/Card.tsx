import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  inverse?: boolean;
  onClick?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  highlighted?: boolean;   // left accent border
  noBorder?: boolean;
}

const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  children,
  className = '',
  inverse = false,
  onClick,
  padding = 'md',
  highlighted = false,
  noBorder = false,
}: CardProps) {
  return (
    <div
      className={[
        'rounded-2xl transition-all duration-150',
        inverse
          ? 'bg-surface-inverse text-background'
          : 'bg-card text-card-foreground',
        !noBorder && !inverse ? 'border border-border' : '',
        highlighted ? 'border-l-4 border-l-primary' : '',
        paddingClasses[padding],
        onClick ? 'cursor-pointer hover:shadow-md active:scale-[0.99]' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ boxShadow: 'var(--shadow-card)' }}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export function CardHeader({ title, subtitle, action, icon }: CardHeaderProps) {
  return (
    <div className="flex items-start justify-between mb-4">
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 text-primary">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="font-semibold text-sm text-foreground leading-tight">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0 ml-3">{action}</div>}
    </div>
  );
}

interface CardDividerProps {
  className?: string;
}

export function CardDivider({ className = '' }: CardDividerProps) {
  return <div className={`border-t border-border my-4 ${className}`} />;
}
