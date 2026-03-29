import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  /** Color accent class for icon background, e.g. 'bg-blue-500/10 text-blue-500' */
  iconColor?: string;
  change?: {
    value: number;   // e.g. 12 for +12%, -5 for -5%
    label?: string;  // e.g. 'od ostatniego miesiąca'
  };
  sub?: string;      // small label below value
  className?: string;
  onClick?: () => void;
}

export function StatCard({ label, value, icon, iconColor, change, sub, className = '', onClick }: StatCardProps) {
  const isPositive = change && change.value > 0;
  const isNegative = change && change.value < 0;

  return (
    <div
      className={[
        'bg-card border border-border/60 rounded-2xl p-5 flex items-start gap-4 transition-all duration-300 shadow-card hover:shadow-md hover:border-border',
        className,
      ].join(' ')}
      onClick={onClick}
    >
      {/* Icon */}
      <div
        className={[
          'w-11 h-11 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
          iconColor ?? 'bg-primary/10 text-primary',
        ].join(' ')}
      >
        {icon}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground mb-1 leading-tight">{label}</p>
        <p className="text-2xl font-bold text-foreground leading-none tracking-tight">{value}</p>
        {sub && (
          <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
        )}
        {change && (
          <div className={[
            'flex items-center gap-1 mt-1.5 text-xs font-medium',
            isPositive ? 'text-green-600 dark:text-green-400' : '',
            isNegative ? 'text-destructive' : '',
            !isPositive && !isNegative ? 'text-muted-foreground' : '',
          ].join(' ')}>
            {isPositive && (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M6 2L10 7H2L6 2Z" fill="currentColor" />
              </svg>
            )}
            {isNegative && (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M6 10L2 5H10L6 10Z" fill="currentColor" />
              </svg>
            )}
            <span>{Math.abs(change.value)}%</span>
            {change.label && <span className="text-muted-foreground font-normal">{change.label}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
