'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface CollapsibleProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export function Collapsible({ trigger, children, defaultOpen = false, open: controlledOpen, onOpenChange, className = '' }: CollapsibleProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled && onOpenChange
    ? (v: boolean | ((prev: boolean) => boolean)) => onOpenChange(typeof v === 'function' ? v(open) : v)
    : setInternalOpen;

  return (
    <div
      className={['rounded-2xl border border-border bg-card overflow-hidden', className].join(' ')}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      <div
        role="button"
        tabIndex={0}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/40 transition-colors text-left cursor-pointer select-none"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); } }}
      >
        <div className="flex-1 min-w-0">{trigger}</div>
        <ChevronDown
          className={['w-4 h-4 text-muted-foreground transition-transform duration-200 shrink-0 ml-3', open ? 'rotate-180' : ''].join(' ')}
        />
      </div>
      {open && (
        <div className="px-5 pb-5 border-t border-border">
          {children}
        </div>
      )}
    </div>
  );
}

