'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Flame,
  Clock,
  User,
  MoreVertical,
  CheckCircle2,
  Timer,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { getCremationsAction, getCrematoriumConfigAction } from '@/modules/cremations/cremations.actions';
import { Badge } from '@/components/ui/Badge';
import { AddCremationForm } from './AddCremationForm';
import { CremationExpandedContent } from './CremationExpandedContent';
import { toast } from 'sonner';
import { Smartphone, MapPin } from 'lucide-react';

// Native date helpers to avoid date-fns
const startOfWeek = (d: Date) => {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};
const addDays = (d: Date, days: number) => {
  const res = new Date(d);
  res.setDate(res.getDate() + days);
  return res;
};
const isSameDay = (d1: Date, d2: Date) => 
  d1.getFullYear() === d2.getFullYear() && 
  d1.getMonth() === d2.getMonth() && 
  d1.getDate() === d2.getDate();
const addWeeks = (d: Date, w: number) => addDays(d, w * 7);
const subWeeks = (d: Date, w: number) => addDays(d, w * -7);

interface CremationsViewProps {
  branchId: string;
  companyId: string;
  isAdmin: boolean;
}

export function CremationsView({ branchId, companyId, isAdmin }: CremationsViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [cremations, setCremations] = useState<any[]>([]);
  const [ovens, setOvens] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const weekStart = startOfWeek(new Date(currentDate));
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

  const loadCremations = useCallback(async () => {
    try {
      setLoading(true);
      const start = new Date(weekStart);
      start.setHours(0, 0, 0, 0);
      const end = addDays(start, 7);
      
      const [cremData, config] = await Promise.all([
        getCremationsAction({ 
          branchId, 
          startDateIso: start.toISOString(), 
          endDateIso: end.toISOString() 
        }),
        getCrematoriumConfigAction(branchId)
      ]);

      // Enrich cremations with partner data if needed or options
      // Actually the action should return them. Let's check the action select query.
      // Already select('*, funeral:funerals(*), oven:cremation_ovens(*)')
      // I should add partner_company to it.
      
      setCremations(cremData);
      setOvens(config.ovens);
    } catch (err) {
      console.error(err);
      toast.error('Błąd podczas ładowania kremacji');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, weekStart.toISOString()]);

  useEffect(() => {
    loadCremations();
  }, [loadCremations]);

  const nextWeek = () => setCurrentDate(addWeeks(currentDate, 1));
  const prevWeek = () => setCurrentDate(subWeeks(currentDate, 1));
  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  const selectedDayCremations = cremations.filter(c => 
    isSameDay(new Date(c.scheduled_at), selectedDate)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Terminarz kremacji</h2>
          <p className="text-sm text-muted-foreground">Zarządzaj harmonogramem kremacji i piecami</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToToday}>Dziś</Button>
          <div className="flex items-center bg-card border border-border rounded-xl p-1 shadow-sm">
            <Button variant="ghost" size="icon" onClick={prevWeek} className="h-8 w-8 rounded-lg">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-xs font-semibold px-3 min-w-[120px] text-center capitalize">
              {weekStart.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })}
            </span>
            <Button variant="ghost" size="icon" onClick={nextWeek} className="h-8 w-8 rounded-lg">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Button size="sm" className="gap-2 shadow-sm" onClick={() => setIsAdding(!isAdding)}>
            {isAdding ? <ChevronUp className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {isAdding ? 'Anuluj dodawanie' : 'Nowa kremacja'}
          </Button>
        </div>
      </div>

      {isAdding && (
        <AddCremationForm 
          branchId={branchId}
          onSuccess={() => {
            setIsAdding(false);
            loadCremations();
          }}
          onCancel={() => setIsAdding(false)}
        />
      )}

      <Card className="p-2 border-border/50 shadow-sm overflow-hidden">
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((day) => {
            const isToday = isSameDay(day, new Date());
            const isSelected = isSameDay(day, selectedDate);
            const dayCremations = cremations.filter(c => isSameDay(new Date(c.scheduled_at), day));
            
            return (
              <button
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={`
                  flex flex-col items-center py-3 px-1 rounded-xl transition-all duration-200
                  ${isSelected ? 'bg-primary text-primary-foreground shadow-md ring-2 ring-primary/20' : 'hover:bg-muted'}
                  ${isToday && !isSelected ? 'border border-primary/30' : ''}
                `}
              >
                <span className={`text-[10px] uppercase tracking-wider font-bold mb-1 ${isSelected ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                  {day.toLocaleDateString('pl-PL', { weekday: 'short' })}
                </span>
                <span className="text-lg font-bold leading-none mb-1">
                  {day.getDate()}
                </span>
                {dayCremations.length > 0 && (
                  <div className="flex gap-0.5 mt-1">
                    {dayCremations.slice(0, 3).map((_, idx) => (
                      <div key={idx} className={`w-1 h-1 rounded-full ${isSelected ? 'bg-primary-foreground' : 'bg-primary'}`} />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold flex items-center gap-2 text-sm sm:text-base">
              <CalendarIcon className="w-4 h-4 text-primary" />
              {selectedDate.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}
            </h3>
            <Badge variant="secondary" className="font-medium">
              {selectedDayCremations.length} kremacje
            </Badge>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-24 bg-muted rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : selectedDayCremations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-muted/20 rounded-3xl border-2 border-dashed border-border/50 text-muted-foreground">
              <Flame className="w-12 h-12 mb-3 opacity-20" />
              <p className="font-medium text-lg">Brak zaplanowanych kremacji</p>
              <p className="text-sm">Kliknij przycisk powyżej, aby dodać nową</p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedDayCremations.map((cremation) => {
                const isExpanded = expandedId === cremation.id;
                
                return (
                  <div
                    key={cremation.id}
                    className="animate-in fade-in slide-in-from-top-2 duration-300"
                  >
                    <Card 
                      onClick={() => setExpandedId(isExpanded ? null : cremation.id)}
                      className={`
                        group border-border/50 overflow-hidden relative bg-card/60 transition-all duration-300
                        ${isExpanded ? 'ring-2 ring-primary/20 shadow-xl z-20' : 'hover:shadow-md cursor-pointer'}
                      `}
                    >
                      {cremation.oven?.color && (
                        <div 
                          className="absolute top-0 left-0 w-1 h-full opacity-60" 
                          style={{ backgroundColor: cremation.oven.color }} 
                        />
                      )}
                      <div className="p-4 flex items-center justify-between">
                        <div className="flex gap-4 min-w-0 flex-1 items-center">
                          {/* Time on left as requested */}
                          <div className="w-16 flex flex-col items-center justify-center shrink-0 border-r border-border/50 pr-4">
                            <span className="text-[14px] font-black tracking-tighter text-foreground">
                              {new Date(cremation.scheduled_at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-60">Godz.</span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-black text-foreground/70 uppercase tracking-widest leading-none">
                                {cremation.cremation_number || 'BRAK NUMERU'}
                              </span>
                              <div className="h-1 w-1 rounded-full bg-border" />
                              <span className="text-[10px] font-bold text-primary uppercase leading-none">
                                {cremation.oven?.name || 'Piec nieprzypisany'}
                              </span>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <h4 className="font-black text-base group-hover:text-primary transition-colors truncate">
                                {cremation.partner_company?.name || 'Klient Indywidualny'}
                              </h4>
                              {cremation.partner_company?.is_urneo_user && (
                                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                                  <Smartphone className="w-3 h-3" />
                                  <span className="text-[8px] font-black uppercase">Urneo App</span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-3 mt-1.5 text-[10px] font-bold uppercase tracking-tight text-muted-foreground/80">
                              <span className="flex items-center gap-1 text-foreground">
                                <MapPin className="w-3 h-3 text-primary" />
                                {cremation.partner_company?.city || '---'}
                              </span>
                              {cremation.funeral && (
                                <span className="flex items-center gap-1 text-primary/70">
                                  <Badge variant="gray" className="text-[9px] h-4 px-1">{cremation.funeral.funeral_number}</Badge>
                                </span>
                              )}
                            </div>

                            {/* Selected Options Badges */}
                            {cremation.selected_options && cremation.selected_options.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2.5">
                                {cremation.selected_options.map((so: any) => (
                                  <div 
                                    key={so.option.id}
                                    className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-tighter border shadow-sm transition-transform hover:scale-105"
                                    style={{ 
                                      backgroundColor: so.option.color ? `${so.option.color}15` : 'var(--muted)',
                                      color: so.option.color || 'var(--foreground)',
                                      borderColor: so.option.color ? `${so.option.color}30` : 'var(--border)'
                                    }}
                                  >
                                    {so.option.name}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <Badge className={`
                            text-[9px] font-black uppercase tracking-tighter h-5
                            ${cremation.status === 'COMPLETED' ? 'bg-primary/ text-primary border-primary' :
                            cremation.status === 'IN_PROGRESS' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                            'bg-blue-500/10 text-blue-600 border-blue-500/20'}
                          `}>
                            {cremation.status === 'COMPLETED' ? 'Zakończona' :
                             cremation.status === 'IN_PROGRESS' ? 'W trakcie' : 'Zaplanowana'}
                          </Badge>
                          
                          {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground group-hover:translate-y-0.5 transition-transform" />}
                        </div>
                      </div>

                      {/* Expanded Content */}
                      {isExpanded && (
                        <div className="border-t border-border/50 bg-background/40">
                          <CremationExpandedContent 
                            cremation={cremation} 
                            branchId={branchId}
                            onUpdate={loadCremations}
                          />
                        </div>
                      )}
                    </Card>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card className="p-5 border-border/50">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-500" />
              Status pieców
            </h3>
            <div className="space-y-3">
              {ovens.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">Brak skonfigurowanych pieców</p>
              ) : ovens.map(oven => (
                <div key={oven.id} className="p-3 rounded-xl bg-card border border-border/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: oven.color ? `${oven.color}15` : '#64748b15' }}
                    >
                      <Flame className="w-5 h-5" style={{ color: oven.color || '#64748b' }} />
                    </div>
                    <div>
                      <span className="font-bold text-sm block">{oven.name}</span>
                      <div className="text-[10px] text-muted-foreground">
                        {oven.is_active ? 'Gotowy do pracy' : 'Wyłączony'}
                      </div>
                    </div>
                  </div>
                  <Badge variant={oven.is_active ? "success" : "secondary"} className="text-[10px]">
                    {oven.is_active ? 'Dostępy' : 'Niedostępny'}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 bg-primary/5 border-primary/20">
            <h3 className="font-bold mb-2 flex items-center gap-2 text-primary">
              <User className="w-4 h-4" />
              Dyżur krematoryjny
            </h3>
            <p className="text-xs text-muted-foreground mb-4">Pracownicy przypisani do obsługi w dniu dzisiejszym</p>
            <div className="flex -space-x-2">
              {[1, 2].map(i => (
                <div key={i} className="w-8 h-8 rounded-full bg-primary/20 border-2 border-background flex items-center justify-center text-[10px] font-bold">
                  JS
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

    </div>
  );
}
