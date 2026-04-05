'use client';

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, Search, Calendar, Clock, Flame, User, Check, Trash2, LayoutGrid, List, ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { toast } from 'sonner';
import { searchFuneralsAction } from '@/modules/funerals/funerals.actions';
import { getCrematoriumConfigAction, addCremationAction } from '@/modules/cremations/cremations.actions';

interface AddCremationModalProps {
  isOpen: boolean;
  onClose: () => void;
  branchId: string;
  onSuccess: () => void;
}

const labelClass = 'block text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5';
const inputClass = 'w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all';

export function AddCremationModal({ isOpen, onClose, branchId, onSuccess }: AddCremationModalProps) {
  const [loading, setLoading] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);
  const [ovens, setOvens] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [options, setOptions] = useState<any[]>([]);

  // Form State
  const [linkedFuneral, setLinkedFuneral] = useState<any>(null);
  const [deceasedFirst, setDeceasedFirst] = useState('');
  const [deceasedLast, setDeceasedLast] = useState('');
  const [dateOfDeath, setDateOfDeath] = useState('');
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [duration, setDuration] = useState(120);
  const [ovenId, setOvenId] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedOptions, setSelectedOptions] = useState<any[]>([]);

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadConfig();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, branchId]);

  const loadConfig = async () => {
    try {
      setConfigLoading(true);
      const { ovens: o, groups: g, options: opts } = await getCrematoriumConfigAction(branchId);
      setOvens(o);
      setGroups(g);
      setOptions(opts);
      if (o.length > 0) setOvenId(o[0].id);
      
      // Auto-select defaults
      const defaults = opts.filter((opt: any) => opt.is_default);
      setSelectedOptions(defaults.map((d: any) => d.id));
    } catch (err) {
      console.error(err);
      toast.error('Błąd ładowania konfiguracji');
    } finally {
      setConfigLoading(false);
    }
  };

  const handleSearch = useCallback(async (q: string) => {
    setSearchQuery(q);
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const results = await searchFuneralsAction(q, branchId);
      setSearchResults(results);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  }, [branchId]);

  const selectFuneral = (f: any) => {
    setLinkedFuneral(f);
    setDeceasedFirst(f.deceased_first_name || '');
    setDeceasedLast(f.deceased_last_name || '');
    setDateOfDeath(f.deceased_date_of_death || '');
    setSearchQuery('');
    setSearchResults([]);
  };

  const toggleOption = (optId: string) => {
    setSelectedOptions(prev => {
      const isSelected = prev.includes(optId);
      if (isSelected) return prev.filter(id => id !== optId);
      return [...prev, optId];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deceasedFirst || !deceasedLast) {
      toast.error('Dane zmarłego są wymagane');
      return;
    }
    if (!ovenId) {
      toast.error('Wybierz piec');
      return;
    }

    setLoading(true);
    try {
      await addCremationAction({
        branch_id: branchId,
        funeral_id: linkedFuneral?.id || null,
        deceased_first_name: deceasedFirst,
        deceased_last_name: deceasedLast,
        scheduled_at: new Date(scheduledAt).toISOString(),
        duration_minutes: duration,
        cremation_oven_id: ovenId, // Fix column name match
        notes,
        selected_options: selectedOptions,
        status: 'PLANNED'
      });
      toast.success('Kremacja została zaplanowana');
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Błąd zapisu kremacji');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-2xl rounded-3xl border border-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 flex items-center justify-center text-orange-600">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Nowa kremacja</h3>
              <p className="text-xs text-muted-foreground">Wypełnij formularz aby zaplanować termin</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-xl transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Section: Deceased & Link */}
          <div className="space-y-4">
            <div className="relative">
              <label className={labelClass}>Powiąż ze sprawą (opcjonalnie)</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Szukaj po nazwisku lub numerze sprawy..."
                  className={`${inputClass} pl-10`}
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                />
                {isSearching && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                )}
              </div>
              {searchResults.length > 0 && (
                <Card className="absolute z-10 w-full mt-1 border-border shadow-xl overflow-hidden animate-in slide-in-from-top-2 duration-200">
                  <div className="max-h-60 overflow-y-auto divide-y divide-border">
                    {searchResults.map(f => (
                      <button
                        key={f.id}
                        type="button"
                        className="w-full px-4 py-3 text-left hover:bg-muted flex items-center justify-between transition-colors"
                        onClick={() => selectFuneral(f)}
                      >
                        <div>
                          <p className="font-bold text-sm">{f.deceased_first_name} {f.deceased_last_name}</p>
                          <p className="text-xs text-muted-foreground">Nr: {f.funeral_number}</p>
                        </div>
                        <Badge variant="secondary" className="text-[10px]">Wybierz</Badge>
                      </button>
                    ))}
                  </div>
                </Card>
              )}
            </div>

            {linkedFuneral && (
              <div className="flex items-center justify-between p-3 rounded-2xl bg-primary/5 border border-primary/20 animate-in zoom-in-95 duration-200">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-primary">Powiązano ze sprawą</p>
                    <p className="text-sm font-medium">{linkedFuneral.deceased_first_name} {linkedFuneral.deceased_last_name}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => { setLinkedFuneral(null); setSearchQuery(''); }} className="h-8 text-xs text-destructive hover:text-destructive hover:bg-destructive/10">
                  <Trash2 className="w-3.5 h-3.5 mr-1" /> Odłącz
                </Button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Imię zmarłego</label>
                <input
                  type="text"
                  required
                  className={inputClass}
                  value={deceasedFirst}
                  onChange={(e) => setDeceasedFirst(e.target.value)}
                  disabled={!!linkedFuneral}
                />
              </div>
              <div>
                <label className={labelClass}>Nazwisko zmarłego</label>
                <input
                  type="text"
                  required
                  className={inputClass}
                  value={deceasedLast}
                  onChange={(e) => setDeceasedLast(e.target.value)}
                  disabled={!!linkedFuneral}
                />
              </div>
            </div>
          </div>

          <div className="h-px bg-border" />

          {/* Section: Scheduling */}
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Termin kremacji</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="datetime-local"
                    required
                    className={`${inputClass} pl-10`}
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Piec</label>
                <div className="grid grid-cols-1 gap-2">
                  {configLoading ? (
                    <div className="h-20 bg-muted animate-pulse rounded-xl" />
                  ) : ovens.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">Brak skonfigurowanych pieców</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {ovens.map(o => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setOvenId(o.id)}
                          className={`
                            px-4 py-2.5 rounded-2xl border-2 transition-all flex items-center gap-2
                            ${ovenId === o.id ? 'border-primary bg-primary/5 text-primary shadow-sm' : 'border-border bg-card hover:bg-muted'}
                          `}
                          style={ovenId === o.id && o.color ? { borderColor: o.color, color: o.color } : {}}
                        >
                          <div 
                            className="w-3 h-3 rounded-full shrink-0" 
                            style={{ backgroundColor: o.color || '#64748b' }} 
                          />
                          <span className="text-sm font-bold">{o.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>Czas trwania (minut)</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="number"
                    step="15"
                    min="30"
                    className={`${inputClass} pl-10`}
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value) || 120)}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Uwagi dodatkowe</label>
                <textarea
                  className={`${inputClass} resize-none h-[100px] py-3`}
                  placeholder="Wpisz dodatkowe informacje dla obsługi..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="h-px bg-border" />

          {/* Section: Options */}
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <label className={labelClass}>Usługi i opcje dodatkowe</label>
            </div>
            {configLoading ? (
              <div className="h-32 bg-muted animate-pulse rounded-2xl" />
            ) : groups.length === 0 ? (
              <div className="p-10 text-center bg-muted/20 border-2 border-dashed border-border rounded-3xl">
                <p className="text-sm text-muted-foreground">Brak zdefiniowanych grup opcji</p>
              </div>
            ) : (
              <div className="space-y-8">
                {groups.map(group => {
                  const groupOptions = options.filter(o => o.group_id === group.id);
                  if (groupOptions.length === 0) return null;

                  return (
                    <div key={group.id} className="space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-1 bg-primary rounded-full" />
                        <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{group.name}</h4>
                      </div>
                      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                        {groupOptions.map(opt => {
                          const isSelected = selectedOptions.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => toggleOption(opt.id)}
                              className={`
                                p-3 rounded-2xl border-2 transition-all text-left flex flex-col justify-between h-full relative overflow-hidden
                                ${isSelected ? 'border-primary bg-primary/5 shadow-sm' : 'bg-card border-border hover:border-primary/30'}
                              `}
                              style={isSelected && opt.color ? { borderColor: opt.color } : {}}
                            >
                              {opt.color && (
                                <div 
                                  className="absolute top-0 right-0 w-8 h-8 -mr-4 -mt-4 rotate-45"
                                  style={{ backgroundColor: opt.color }}
                                />
                              )}
                              <div className="flex items-start justify-between mb-2">
                                <div 
                                  className="w-2.5 h-2.5 rounded-full" 
                                  style={{ backgroundColor: opt.color || 'transparent' }} 
                                />
                                {isSelected && <Check className="w-3.5 h-3.5 text-primary" style={opt.color ? { color: opt.color } : {}} />}
                              </div>
                              <p className={`text-sm font-bold leading-tight mb-1 ${isSelected ? 'text-primary' : ''}`} style={isSelected && opt.color ? { color: opt.color } : {}}>{opt.name}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </form>

        <div className="p-6 border-t border-border bg-muted/30 flex items-center justify-between">
          <div className="flex gap-3 ml-auto">
            <Button variant="ghost" onClick={onClose} disabled={loading} className="rounded-xl">Anuluj</Button>
            <Button 
              onClick={handleSubmit} 
              disabled={loading || configLoading} 
              className="rounded-xl gap-2 px-8 shadow-lg shadow-primary/20"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              Zaplanuj kremację
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
