'use client';

import { Suspense, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

function MainContentEnterInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  /* Key = pathname only. Including ?tab= forced a full remount of all children on every tab
     switch (re-running data effects, re-parsing every tab’s JS) — major latency (hundreds of ms). */
  return (
    <div key={pathname} className="urneo-page-enter min-h-0">
      {children}
    </div>
  );
}

/** Re-mounts on route changes; query (?tab=) updates inside the page without remounting the tree. */
export function MainContentEnter({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-0">{children}</div>}>
      <MainContentEnterInner>{children}</MainContentEnterInner>
    </Suspense>
  );
}
