'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Calendar, Clock, Flame, Check, Trash2, ChevronDown, ChevronUp, User, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { toast } from 'sonner';
import { getCrematoriumConfigAction, addCremationAction } from '@/modules/cremations/cremations.actions';
import { getPartnerCompaniesPagedAction } from '@/modules/partners/partners.actions';
import type { PartnerCompany } from '@/modules/partners/partners.actions';

interface AddCremationFormProps {
  branchId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

const labelClass = 'block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1';
const inputClass = 'w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all';

export function AddCremationForm({ branchId, onSuccess, onCancel }: AddCremationFormProps) {
  const [loading, setLoading] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);
  const [ovens, setOvens] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [options, setOptions] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);

  // Form State
  const [selectedPartner, setSelectedPartner] = useState<PartnerCompany | null>(null);
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [ovenId, setOvenId] = useState('');
  const [assignedUserId, setAssignedUserId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);

  // Search Partners
  const [partnerQuery, setPartnerQuery] = useState('');
  const [partnerResults, setPartnerResults] = useState<PartnerCompany[]>([]);
  const [isSearchingPartners, setIsSearchingPartners] = useState(false);

  useEffect(() => {
    loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  const loadConfig = async () => {
    try {
      setConfigLoading(true);
      const { ovens: o, groups: g, options: opts, employees: e } = await getCrematoriumConfigAction(branchId);
      setOvens(o);
      setGroups(g);
      setOptions(opts);
      setEmployees(e);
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

  const handlePartnerSearch = useCallback(async (q: string) => {
    setPartnerQuery(q);
    if (q.length < 3) {
      setPartnerResults([]);
      return;
    }
    setIsSearchingPartners(true);
    try {
      const { data } = await getPartnerCompaniesPagedAction({
        branchId,
        search: q,
        pageSize: 5
      });
      setPartnerResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearchingPartners(false);
    }
  }, [branchId]);

  const toggleOption = (group: any, optId: string) => {
    setSelectedOptions(prev => {
      const groupOptions = options.filter(o => o.group_id === group.id).map(o => o.id);
      const otherGroupOptions = prev.filter(id => !groupOptions.includes(id));
      
      if (prev.includes(optId)) {
        return prev.filter(id => id !== optId);
      }
      return [...otherGroupOptions, optId];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ovenId) {
      toast.error('Wybierz piec');
      return;
    }

    setLoading(true);
    try {
      await addCremationAction({
        branch_id: branchId,
        partner_company_id: selectedPartner?.id || null,
        scheduled_at: new Date(scheduledAt).toISOString(),
        assigned_user_id: assignedUserId,
        cremation_oven_id: ovenId,
        notes,
        selected_options: selectedOptions,
        status: 'PLANNED'
      });
      toast.success('Kremacja została zaplanowana');
      onSuccess();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Błąd zapisu kremacji');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-border/50 shadow-xl overflow-hidden animate-in slide-in-from-top-4 duration-300 bg-card/50 backdrop-blur-sm p-0 mb-6 border-2 border-primary/10">
      <div className="bg-primary/5 px-6 py-4 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black">Planowanie nowej kremacji</h3>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Wybierz termin, firmę oraz parametry usługi</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onCancel} className="rounded-xl h-9 w-9">
          <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Core Info */}
          <div className="lg:col-span-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Scheduling & Oven */}
              <div className="space-y-6">
                <div className="p-4 rounded-2xl bg-muted/20 border border-border/50 space-y-4">
                  <div>
                    <label className={labelClass}>Termin kremacji</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                      <input
                        type="datetime-local"
                        required
                        className={`${inputClass} pl-10 h-11 border-none bg-background shadow-sm`}
                        value={scheduledAt}
                        onChange={(e) => setScheduledAt(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Oven Selection */}
                <div className="p-4 rounded-2xl bg-muted/20 border border-border/50">
                  <label className={labelClass}>Wybór pieca</label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {ovens.map(o => {
                      const isSelected = ovenId === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setOvenId(o.id)}
                          className={`
                            px-4 py-2 rounded-xl transition-all flex items-center gap-2 border-2
                            ${isSelected ? 'opacity-100 scale-105 border-primary bg-primary/5 shadow-md' : 'opacity-60 border-transparent bg-background hover:opacity-80'}
                          `}
                          style={isSelected && o.color ? { borderColor: o.color, color: o.color } : {}}
                        >
                          <div 
                            className="w-2.5 h-2.5 rounded-full shrink-0" 
                            style={{ backgroundColor: o.color || '#64748b' }} 
                          />
                          <span className="text-xs font-black">{o.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Employee Selection */}
                <div className="p-4 rounded-2xl bg-muted/20 border border-border/50">
                  <label className={labelClass}>Przypisz pracownika</label>
                  <div className="flex flex-wrap gap-3 mt-3">
                    {employees.map(emp => {
                      const isSelected = assignedUserId === emp.id;
                      return (
                        <div key={emp.id} className="group/emp relative">
                          <button
                            type="button"
                            onClick={() => setAssignedUserId(isSelected ? null : emp.id)}
                            className={`
                              w-12 h-12 rounded-2xl overflow-hidden border-2 transition-all
                              ${isSelected ? 'border-primary ring-4 ring-primary/10 scale-110 opacity-100 shadow-lg' : 'border-transparent opacity-60 hover:opacity-100 hover:scale-105'}
                            `}
                          >
                            {emp.photo_url ? (
                              <img src={emp.photo_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full bg-muted flex items-center justify-center text-muted-foreground uppercase font-bold text-xs">
                                {emp.first_name[0]}{emp.last_name[0]}
                              </div>
                            )}
                          </button>
                          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 px-2 py-1 bg-foreground text-background text-[9px] font-bold rounded-md opacity-0 group-hover/emp:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-30">
                            {emp.first_name} {emp.last_name}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Partner Search */}
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-muted/20 border border-border/50 h-full flex flex-col">
                  <label className={labelClass}>Firma Współpracująca</label>
                  
                  {selectedPartner ? (
                    <div className="mt-2 p-4 rounded-xl bg-primary/5 border border-primary/20 flex flex-col items-center text-center gap-3 animate-in fade-in zoom-in-95">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-black text-sm">{selectedPartner.name}</p>
                        {selectedPartner.city && <p className="text-[10px] text-muted-foreground font-bold uppercase">{selectedPartner.city}</p>}
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => { setSelectedPartner(null); setPartnerQuery(''); }} 
                        className="h-8 text-[10px] font-bold text-destructive hover:bg-destructive/10 rounded-lg w-full"
                      >
                         Zmień firmę
                      </Button>
                    </div>
                  ) : (
                    <div className="relative mt-2 flex-1">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                          type="text"
                          placeholder="Szukaj firmy (min. 3 znaki)..."
                          className={`${inputClass} pl-10 h-11 bg-background`}
                          value={partnerQuery}
                          onChange={(e) => handlePartnerSearch(e.target.value)}
                        />
                        {isSearchingPartners && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        )}
                      </div>
                      
                      {partnerResults.length > 0 && (
                        <Card className="absolute z-60 w-full mt-2 border-border shadow-2xl overflow-hidden animate-in slide-in-from-top-2">
                          <div className="max-h-60 overflow-y-auto divide-y divide-border">
                            {partnerResults.map(p => (
                              <button
                                key={p.id}
                                type="button"
                                className="w-full px-4 py-3 text-left hover:bg-primary/5 flex items-center justify-between transition-colors group"
                                onClick={() => setSelectedPartner(p)}
                              >
                                <div>
                                  <p className="font-bold text-sm group-hover:text-primary transition-colors flex items-center gap-2">
                                    {p.name}
                                    {p.is_urneo_user && (
                                      <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/10 text-[8px] font-black text-primary border border-primary/20">
                                        URNEO APP
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground font-bold uppercase">{p.city || 'Brak miasta'} • {p.nip || 'Brak NIP'}</p>
                                </div>
                                <Check className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                              </button>
                            ))}
                          </div>
                        </Card>
                      )}

                      {partnerQuery.length >= 3 && partnerResults.length === 0 && !isSearchingPartners && (
                        <div className="mt-4 text-center p-6 border-2 border-dashed border-border rounded-xl">
                          <p className="text-xs text-muted-foreground font-bold">Brak wyników dla &quot;{partnerQuery}&quot;</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Options / Services */}
          <div className="lg:col-span-4 lg:border-l border-border/50 lg:pl-8 flex flex-col gap-6">
            <div>
              <label className={labelClass}>Usługi i Opcje dodatkowe</label>
              <div className="mt-4 space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {configLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-2xl" />)}
                  </div>
                ) : groups.length === 0 ? (
                  <div className="text-center p-10 border-2 border-dashed border-border rounded-2xl">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Brak grup opcji</p>
                  </div>
                ) : (
                  groups.map(group => {
                    const groupOps = options.filter(o => o.group_id === group.id);
                    if (groupOps.length === 0) return null;

                    return (
                      <div key={group.id} className="space-y-2">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-1 h-3 bg-primary rounded-full" />
                          <h4 className="text-[10px] font-black uppercase tracking-tighter text-muted-foreground">{group.name}</h4>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
                          {groupOps.map(opt => {
                            const isSelected = selectedOptions.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleOption(group, opt.id)}
                                className={`
                                  p-3 rounded-xl border-2 transition-all text-left flex flex-col justify-between h-full relative overflow-hidden group/btn
                                  ${isSelected ? 'opacity-100 border-primary bg-primary/5 shadow-md' : 'opacity-60 border-transparent bg-muted/30 hover:opacity-80'}
                                `}
                                style={isSelected && opt.color ? { borderColor: opt.color } : {}}
                              >
                                <div className="flex items-start justify-between">
                                  <span className={`text-[10px] font-black leading-tight truncate ${isSelected ? 'text-primary' : ''}`} style={isSelected && opt.color ? { color: opt.color } : {}}>
                                    {opt.name}
                                  </span>
                                  {isSelected && <Check className="w-3 h-3 text-primary shrink-0" style={opt.color ? { color: opt.color } : {}} />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Notes moved here */}
            <div className="mt-auto pt-6 border-t border-border/50">
              <button 
                type="button"
                onClick={() => setNotesExpanded(!notesExpanded)}
                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors group"
              >
                {notesExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3 group-hover:translate-y-0.5 transition-transform" />}
                Uwagi dodatkowe
              </button>
              {notesExpanded && (
                <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                  <textarea
                    className={`${inputClass} resize-none h-[120px] py-4 bg-muted/20 border-none shadow-inner`}
                    placeholder="Wpisz dodatkowe informacje..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-border/50 flex items-center justify-between">
          <p className="text-[10px] text-muted-foreground font-medium italic">
            * Numer kremacji zostanie wygenerowany automatycznie po zapisaniu
          </p>
          <div className="flex gap-4">
            <Button variant="ghost" type="button" onClick={onCancel} disabled={loading} className="rounded-xl h-11 px-6 font-bold">
              Anuluj
            </Button>
            <Button 
              type="submit" 
              disabled={loading || configLoading} 
              className="rounded-xl h-11 px-10 shadow-lg shadow-primary/25 font-black uppercase tracking-widest text-xs gap-2"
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
      </form>
    </Card>
  );
}

