'use client';

import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, Lock } from 'lucide-react';
import Link from 'next/link';

export function SubscriptionGuardClient({
  isBlocked,
  children,
}: {
  isBlocked: boolean;
  children: React.ReactNode;
}) {
  const [showModal, setShowModal] = useState(isBlocked);

  // If status changes on client side (e.g. after payment), we might want to update
  useEffect(() => {
    setShowModal(isBlocked);
  }, [isBlocked]);

  if (!isBlocked) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="relative pointer-events-none opacity-50 select-none grayscale-[30%]">
        {children}
      </div>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Subskrypcja wygasła"
      >
        <div className="space-y-4">
          <div className="flex items-center text-destructive mb-2">
            <AlertTriangle className="mr-2" size={24} />
            <h3 className="font-semibold text-lg">Twój dostęp wygasł</h3>
          </div>
          <p className="text-muted-foreground">
            Dostęp do aplikacji został zablokowany, ponieważ Twoja subskrypcja (w tym okres testowy) wygasła.
          </p>
          <div className="bg-secondary/30 p-4 rounded-md flex items-center gap-3">
            <Lock className="text-muted-foreground" size={20} />
            <p className="text-sm">
              Aby przywrócić pełny dostęp do wszystkich funkcji systemu oraz oddziałów, przejdź do <strong>Panelu Firmy</strong> i przedłuż abonament.
            </p>
          </div>
          <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-border/40">
            <Button variant="outline" onClick={() => setShowModal(false)}>
              Zamknij powiadomienie
            </Button>
            <Link href="/company/panel">
              <Button>
                Przejdź do Panelu Firmy
              </Button>
            </Link>
          </div>
        </div>
      </Modal>

      {!showModal && (
        <div className="fixed top-0 left-0 w-full bg-destructive text-destructive-foreground text-center py-2 z-[100] text-sm font-medium tracking-wide shadow-md flex items-center justify-center gap-4">
          <span>⚠️ Twoja subskrypcja wygasła i dostęp został zablokowany.</span>
          <Link href="/company/panel" className="underline font-bold hover:text-white/80">
            Odnów subskrypcję
          </Link>
        </div>
      )}
    </>
  );
}
