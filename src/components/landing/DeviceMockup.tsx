'use client';

import React from 'react';

/** Telefon – ramka w stylu iPhone: Dynamic Island, przyciski boczne, zaokrąglone ekrany */
export function PhoneMockup({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="relative w-[min(280px,22vw)] mx-auto">
        {/* Przyciski boczne */}
        <div className="absolute -right-[3px] top-[100px] w-[3px] h-8 rounded-r-sm bg-gray-600/80 dark:bg-foreground/25 z-10" />
        <div className="absolute -right-[3px] top-[148px] w-[3px] h-12 rounded-r-sm bg-gray-600/80 dark:bg-foreground/25 z-10" />
        <div className="absolute -right-[3px] top-[208px] w-[3px] h-12 rounded-r-sm bg-gray-600/80 dark:bg-foreground/25 z-10" />
        <div className="absolute -left-[3px] top-[120px] w-[3px] h-10 rounded-l-sm bg-gray-600/80 dark:bg-foreground/25 z-10" />
        <div className="absolute -left-[3px] top-[138px] w-[3px] h-6 rounded-l-sm bg-gray-600/80 dark:bg-foreground/25 z-10" />
        <div className="absolute -left-[3px] top-[150px] w-[3px] h-6 rounded-l-sm bg-gray-600/80 dark:bg-foreground/25 z-10" />

        <div className="relative rounded-[3rem] p-2 shadow-2xl bg-gradient-to-br from-gray-300 via-gray-200 to-gray-400 dark:from-[#2a2a2a] dark:via-[#1a1a1a] dark:to-[#0d0d0d] border border-gray-400/50 dark:border-white/10">
          <div className="relative rounded-[2.25rem] overflow-hidden bg-background" style={{ aspectRatio: '9/19.5' }}>
            <div
              className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-[100px] h-7 rounded-full bg-black"
              style={{ boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.1)' }}
            />
            <div className="pt-12 pb-2 px-1.5 h-full flex flex-col min-h-0 [font-family:inherit]">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Laptop – nowoczesna ramka: cienki bezel, kamera, elegancki hinge, baza z klawiaturą i trackpadem */
export function LaptopMockup({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative w-full max-w-[520px] mx-auto ${className}`}>
      <div
        className="relative rounded-b-2xl"
        style={{
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.03)',
          filter: 'drop-shadow(0 20px 40px -15px rgba(0,0,0,0.2))',
        }}
      >
        {/* Ekran – cienki bezel, subtelna ramka */}
        <div className="relative rounded-t-2xl overflow-hidden bg-gradient-to-b from-gray-100 via-gray-200 to-gray-300 dark:from-[#2a2a2e] dark:via-[#1c1c1e] dark:to-[#0d0d0f] p-[5px] pb-0">
          <div className="rounded-t-xl overflow-hidden bg-gray-400/20 dark:bg-black/40 px-[6px] pt-[6px] pb-[6px] shadow-inner">
            <div className="flex justify-center mb-1">
              <div className="w-1.5 h-1.5 rounded-full bg-gray-600/80 dark:bg-white/30" />
            </div>
            <div
              className="rounded-lg overflow-hidden border border-border bg-background [font-family:inherit] shadow-inner"
              style={{ aspectRatio: '16/10', minHeight: '200px' }}
            >
              <div className="h-full w-full overflow-auto p-0">{children}</div>
            </div>
          </div>
        </div>

        {/* Hinge – smukła linia */}
        <div className="h-[6px] bg-gradient-to-b from-gray-400 via-gray-500 to-gray-600 dark:from-[#0d0d0d] dark:via-[#080808] dark:to-[#040404] rounded-b-sm mx-12 -mb-px relative z-10" />

        {/* Baza – klawiatura + trackpad */}
        <div className="rounded-b-2xl bg-gradient-to-b from-gray-50 via-gray-100 to-gray-200 dark:from-[#18181b] dark:via-[#121215] dark:to-[#0a0a0c] pt-3 pb-4 px-8 border border-t-0 border-gray-200 dark:border-white/5">
          <div className="h-2 rounded-full bg-gray-300/90 dark:bg-white/10 max-w-[160px] mx-auto mb-3" />
          <div className="grid grid-cols-[1fr_auto_1fr] gap-2 max-w-[200px] mx-auto items-center">
            <div className="h-3 rounded-sm bg-gray-300/60 dark:bg-white/5" />
            <div className="w-8 h-3 rounded-md bg-gray-400/50 dark:bg-white/10" />
            <div className="h-3 rounded-sm bg-gray-300/60 dark:bg-white/5" />
          </div>
          <div className="h-5 rounded-lg bg-gray-300/50 dark:bg-white/5 max-w-[180px] mx-auto mt-2" />
        </div>
      </div>
    </div>
  );
}
