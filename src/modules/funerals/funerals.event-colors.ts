/** Stałe i typy dla kolorów wydarzeń pogrzebu (nie używaj 'use server' — plik współdzielony z klientem). */

export const FUNERAL_EVENT_TYPES = ['BODY_PICKUP', 'FAREWELL', 'CREMATION', 'MASS'] as const;
export type FuneralEventTypeKey = (typeof FUNERAL_EVENT_TYPES)[number];

export const DEFAULT_EVENT_COLORS: Record<FuneralEventTypeKey, string> = {
  BODY_PICKUP: '#3b82f6',
  FAREWELL: '#22c55e',
  CREMATION: '#ef4444',
  MASS: '#8b5cf6',
};

export type BranchFuneralEventColors = Record<FuneralEventTypeKey, string>;
