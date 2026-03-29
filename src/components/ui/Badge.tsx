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
  style?: React.CSSProperties;
}

const variantClasses: Record<BadgeVariant, string> = {
  default:     'bg-muted/50 text-muted-foreground border border-border/40',
  primary:     'bg-primary/10 text-primary border border-primary/20',
  secondary:   'bg-secondary text-secondary-foreground border border-border/40',
  gray:        'bg-muted/50 text-muted-foreground border border-border/40',
  success:     'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20',
  green:       'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20',
  warning:     'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
  orange:      'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
  info:        'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20',
  destructive: 'bg-destructive/10 text-destructive border border-destructive/20',
  red:         'bg-destructive/10 text-destructive border border-destructive/20',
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

export function Badge({ children, variant = 'default', className = '', dot = false, style }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      ].join(' ')}
      style={style}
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
