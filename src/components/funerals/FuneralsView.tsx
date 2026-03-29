'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Flower2, Plus, ChevronDown, ChevronUp, Clock, Car, Flame, HandHeart, Church, Activity, CalendarDays, MapPin } from 'lucide-react';
import {
  getFuneralsTabBootstrapAction,
  getFuneralEventsForDayAction,
  type Funeral,
  type FuneralEvent,
} from '@/modules/funerals/funerals.actions';
import { runDeduped } from '@/lib/inflight-promise';
import {
  DEFAULT_EVENT_COLORS,
  type FuneralEventTypeKey,
  type BranchFuneralEventColors,
} from '@/modules/funerals/funerals.event-colors';
import { AddFuneralModal } from './AddFuneralModal';
import { FuneralExpandedContent } from './FuneralExpandedContent';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const EVENT_TAB_LABELS: Record<FuneralEventTypeKey, string> = {
  BODY_PICKUP: 'Transport',
  FAREWELL: 'Pożegnanie',
  CREMATION: 'Kremacja',
  MASS: 'Ceremonia',
};

import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { useMemo } from 'react';

const WEEKDAY_SHORT = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'];
const WEEKDAY_FULL = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];

interface Props {
  branchId: string;
  companyId: string;
  isAdmin: boolean;
}

export function FuneralsView({ branchId, companyId, isAdmin }: Props) {
  const [funerals, setFunerals] = useState<Funeral[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingInExpandedId, setEditingInExpandedId] = useState<string | null>(null);
  const [editingFuneralId, setEditingFuneralId] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);
  const [weekOffset, setWeekOffset] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [hoveredTooltip, setHoveredTooltip] = useState<{ event: any; funeral: any; x: number; y: number } | null>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const weekDays = useMemo(() => {
    const out: { date: string; dayNum: number; label: string; isToday: boolean; fullLabel: string }[] = [];
    const dateToday = new Date().toISOString().slice(0, 10);
    const start = new Date();
    // Monday as start of week
    const currentDay = start.getDay() === 0 ? 7 : start.getDay();
    start.setDate(start.getDate() - currentDay + 1 + weekOffset * 7);
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      out.push({
        date: dateStr,
        dayNum: d.getDate(),
        label: WEEKDAY_SHORT[d.getDay()],
        fullLabel: WEEKDAY_FULL[d.getDay()],
        isToday: dateStr === dateToday,
      });
    }
    return out;
  }, [weekOffset]);
  const [dayEvents, setDayEvents] = useState<{ event: FuneralEvent; funeral: any }[]>([]);
  const [eventColors, setEventColors] = useState<BranchFuneralEventColors>(DEFAULT_EVENT_COLORS);
  const [selectedEventTab, setSelectedEventTab] = useState<FuneralEventTypeKey | null>(null);

  const skipDayFetchOnceRef = useRef(false);

  const sortDay = (rows: { event: FuneralEvent; funeral: any }[]) =>
    [...rows].sort((a, b) => new Date(a.event.scheduled_at).getTime() - new Date(b.event.scheduled_at).getTime());

  /** Po zapisie: jeden POST zamiast osobno listy + dzień. */
  const refreshAll = useCallback(async () => {
    try {
      const data = await getFuneralsTabBootstrapAction(branchId, selectedDate);
      setFunerals(data.funerals);
      setEventColors(data.eventColors);
      setDayEvents(sortDay(data.dayEvents));
    } catch (e) {
      console.error(e);
    }
  }, [branchId, selectedDate]);

  /* Jeden POST: lista + kolory + wydarzenia dnia (bootstrap). Zmiana tylko daty → osobny efekt (1 POST). */
  useEffect(() => {
    skipDayFetchOnceRef.current = true;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const data = await runDeduped('funerals-bootstrap', branchId, () =>
          getFuneralsTabBootstrapAction(branchId, selectedDate)
        );
        if (cancelled) return;
        setFunerals(data.funerals);
        setEventColors(data.eventColors);
        setDayEvents(sortDay(data.dayEvents));
      } catch (e) {
        console.error(e);
        if (!cancelled) setEventColors(DEFAULT_EVENT_COLORS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bootstrap przy zmianie oddziału; bieżąca data z pierwszego renderu
  }, [branchId]);

  useEffect(() => {
    if (skipDayFetchOnceRef.current) {
      skipDayFetchOnceRef.current = false;
      return;
    }
    (async () => {
      try {
        const data = await runDeduped(
          'funerals-day',
          `${branchId}\t${selectedDate}`,
          () => getFuneralEventsForDayAction(branchId, selectedDate)
        );
        setDayEvents(sortDay(data));
      } catch (e) {
        console.error(e);
        setDayEvents([]);
      }
    })();
  }, [branchId, selectedDate]);

  const filteredDayEvents = selectedEventTab
    ? dayEvents.filter(({ event }) => event.event_type === selectedEventTab)
    : dayEvents;

  const displayedFunerals = showAll 
    ? funerals 
    : funerals.filter(f => f.events?.some(e => e.scheduled_at && e.scheduled_at.startsWith(selectedDate)));
    
  const currentWeekDay = weekDays.find(d => d.date === selectedDate);
  const minHour = 6;
  const maxHour = 22;
  const totalHours = maxHour - minHour;

  return (
    <div className="flex flex-col gap-8 pb-10">
      
      {/* ── Top Header ────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card p-5 rounded-3xl border border-border shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Activity className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground tracking-tight">
              Centrum Operacyjne
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5 font-medium">
              Zarządzanie sprawami i harmonogramem pogrzebów
            </p>
          </div>
        </div>
        
        {isAdmin && (
          <Button onClick={() => { setEditingFuneralId(null); setAddModalOpen(true); }} size="lg" className="rounded-2xl shadow-sm gap-2">
            <Plus className="w-5 h-5" />
            Nowa Sprawa
          </Button>
        )}
      </div>

      {/* ── Main Layout (Full Width) ──────────────────────────────── */}
      <div className="flex flex-col gap-8 items-stretch">
        
        {/* Timeline Widget (Full Width, Horizontal) */}
        <div className="bg-card rounded-3xl border border-border shadow-sm flex flex-col">
          <div className="p-2.5 px-5 border-b border-border/50 bg-muted/10 flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-xs font-bold text-foreground flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-primary" />
              Oś Czasu
            </h3>
            
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => setSelectedEventTab(null)}
                className={`px-2 py-0.5 rounded-lg text-[9px] font-semibold border transition-colors ${
                  selectedEventTab === null
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-transparent text-muted-foreground border-border hover:border-foreground/30 hover:text-foreground'
                }`}
              >
                WSZYSTKIE
              </button>
              {(['BODY_PICKUP', 'FAREWELL', 'CREMATION', 'MASS'] as const).map((eventType) => {
                const color = eventColors[eventType];
                const isSelected = selectedEventTab === eventType;
                return (
                  <button
                    key={eventType}
                    onClick={() => setSelectedEventTab(eventType)}
                    className="px-2 py-0.5 rounded-lg text-[9px] font-semibold border transition-all"
                    style={{
                      borderColor: isSelected ? color : 'var(--border)',
                      backgroundColor: isSelected ? `${color}15` : 'transparent',
                      color: isSelected ? color : 'var(--muted-foreground)',
                    }}
                  >
                    {EVENT_TAB_LABELS[eventType].toUpperCase()}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative w-full h-[68px] bg-gradient-to-b from-background to-muted/5 group/timeline">
            {/* Grid lines and Hours */}
            <div className="absolute inset-0 px-8 py-2">
              <div className="relative h-full w-full">
                {/* Main horizontal axis line */}
                <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-border/20 -translate-y-1/2" />
                
                {Array.from({ length: totalHours + 1 }).map((_, i) => {
                  const hour = minHour + i;
                  const leftPct = (i / totalHours) * 100;
                  return (
                    <div key={i} className="absolute top-0 bottom-0 w-px bg-border/[0.05] z-0" style={{ left: `${leftPct}%` }}>
                      <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-[8px] text-muted-foreground/30 font-mono">
                        {hour}
                      </span>
                    </div>
                  );
                })}

                {/* Events */}
                {filteredDayEvents.length === 0 ? (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-30">
                    <p className="text-[9px] font-medium text-muted-foreground uppercase tracking-widest">Brak wydarzeń</p>
                  </div>
                ) : (
                  filteredDayEvents.map(({ event, funeral }) => {
                    const time = event.scheduled_at.slice(11, 16);
                    const [hStr, mStr] = time.split(':');
                    const hDec = parseInt(hStr, 10) + parseInt(mStr, 10) / 60;
                    const clampedH = Math.max(minHour, Math.min(maxHour, hDec));
                    const leftPct = ((clampedH - minHour) / totalHours) * 100;
                    
                    const deceasedName = [funeral.deceased_first_name, funeral.deceased_last_name].filter(Boolean).join(' ') || 'NN';
                    const color = eventColors[event.event_type as FuneralEventTypeKey] ?? DEFAULT_EVENT_COLORS[event.event_type as FuneralEventTypeKey];
                    
                    const Icon = event.event_type === 'BODY_PICKUP' ? Car :
                                 event.event_type === 'FAREWELL' ? HandHeart :
                                 event.event_type === 'CREMATION' ? Flame : Church;

                    return (
                      <div 
                        key={event.id} 
                        className="absolute top-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer z-10 transition-all hover:z-20 group/event" 
                        style={{ left: `${leftPct}%` }}
                        onMouseEnter={(e) => {
                           const rect = e.currentTarget.getBoundingClientRect();
                           setHoveredTooltip({ event, funeral, x: rect.left + rect.width / 2, y: rect.top });
                        }}
                        onMouseLeave={() => setHoveredTooltip(null)}
                      >
                        {/* Event Icon Point */}
                        <div 
                          className="w-6 h-6 rounded-lg border-2 border-background flex items-center justify-center shadow-sm group-hover/event:scale-125 transition-transform"
                          style={{ backgroundColor: color }}
                        >
                          <Icon className="w-3.5 h-3.5 text-white" />
                        </div>
                        {/* Always visible label (truncated) */}
                        <div className="absolute top-7 whitespace-nowrap">
                          <p className="text-[9px] font-bold text-foreground/80 leading-none px-1.5 py-0.5 rounded-md bg-background/50 backdrop-blur-sm border border-border/30 max-w-[80px] truncate">
                            {deceasedName}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Floating Tooltip UI */}
        {mounted && hoveredTooltip && createPortal(
          <div 
            className="fixed z-[9999] pointer-events-none bg-card border border-border rounded-xl shadow-2xl p-3 w-64 transition-opacity animate-in fade-in zoom-in-95 duration-200"
            style={{ 
               left: Math.max(10, Math.min(window.innerWidth - 266, hoveredTooltip.x - 128)),
               top: hoveredTooltip.y + 12 
            }}
          >
            {(() => {
              const ev = hoveredTooltip.event;
              const f = hoveredTooltip.funeral;
              const time = ev.scheduled_at.slice(11, 16);
              const color = eventColors[ev.event_type as FuneralEventTypeKey] ?? DEFAULT_EVENT_COLORS[ev.event_type as FuneralEventTypeKey];
              const Icon = ev.event_type === 'BODY_PICKUP' ? Car :
                           ev.event_type === 'FAREWELL' ? HandHeart :
                           ev.event_type === 'CREMATION' ? Flame : Church;
              const decName = [f.deceased_first_name, f.deceased_last_name].filter(Boolean).join(' ') || 'NN';
              let loc = '';
              if (ev.event_type === 'BODY_PICKUP') loc = f.body_pickup_address || '';
              else if (ev.event_type === 'CREMATION') loc = f.cremation_partner?.name || '';
              else if (ev.event_type === 'MASS') loc = f.mass_partner?.name || '';
              else if (ev.event_type === 'FAREWELL') loc = f.farewell_partner?.name || '';

              return (
                <>
                  <div className="flex justify-between items-start mb-2">
                     <div className="flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5" style={{ color }} />
                        <span className="text-[10px] uppercase font-bold tracking-wider" style={{ color }}>
                          {EVENT_TAB_LABELS[ev.event_type as FuneralEventTypeKey] || ev.event_type}
                        </span>
                     </div>
                     <p className="text-xs font-bold font-mono py-0.5 px-1.5 rounded-md bg-muted/50" style={{ color }}>{time}</p>
                  </div>
                  <p className="font-semibold text-foreground text-sm leading-tight mb-2">{decName}</p>
                  {loc && (
                    <p className="text-xs text-muted-foreground flex leading-tight">
                      <MapPin className="w-3 h-3 shrink-0 mr-1 mt-0.5" />
                      <span className="line-clamp-3">{loc}</span>
                    </p>
                  )}
                  {ev.event_type === 'CREMATION' && (
                    <div className="flex flex-wrap gap-1 mt-2 border-t border-border pt-2">
                      {f.cremation_confirmed ? (
                        <span className="text-[9px] text-emerald-500 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">Potwierdzona</span>
                      ) : (
                        <span className="text-[9px] text-amber-500 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded">Niepotwierdzona</span>
                      )}
                      <span className="text-[9px] text-muted-foreground font-bold bg-muted px-1.5 py-0.5 rounded">
                        {f.cremation_family_present === true ? 'Z rodziną' : f.cremation_family_present === false ? 'Bez rodziny' : '? Rodzina'}
                      </span>
                    </div>
                  )}
                </>
              );
            })()}
          </div>,
          document.body
        )}

        {/* Calendar Widget (Full Width) */}
        <div className="bg-card rounded-3xl border border-border shadow-sm px-5 py-2 flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h3 className="text-xs font-bold text-foreground flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-primary" />
              <span className="hidden sm:inline">Harmonogram</span>
            </h3>
            <div className="flex items-center">
              <label className="relative cursor-pointer hover:bg-muted p-1.5 rounded-lg text-primary transition-colors">
                <Calendar className="w-4 h-4" />
                <input 
                  type="date" 
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  value={selectedDate}
                  onChange={(e) => {
                    const d = new Date(e.target.value);
                    if (isNaN(d.getTime())) return;
                    const getStartOfWeek = (date: Date) => {
                      const dt = new Date(date);
                      const day = dt.getDay() || 7;
                      dt.setDate(dt.getDate() - day + 1);
                      dt.setHours(0,0,0,0);
                      return dt;
                    };
                    const todayStart = getStartOfWeek(new Date());
                    const selectedStart = getStartOfWeek(d);
                    const diffDays = Math.round((selectedStart.getTime() - todayStart.getTime()) / (1000 * 3600 * 24));
                    setWeekOffset(diffDays / 7);
                    setSelectedDate(e.target.value);
                  }}
                />
              </label>
            </div>
          </div>
          
          <div className="flex items-center gap-1 sm:gap-2">
            <button
               onClick={() => setWeekOffset(w => w - 1)}
               className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
            >
               <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex gap-1">
              {weekDays.map(({ date, dayNum, label, isToday }) => {
                const isSelected = selectedDate === date;
                return (
                  <button
                    key={date}
                    onClick={() => setSelectedDate(date)}
                    className={`flex flex-col items-center justify-center w-8 h-10 sm:w-11 sm:h-12 shrink-0 rounded-xl transition-all duration-200 ${
                      isSelected
                        ? 'bg-primary text-primary-foreground shadow-md font-bold'
                        : isToday
                          ? 'bg-orange-500/10 text-orange-600 border border-orange-500/30 hover:bg-orange-500/20 font-bold'
                          : 'bg-muted/10 text-muted-foreground border border-transparent hover:bg-muted/30 hover:text-foreground'
                    }`}
                  >
                    <span className={`text-[7px] sm:text-[8px] uppercase tracking-tighter mb-0.5 ${isSelected ? 'text-primary-foreground/70' : 'opacity-60'}`}>
                      {label}
                    </span>
                    <span className="text-xs sm:text-sm tabular-nums leading-none">
                      {dayNum}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
               onClick={() => setWeekOffset(w => w + 1)}
               className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
            >
               <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Funerals List (Full Width) */}
        <div className="flex flex-col gap-4">
          
          <div className="flex items-center justify-between mb-2 px-1">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-bold text-foreground">Aktywne Sprawy</h3>
              <Badge variant="gray" className="text-xs bg-muted/50 border-border">
                 {currentWeekDay ? `${currentWeekDay.dayNum} ${currentWeekDay.fullLabel}` : selectedDate}
              </Badge>
              <button
                onClick={() => setShowAll(!showAll)}
                className={`text-xs ml-2 px-3 py-1.5 rounded-full border transition-colors ${showAll ? 'bg-primary text-primary-foreground border-primary' : 'bg-transparent text-muted-foreground border-border hover:border-foreground/30 hover:text-foreground'}`}
              >
                Wyświetl wszystkie sprawy
              </button>
            </div>
            <Badge variant="gray" className="font-mono text-xs">{displayedFunerals.length} łącznie</Badge>
          </div>

          {loading ? (
            <div className="flex justify-center py-20 bg-card rounded-3xl border border-border">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : funerals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 bg-card rounded-3xl border border-border border-dashed">
              <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                <Flower2 className="w-8 h-8 text-muted-foreground/40" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Brak spraw</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm text-center">
                Nie masz obecnie wprowadzonych żadnych spraw pogrzebowych w tym oddziale.
              </p>
              {isAdmin && (
                <Button onClick={() => { setEditingFuneralId(null); setAddModalOpen(true); }} className="mt-6 rounded-xl">
                  Rozpocznij nową sprawę
                </Button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {displayedFunerals.map((f) => {
                const deceasedName = [f.deceased_first_name, f.deceased_last_name].filter(Boolean).join(' ') || 'NN';
                const isExpanded = expandedId === f.id;
                
                return (
                  <div key={f.id} className="group flex flex-col bg-card rounded-3xl border border-border shadow-sm overflow-hidden hover:border-primary/30 transition-colors">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : f.id)}
                      className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 text-left bg-gradient-to-r hover:from-primary/[0.02] hover:to-transparent transition-all"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0 border border-primary/10 group-hover:scale-105 transition-transform">
                          <Flower2 className="w-5 h-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex flex-col justify-center">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-[10px] font-mono font-medium text-muted-foreground uppercase tracking-wider">
                              {f.funeral_number}
                            </span>
                            <span className="text-[10px] font-bold text-primary/70 bg-primary/10 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                              {((f as any).funeral_type === 'CREMATION') ? 'Kremacja' : 'Tradycyjny'}
                            </span>
                          </div>
                          <p className="font-bold text-base text-foreground truncate leading-tight">
                            {deceasedName}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-5 sm:ml-auto pl-16 sm:pl-0">
                        <div className="hidden sm:flex items-center gap-2 mr-4 overflow-x-auto no-scrollbar max-w-md">
                          {f.events && [...f.events].sort((a,b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()).map(ev => {
                            const evTime = new Date(ev.scheduled_at).getTime();
                            const nowMs = Date.now();
                            const isPast = nowMs >= evTime + 60 * 60 * 1000;
                            const isOngoing = nowMs >= evTime && nowMs < evTime + 60 * 60 * 1000;
                            const color = eventColors[ev.event_type as FuneralEventTypeKey] || '#888';
                            const d = new Date(ev.scheduled_at);
                            const dateStr = d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' });
                            const timeStr = d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });

                            return (
                              <div 
                                key={ev.id} 
                                className={`flex flex-col rounded-lg px-2.5 py-1 items-center justify-center text-center whitespace-nowrap shrink-0 transition-all duration-300 ${isPast ? 'opacity-60 grayscale-[30%]' : ''}`}
                                style={{
                                  backgroundColor: `${color}15`,
                                  borderColor: isOngoing ? color : 'transparent',
                                  borderWidth: isOngoing ? 1 : 0,
                                  boxShadow: isOngoing ? `0 0 10px ${color}30` : 'none'
                                }}
                              >
                                <span className="text-[9px] uppercase font-bold tracking-wider mb-0.5" style={{ color }}>{EVENT_TAB_LABELS[ev.event_type as FuneralEventTypeKey] || ev.event_type}</span>
                                <span className="text-[10px] font-mono font-semibold text-foreground leading-none">{dateStr} <span className="opacity-70">{timeStr}</span></span>
                              </div>
                            );
                          })}
                        </div>
                        <div className="w-8 h-8 rounded-full bg-muted/50 flex items-center justify-center text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </div>
                    </button>
                    
                    {/* Expanded Content Area */}
                    <div 
                      className={`grid transition-all duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr] opacity-100 border-t border-border bg-muted/5' : 'grid-rows-[0fr] opacity-0'}`}
                    >
                      <div className="overflow-hidden">
                        {isExpanded && (
                          <div className="p-5">
                            <FuneralExpandedContent
                              funeral={f}
                              branchId={branchId}
                              companyId={companyId}
                              isAdmin={isAdmin}
                              isEditing={editingInExpandedId === f.id}
                              onEdit={() => setEditingInExpandedId(f.id)}
                              onCancelEdit={() => setEditingInExpandedId(null)}
                              onSaved={() => {
                                setEditingInExpandedId(null);
                                refreshAll();
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {addModalOpen && (
        <AddFuneralModal
          branchId={branchId}
          companyId={companyId}
          funeralId={editingFuneralId ?? undefined}
          funeralNumber={editingFuneralId ? funerals.find((x) => x.id === editingFuneralId)?.funeral_number ?? null : null}
          onClose={() => { setAddModalOpen(false); setEditingFuneralId(null); }}
          onSaved={() => {
            setAddModalOpen(false);
            setEditingFuneralId(null);
            refreshAll();
          }}
        />
      )}
    </div>
  );
}
