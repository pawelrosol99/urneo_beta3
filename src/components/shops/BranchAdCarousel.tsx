'use client';

import { useEffect, useMemo, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import type { AdCarouselItem } from '@/modules/advertisements/advertisements.actions';

/** Ile kart na jeden „slajd” karuzeli (rotacja co INTERVAL_MS). */
const BATCH = 2;
/** Kilkanastu sekund na zestaw kart, potem kolejny slajd. */
const INTERVAL_MS = 14_000;

function formatPln(value: number | null) {
  if (value == null || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(value);
}

export function BranchAdCarousel({ items, loading }: { items: AdCarouselItem[]; loading?: boolean }) {
  const batches = useMemo(() => {
    if (items.length === 0) return [];
    const out: AdCarouselItem[][] = [];
    for (let i = 0; i < items.length; i += BATCH) {
      out.push(items.slice(i, i + BATCH));
    }
    return out;
  }, [items]);

  const [batchIndex, setBatchIndex] = useState(0);

  const displayBatchIndex =
    batches.length > 0 ? Math.min(batchIndex, batches.length - 1) : 0;

  useEffect(() => {
    if (batches.length <= 1) return;
    const id = window.setInterval(() => {
      setBatchIndex((i) => (i + 1) % batches.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [batches.length]);

  const slice = batches[displayBatchIndex] ?? [];

  return (
    <Card className="overflow-hidden border-border/70 bg-card/95 backdrop-blur-[2px]">
      <CardHeader
        title="Kampanie reklamowe"
        subtitle="Wszystkie aktywne kampanie z panelu superadmina — niezależnie od wybranego sklepu poniżej"
        icon={<Megaphone className="w-4 h-4" />}
      />

      {loading ? (
        <div className="animate-pulse flex gap-3 flex-wrap">
          {[1, 2].map((k) => (
            <div key={k} className="flex-1 min-w-[140px] max-w-[280px] h-[88px] rounded-lg bg-muted/80" />
          ))}
        </div>
      ) : batches.length === 0 ? (
        <p className="text-xs text-muted-foreground leading-relaxed">
          Brak aktywnych kampanii reklamowych. Superadministrator może dodać je w panelu kampanii.
        </p>
      ) : (
        <div className="space-y-3">
          {batches.length > 1 && (
            <div className="flex items-center justify-end gap-1.5" aria-hidden>
              {batches.map((_, i) => (
                <span
                  key={i}
                  className={[
                    'h-1 rounded-full transition-all duration-500',
                    i === displayBatchIndex ? 'w-5 bg-primary/70' : 'w-1.5 bg-muted-foreground/25',
                  ].join(' ')}
                />
              ))}
            </div>
          )}

          <div
            key={displayBatchIndex}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in duration-500"
          >
            {slice.map((item) => (
              <article
                key={`${item.product_id}-${item.shop_id}-${item.frequency}`}
                className="group flex gap-3 rounded-xl border border-border/50 bg-muted/20 p-3 transition-colors hover:bg-muted/35 hover:border-border"
              >
                <div className="w-[72px] h-[72px] shrink-0 rounded-lg overflow-hidden bg-muted/50 ring-1 ring-border/40">
                  {item.photo_url ? (
                    <img src={item.photo_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-muted-foreground/70 px-1 text-center">
                      —
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex flex-col justify-center gap-0.5 py-0.5">
                  <p className="text-[13px] font-medium text-foreground leading-snug line-clamp-2 tracking-tight">
                    {item.name}
                  </p>
                  <p className="text-sm font-semibold text-primary tabular-nums tracking-tight">
                    {formatPln(item.sale_price)}
                  </p>
                  {item.promo_description ? (
                    <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.promo_description}
                    </p>
                  ) : null}
                  <p className="text-[10px] text-muted-foreground/90 mt-0.5 truncate">
                    {item.shop_name} · {item.shop_number}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
