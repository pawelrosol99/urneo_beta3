import React from 'react';

type BadgeVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'gray'
  | 'success'
  | 'green'       // alias success
  | 'warning'
  | 'orange'      // alias warning
  | 'info'
  | 'destructive'
  | 'red';        // alias destructive

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  default:     'bg-muted text-muted-foreground',
  primary:     'bg-primary/15 text-primary',
  secondary:   'bg-secondary text-secondary-foreground',
  gray:        'bg-muted text-muted-foreground',
  success:     'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',
  green:       'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',
  warning:     'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  orange:      'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  info:        'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
  destructive: 'bg-destructive/10 text-destructive',
  red:         'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
};

const dotClasses: Record<BadgeVariant, string> = {
  default:     'bg-muted-foreground',
  primary:     'bg-primary',
  secondary:   'bg-secondary-foreground',
  gray:        'bg-muted-foreground',
  success:     'bg-green-600 dark:bg-green-400',
  green:       'bg-green-600 dark:bg-green-400',
  warning:     'bg-amber-600 dark:bg-amber-400',
  orange:      'bg-amber-600 dark:bg-amber-400',
  info:        'bg-blue-600 dark:bg-blue-400',
  destructive: 'bg-destructive',
  red:         'bg-red-600 dark:bg-red-400',
};

export function Badge({ children, variant = 'default', className = '', dot = false }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      ].join(' ')}
    >
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full ${dotClasses[variant]} shrink-0`} />
      )}
      {children}
    </span>
  );
}

/* ── Order Status Badge ── */
const ORDER_STATUS_MAP: Record<string, { label: string; variant: BadgeVariant; dot: boolean }> = {
  WAITING:        { label: 'Oczekujące',  variant: 'warning',     dot: true },
  IN_PREPARATION: { label: 'Potwierdzone', variant: 'info',       dot: true },
  SENT:           { label: 'Wysłane',     variant: 'primary',     dot: true },
  RECEIVED:       { label: 'Odebrane',   variant: 'success',      dot: true },
  CANCELLED:      { label: 'Anulowane',  variant: 'destructive',  dot: false },
};

interface OrderStatusBadgeProps {
  status: string;
  className?: string;
}

export function OrderStatusBadge({ status, className = '' }: OrderStatusBadgeProps) {
  const cfg = ORDER_STATUS_MAP[status] ?? { label: status, variant: 'default' as BadgeVariant, dot: false };
  return (
    <Badge variant={cfg.variant} dot={cfg.dot} className={className}>
      {cfg.label}
    </Badge>
  );
}
