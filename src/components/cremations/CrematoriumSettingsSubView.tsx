'use client';

import { useState, useEffect } from 'react';
import { 
  Flame, 
  Plus, 
  Trash2, 
  Save, 
  LayoutGrid, 
  Check, 
  Settings2, 
  Info, 
  Palette,
  CheckCircle2,
  Circle
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { toast } from 'sonner';
import { 
  getCrematoriumConfigAction, 
  addOvenAction, 
  updateOvenAction, 
  deleteOvenAction,
  addOptionAction,
  updateOptionAction,
  deleteOptionAction,
  addGroupAction,
  updateGroupAction,
  deleteGroupAction
} from '@/modules/cremations/cremations.actions';

interface CrematoriumSettingsSubViewProps {
  branchId: string;
}

const labelClass = 'block text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5';
const inputClass = 'w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all';

export function CrematoriumSettingsSubView({ branchId }: CrematoriumSettingsSubViewProps) {
  const [loading, setLoading] = useState(true);
  const [ovens, setOvens] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [options, setOptions] = useState<any[]>([]);

  // New Oven State
  const [newOvenName, setNewOvenName] = useState('');
  const [newOvenColor, setNewOvenColor] = useState('#fb923c'); // orange-400
  
  // New Group State
  const [newGroupName, setNewGroupName] = useState('');

  // Local state for options being added to a specific group
  const [addingOptionToGroup, setAddingOptionToGroup] = useState<string | null>(null);
  const [newOptName, setNewOptName] = useState('');
  const [newOptColor, setNewOptColor] = useState('#6366f1'); // indigo-500

  useEffect(() => {
    loadConfig();
  }, [branchId]);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const data = await getCrematoriumConfigAction(branchId);
      setOvens(data.ovens);
      setGroups(data.groups);
      setOptions(data.options);
    } catch (err) {
      console.error(err);
      toast.error('Błąd ładowania ustawień');
    } finally {
      setLoading(false);
    }
  };

  const handleAddOven = async () => {
    if (!newOvenName.trim()) return;
    try {
      await addOvenAction({ 
        name: newOvenName, 
        color: newOvenColor,
        branch_id: branchId 
      });
      setNewOvenName('');
      loadConfig();
      toast.success('Dodano piec');
    } catch (err) {
      toast.error('Błąd dodawania pieca');
    }
  };

  const handleDeleteOven = async (id: string) => {
    if (!confirm('Czy na pewno chcesz usunąć ten piec?')) return;
    try {
      await deleteOvenAction(id);
      loadConfig();
      toast.success('Usunięto piec');
    } catch (err) {
      toast.error('Błąd usuwania pieca');
    }
  };

  const handleAddGroup = async () => {
    if (!newGroupName.trim()) return;
    try {
      await addGroupAction({ 
        name: newGroupName, 
        branch_id: branchId 
      });
      setNewGroupName('');
      loadConfig();
      toast.success('Utworzono grupę opcji');
    } catch (err) {
      toast.error('Błąd tworzenia grupy');
    }
  };

  const handleDeleteGroup = async (id: string) => {
    if (!confirm('Usunięcie grupy spowoduje usunięcie wszystkich jej opcji. Kontynuować?')) return;
    try {
      await deleteGroupAction(id);
      loadConfig();
      toast.success('Usunięto grupę');
    } catch (err) {
      toast.error('Błąd usuwania grupy');
    }
  };

  const handleAddOption = async (groupId: string) => {
    if (!newOptName.trim()) return;
    try {
      await addOptionAction({ 
        name: newOptName, 
        group_id: groupId,
        price: 0,
        color: newOptColor,
        is_default: false
      });
      setNewOptName('');
      setAddingOptionToGroup(null);
      loadConfig();
      toast.success('Dodano opcję');
    } catch (err) {
      toast.error('Błąd dodawania opcji');
    }
  };

  const handleToggleDefault = async (opt: any) => {
    try {
      // If setting to true, we might want to unset others in the same group (optional logic)
      await updateOptionAction(opt.id, { 
        ...opt,
        is_default: !opt.is_default 
      });
      loadConfig();
    } catch (err) {
      toast.error('Błąd aktualizacji opcji');
    }
  };

  const handleDeleteOption = async (id: string) => {
    if (!confirm('Czy na pewno chcesz usunąć tę opcję?')) return;
    try {
      await deleteOptionAction(id);
      loadConfig();
      toast.success('Usunięto opcję');
    } catch (err) {
      toast.error('Błąd usuwania opcji');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-40 bg-muted rounded-3xl" />
        <div className="h-60 bg-muted rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-10 urneo-page-enter">
      {/* Ovens Management */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 flex items-center justify-center text-orange-600">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Piece kremacyjne</h3>
              <p className="text-xs text-muted-foreground">Zarządzaj dostępną infrastrukturą krematorium</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ovens.map(oven => (
            <Card key={oven.id} className="p-5 border-border/50 relative overflow-hidden group">
              {oven.color && (
                <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: oven.color }} />
              )}
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-4">
                  <div 
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner"
                    style={{ backgroundColor: oven.color ? `${oven.color}15` : '#f1f5f9' }}
                  >
                    <Flame className="w-6 h-6" style={{ color: oven.color || '#64748b' }} />
                  </div>
                  <div>
                    <p className="font-bold text-base">{oven.name}</p>
                    <Badge variant={oven.is_active ? "success" : "secondary"} className="text-[9px] px-1.5 h-4">
                      {oven.is_active ? 'Online' : 'Wyłączony'}
                    </Badge>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => handleDeleteOven(oven.id)} className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
          
          <Card className="p-5 border-dashed border-2 bg-muted/5 flex flex-col gap-4">
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Nowy piec</label>
                <input 
                  className={inputClass}
                  placeholder="np. Piec Diamentowy"
                  value={newOvenName}
                  onChange={e => setNewOvenName(e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass}>Kolor identyfikacyjny</label>
                <div className="flex gap-2 items-center">
                  <input 
                    type="color" 
                    className="w-10 h-10 rounded-xl border-none p-0 cursor-pointer overflow-hidden" 
                    value={newOvenColor}
                    onChange={e => setNewOvenColor(e.target.value)}
                  />
                  <span className="text-xs font-mono text-muted-foreground uppercase">{newOvenColor}</span>
                </div>
              </div>
            </div>
            <Button size="sm" onClick={handleAddOven} className="w-full gap-2 rounded-xl h-11">
              <Plus className="w-4 h-4" /> Dodaj piec
            </Button>
          </Card>
        </div>
      </section>

      <div className="h-px bg-border" />

      {/* Option Groups & Options */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-600">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Grupy opcji i usług</h3>
              <p className="text-xs text-muted-foreground">Organizuj usługi dodatkowe w przejrzyste sekcje</p>
            </div>
          </div>
          <div className="flex gap-2">
            <input 
              className={`${inputClass} w-48 h-9 rounded-lg`} 
              placeholder="Nazwa nowej grupy..." 
              value={newGroupName}
              onChange={e => setNewGroupName(e.target.value)}
            />
            <Button size="sm" onClick={handleAddGroup} className="gap-2 h-9 rounded-lg">
              <Plus className="w-4 h-4" /> Dodaj grupę
            </Button>
          </div>
        </div>

        {groups.length === 0 ? (
          <div className="text-center py-20 bg-muted/20 border-2 border-dashed border-border rounded-3xl">
            <LayoutGrid className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">Brak zdefiniowanych grup opcji</p>
            <p className="text-xs text-muted-foreground/60 mt-1">Użyj pola powyżej, aby stworzyć pierwszą grupę (np. "Urny")</p>
          </div>
        ) : (
          <div className="space-y-8">
            {groups.map(group => {
              const groupOptions = options.filter(o => o.group_id === group.id);
              
              return (
                <Card key={group.id} className="p-0 border-border/50 overflow-hidden bg-card">
                  <div className="bg-muted/30 p-4 border-b border-border/50 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-6 bg-primary rounded-full" />
                      <h4 className="font-bold text-sm uppercase tracking-wider">{group.name}</h4>
                      <Badge variant="gray" className="text-[10px] font-bold">{groupOptions.length} opcji</Badge>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteGroup(group.id)} className="h-8 w-8 text-destructive hover:bg-destructive/10">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="p-5">
                    <div className="space-y-3 mb-6">
                      {groupOptions.map(opt => (
                        <div key={opt.id} className="flex items-center justify-between p-3 rounded-2xl bg-muted/20 border border-border/30 hover:bg-muted/40 transition-colors group">
                          <div className="flex items-center gap-4">
                            <div 
                              className="w-10 h-10 rounded-xl flex items-center justify-center relative shadow-sm"
                              style={{ backgroundColor: opt.color || '#e2e8f0' }}
                            >
                              <Palette className="w-5 h-5 text-white drop-shadow-sm" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm">{opt.name}</span>
                                {opt.is_default && (
                                  <Badge variant="success" className="text-[9px] px-1 h-4">Domyślna</Badge>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleToggleDefault(opt)}
                              className={`gap-2 h-8 rounded-lg ${opt.is_default ? 'text-primary' : 'text-muted-foreground'}`}
                            >
                              {opt.is_default ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                              <span className="text-[10px] font-bold uppercase">Domyślna</span>
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteOption(opt.id)} className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {addingOptionToGroup === group.id ? (
                      <div className="p-5 rounded-3xl bg-primary/5 border-2 border-primary/20 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                        <div className="grid grid-cols-1 gap-4">
                          <div className="space-y-4">
                            <div>
                              <label className={labelClass}>Nazwa opcji</label>
                              <input 
                                className={inputClass} 
                                placeholder="np. Urna Ceramiczna Klasyczna" 
                                value={newOptName}
                                onChange={e => setNewOptName(e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="space-y-4">
                            <div>
                              <label className={labelClass}>Kolor w harmonogramie</label>
                              <div className="flex gap-2 items-center">
                                <input 
                                  type="color" 
                                  className="w-12 h-12 rounded-2xl border-none p-0 cursor-pointer overflow-hidden shadow-sm" 
                                  value={newOptColor}
                                  onChange={e => setNewOptColor(e.target.value)}
                                />
                                <div className="space-y-0.5">
                                  <span className="text-sm font-mono text-muted-foreground uppercase block leading-none">{newOptColor}</span>
                                  <span className="text-[10px] text-muted-foreground italic">Kliknij, aby zmienić</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button size="sm" onClick={() => handleAddOption(group.id)} className="flex-1 h-11 rounded-xl">
                            Dodaj do grupy {group.name}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setAddingOptionToGroup(null)} className="px-6 h-11 rounded-xl">
                            Anuluj
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setAddingOptionToGroup(group.id)}
                        className="w-full h-12 rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 text-muted-foreground hover:text-primary gap-2 transition-all"
                      >
                        <Plus className="w-4 h-4" /> Dodaj nową opcję do tej grupy
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <div className="p-5 rounded-[2rem] bg-indigo-500/5 border border-indigo-500/10 flex gap-4">
        <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center shrink-0">
          <Info className="w-5 h-5 text-indigo-500" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-bold text-indigo-900">Porada dotycząca konfiguracji</p>
          <p className="text-xs text-indigo-700 leading-relaxed opacity-80">
            Podział usług na grupy (np. "Urny", "Usługi dodatkowe", "Kwiaty") ułatwia pracownikom szybki wybór podczas planowania. 
            Oznaczenie opcji jako <strong>domyślnej</strong> sprawi, że będzie ona automatycznie zaznaczona przy tworzeniu nowej kremacji, 
            co oszczędza czas przy najpopularniejszych wyborach.
          </p>
        </div>
      </div>
    </div>
  );
}

