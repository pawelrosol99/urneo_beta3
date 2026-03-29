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
  Timer
} from 'lucide-react';
import { getCremationsAction, getCrematoriumConfigAction } from '@/modules/cremations/cremations.actions';
import { Badge } from '@/components/ui/Badge';
import { AddCremationModal } from './AddCremationModal';
import { toast } from 'sonner';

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
  const [ovens, setOvens] = useState<any[]>([]); // Added state
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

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
        getCrematoriumConfigAction(branchId) // Fetch ovens
      ]);

      setCremations(cremData);
      setOvens(config.ovens);
    } catch (err) {
      console.error(err);
      toast.error('Błąd podczas ładowania kremacji');
    } finally {
      setLoading(false);
    }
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
          <Button size="sm" className="gap-2 shadow-sm" onClick={() => setIsAddModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Nowa kremacja
          </Button>
        </div>
      </div>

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
              {selectedDayCremations.map((cremation) => (
                <Card key={cremation.id} className="p-4 hover:shadow-md transition-shadow cursor-pointer group border-border/50 overflow-hidden relative">
                  {cremation.oven?.color && (
                    <div 
                      className="absolute top-0 left-0 w-1.5 h-full opacity-70" 
                      style={{ backgroundColor: cremation.oven.color }} 
                    />
                  )}
                  <div className="flex items-start justify-between">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex flex-col items-center justify-center text-orange-600 shrink-0">
                        <Clock className="w-4 h-4" />
                        <span className="text-[10px] font-bold mt-0.5">
                          {new Date(cremation.scheduled_at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-lg group-hover:text-primary transition-colors">
                            {cremation.deceased_first_name} {cremation.deceased_last_name}
                          </h4>
                          {cremation.funeral && (
                            <Badge variant="primary" className="text-[10px] font-medium border-primary/20 bg-primary/5">
                              {cremation.funeral.funeral_number}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5" style={cremation.oven?.color ? { color: cremation.oven.color } : {}} />
                            {cremation.oven?.name || 'Piec #1'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Timer className="w-3.5 h-3.5" />
                            {cremation.duration_minutes} min
                          </span>
                        </div>
                        {cremation.notes && (
                          <p className="text-xs text-muted-foreground mt-2 line-clamp-1 italic italic-muted">
                            &ldquo;{cremation.notes}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={
                        cremation.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                        cremation.status === 'IN_PROGRESS' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                        'bg-blue-500/10 text-blue-600 border-blue-500/20'
                      }>
                        {cremation.status === 'COMPLETED' ? 'Zakończona' :
                         cremation.status === 'IN_PROGRESS' ? 'W trakcie' : 'Zaplanowana'}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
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

      <AddCremationModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)}
        branchId={branchId}
        onSuccess={loadCremations}
      />
    </div>
  );
}
