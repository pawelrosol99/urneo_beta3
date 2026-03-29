'use client';

import { useState } from 'react';
import { 
  FileText, 
  Users, 
  Package, 
  Files, 
  User, 
  Building2, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { Cremation } from '@/modules/cremations/cremations.actions';
import { updateCremationFullAction, getCrematoriumConfigAction } from '@/modules/cremations/cremations.actions';
import { getBranchUsersAction } from '@/modules/users/users.actions';
import { toast } from 'sonner';
import { Input } from '@/components/ui/Input';
import { Search } from 'lucide-react';
import { useEffect } from 'react';

interface CremationExpandedContentProps {
  cremation: Cremation;
  branchId: string;
  onUpdate: () => void;
}

type Tab = 'summary' | 'data' | 'products' | 'documents';

export function CremationExpandedContent({ cremation, branchId, onUpdate }: CremationExpandedContentProps) {
  const [activeTab, setActiveTab] = useState<Tab>('summary');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({
    scheduled_at: cremation.scheduled_at,
    cremation_number: cremation.cremation_number,
    cremation_oven_id: cremation.cremation_oven_id,
    assigned_user_id: cremation.assigned_user_id,
    partner_company_id: cremation.partner_company_id,
    notes: cremation.notes,
    selected_options: cremation.selected_options?.map(so => so.option.id) || [],
    payment_method: cremation.payment_method,
  });

  const tabs = [
    { id: 'summary', label: 'Podsumowanie', icon: <FileText className="w-4 h-4" /> },
    { id: 'data', label: 'Dane', icon: <Users className="w-4 h-4" /> },
    { id: 'products', label: 'Produkty i Usługi', icon: <Package className="w-4 h-4" /> },
    { id: 'documents', label: 'Dokumenty', icon: <Files className="w-4 h-4" /> },
  ];

  const handleUpdatePayment = async (method: string) => {
    try {
      setIsUpdating(true);
      await updateCremationFullAction(cremation.id, { payment_method: method });
      toast.success('Zaktualizowano metodę płatności');
      onUpdate();
    } catch (err) {
    } finally {
      setIsUpdating(false);
    }
  };

  const [ovens, setOvens] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [options, setOptions] = useState<any[]>([]);

  useEffect(() => {
    if (isEditing) {
      getCrematoriumConfigAction(branchId).then(config => {
        setOvens(config.ovens);
        setOptions(config.options);
      });
      getBranchUsersAction(branchId).then(setEmployees);
    }
  }, [isEditing, branchId]);

  const handleSaveEdit = async () => {
    try {
      setIsUpdating(true);
      await updateCremationFullAction(cremation.id, editForm);
      toast.success('Kremacja zaktualizowana');
      setIsEditing(false);
      onUpdate();
    } catch (err) {
      toast.error('Błąd zapisu');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="bg-muted/30 border-t border-border/50 animate-in fade-in slide-in-from-top-2 duration-300">
      {/* Tabs Navigation */}
      <div className="flex gap-1 p-2 bg-card/50 border-b border-border/50 overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={(e) => { e.stopPropagation(); setActiveTab(tab.id as Tab); }}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap
              ${activeTab === tab.id ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}
            `}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
        <div className="ml-auto pr-2">
          {isEditing ? (
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSaveEdit} loading={isUpdating}>Zapisz</Button>
              <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)}>Anuluj</Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" className="rounded-xl font-bold" onClick={() => setIsEditing(true)}>Edytuj</Button>
          )}
        </div>
      </div>

        {activeTab === 'summary' && (
          <div className="space-y-6">
            {isEditing ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-4 space-y-4 border-primary/20 bg-primary/5">
                  <h4 className="text-[10px] font-black uppercase text-primary tracking-widest">Planowanie</h4>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <Input 
                        label="Nr Kremacji" 
                        value={editForm.cremation_number || ''} 
                        onChange={e => setEditForm({ ...editForm, cremation_number: e.target.value })} 
                      />
                      <Input 
                        label="Data i Godzina" 
                        type="datetime-local" 
                        value={editForm.scheduled_at ? new Date(editForm.scheduled_at).toISOString().slice(0, 16) : ''} 
                        onChange={e => setEditForm({ ...editForm, scheduled_at: new Date(e.target.value).toISOString() })} 
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-muted-foreground uppercase">Piec</label>
                      <div className="flex flex-wrap gap-2">
                        {ovens.map(o => (
                          <button
                            key={o.id}
                            onClick={() => setEditForm({ ...editForm, cremation_oven_id: o.id })}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all border ${editForm.cremation_oven_id === o.id ? 'bg-primary text-primary-foreground border-primary scale-105' : 'bg-muted/50 opacity-60 grayscale'}`}
                          >
                            {o.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>

                <Card className="p-4 space-y-4 border-border/40">
                   <h4 className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Obsługa</h4>
                   <div className="flex flex-wrap gap-2">
                      {employees.map(e => (
                        <div 
                          key={e.id}
                          onClick={() => setEditForm({ ...editForm, assigned_user_id: e.id === editForm.assigned_user_id ? null : e.id })}
                          className={`group relative cursor-pointer transition-all ${editForm.assigned_user_id === e.id ? 'scale-110' : 'opacity-60 grayscale'}`}
                        >
                          <div className={`w-10 h-10 rounded-full border-2 overflow-hidden bg-muted flex items-center justify-center transition-all ${editForm.assigned_user_id === e.id ? 'border-primary ring-2 ring-primary/20' : 'border-transparent'}`}>
                            {e.photo_url ? (
                              <img src={e.photo_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-primary text-[10px] font-black">{e.first_name?.[0]}{e.last_name?.[0]}</span>
                            )}
                          </div>
                          <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground px-2 py-1 rounded text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 shadow-lg border">
                            {e.first_name} {e.last_name}
                          </div>
                        </div>
                      ))}
                   </div>
                </Card>

                <Card className="p-4 space-y-4 border-border/40 md:col-span-2">
                   <h4 className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Uwagi</h4>
                   <textarea 
                     className="w-full min-h-[100px] bg-muted/30 border border-border rounded-xl p-3 text-sm font-medium focus:ring-2 ring-primary/20 outline-none transition-all"
                     value={editForm.notes || ''}
                     onChange={e => setEditForm({ ...editForm, notes: e.target.value })}
                     placeholder="Dodatkowe uwagi do kremacji..."
                   />
                </Card>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Summary Details */}
                <Card className="p-4 space-y-4 border-border/40">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase text-muted-foreground tracking-widest">
                    <Clock className="w-3 h-3" /> Harmonogram
                  </div>
                  <div>
                    <h4 className="font-black text-lg">
                      {new Date(cremation.scheduled_at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
                    </h4>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <Calendar className="w-3 h-3" /> {new Date(cremation.scheduled_at).toLocaleDateString('pl-PL')}
                    </p>
                  </div>
                </Card>

                <Card className="p-4 space-y-4 border-border/40">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase text-muted-foreground tracking-widest">
                    <Building2 className="w-3 h-3" /> Piec i Obsługa
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black text-sm text-primary">{cremation.oven?.name || '---'}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground mt-0.5">MOC: 100%</p>
                    </div>
                    {cremation.assigned_user && (
                      <div className="flex items-center gap-2 bg-muted/50 p-1.5 rounded-xl border border-border/50">
                        <div className="w-6 h-6 rounded-full border border-border overflow-hidden bg-card flex items-center justify-center">
                          {cremation.assigned_user.photo_url ? (
                            <img src={cremation.assigned_user.photo_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[8px] font-black uppercase text-primary">
                              {cremation.assigned_user.first_name?.[0]}{cremation.assigned_user.last_name?.[0]}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-black uppercase">{cremation.assigned_user.first_name}</span>
                      </div>
                    )}
                  </div>
                </Card>

                <Card className="p-4 space-y-4 border-border/40">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase text-muted-foreground tracking-widest">
                    <CreditCard className="w-3 h-3" /> Płatność
                  </div>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Metoda:</span>
                      <Badge variant="gray" className="text-[10px] uppercase font-black tracking-tighter">{cremation.payment_method || 'Nie ustalono'}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Status:</span>
                      <Badge variant={cremation.payment_status === 'PAID' ? 'success' : 'secondary'} className="text-[10px] uppercase font-black tracking-tighter">
                        {cremation.payment_status === 'PAID' ? 'Opłacono' : 'Oczekuje'}
                      </Badge>
                    </div>
                  </div>
                </Card>

                {cremation.notes && (
                  <Card className="p-4 space-y-2 border-border/40 md:col-span-2 lg:col-span-3 bg-primary/[0.02]">
                    <div className="text-[9px] font-black uppercase text-muted-foreground tracking-[0.2em]">Uwagi dodatkowe</div>
                    <p className="text-xs font-medium leading-relaxed italic text-foreground/80">{cremation.notes}</p>
                  </Card>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'data' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Deceased Section */}
            <div className="space-y-4">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-primary">Szczegóły Zmarłego</h5>
              <div className="grid grid-cols-2 gap-4 bg-card/40 p-4 rounded-2xl border border-border/40">
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Imię i Nazwisko</span>
                  <p className="text-sm font-black">{cremation.deceased_first_name} {cremation.deceased_last_name}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Data urodzenia</span>
                  <p className="text-sm font-bold">{cremation.deceased_date_of_birth || '---'}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Pesel / Dowód</span>
                  <p className="text-sm font-bold">{cremation.death_certificate_number || '---'}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Adres zamieszkania</span>
                  <p className="text-xs font-bold">{cremation.deceased_street}, {cremation.deceased_postal_code} {cremation.deceased_city}</p>
                </div>
              </div>
            </div>

            {/* Applicant Section */}
            <div className="space-y-4">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-primary">Osoba Zlecająca</h5>
              <div className="grid grid-cols-2 gap-4 bg-card/40 p-4 rounded-2xl border border-border/40">
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Imię i Nazwisko</span>
                  <p className="text-sm font-black">{cremation.commissioning_first_name} {cremation.commissioning_last_name}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Telefon</span>
                  <p className="text-sm font-bold flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-muted-foreground" />
                    {cremation.commissioning_phone || '---'}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Email</span>
                  <p className="text-sm font-bold flex items-center gap-1.5">
                    <Mail className="w-3 h-3 text-muted-foreground" />
                    {cremation.commissioning_email || '---'}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Adres</span>
                  <p className="text-xs font-bold">{cremation.commissioning_street}, {cremation.commissioning_postal_code} {cremation.commissioning_city}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-primary">Wybrane opcje i usługi</h5>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-[9px] font-bold text-muted-foreground uppercase">Suma brutto</p>
                  <p className="text-xl font-black text-primary">
                    {cremation.selected_options?.reduce((sum, so) => sum + (so.option.price || 0), 0).toFixed(2)} zł
                  </p>
                </div>
                <Button size="sm" variant="outline" className="h-9 rounded-xl gap-2 font-black border-primary/20 text-primary hover:bg-primary/5">
                  Edytuj <ExternalLink className="w-3 h-3" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {isEditing ? (
                 <div className="col-span-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Compact Option Columns as requested */}
                    {Array.from(new Set(options.map(o => o.group_name))).map(group => (
                       <Card key={group} className="p-3 bg-muted/20 border-border/30">
                          <h6 className="text-[9px] font-black uppercase tracking-widest mb-3 text-primary/70">{group || 'Inne'}</h6>
                          <div className="flex flex-col gap-1.5">
                             {options.filter(o => o.group_name === group).map(o => {
                               const isSelected = editForm.selected_options.includes(o.id);
                               return (
                                 <button
                                   key={o.id}
                                   onClick={() => {
                                     const newSelected = editForm.selected_options.filter((id: string) => 
                                       options.find(opt => opt.id === id)?.group_name !== group
                                     );
                                     setEditForm({ ...editForm, selected_options: [...newSelected, o.id] });
                                   }}
                                   className={`text-left p-2 rounded-xl text-[10px] font-bold transition-all border flex items-center justify-between ${isSelected ? 'bg-primary text-primary-foreground border-primary' : 'bg-card opacity-60'}`}
                                 >
                                    <span>{o.name}</span>
                                    {isSelected && <CheckCircle2 className="w-3 h-3" />}
                                 </button>
                               );
                             })}
                          </div>
                       </Card>
                    ))}
                 </div>
              ) : (
                cremation.selected_options?.map(so => (
                  <div key={so.option.id} className="p-3 rounded-2xl bg-card border border-border/50 flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: so.option.color ? `${so.option.color}20` : '#f1f5f9' }}
                      >
                        <CheckCircle2 className="w-4 h-4" style={{ color: so.option.color || '#64748b' }} />
                      </div>
                      <span className="text-xs font-bold">{so.option.name}</span>
                    </div>
                    <span className="text-xs font-black">{so.option.price?.toFixed(2)} zł</span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-6 border-t border-border/50 flex flex-wrap gap-4">
               <div>
                  <label className="text-[9px] font-bold text-muted-foreground uppercase block mb-2">Metoda płatności</label>
                  <div className="flex gap-2">
                    {['GOTÓWKA', 'PRZELEW', 'KARTA'].map(m => (
                      <button
                        key={m}
                        onClick={() => isEditing ? setEditForm({...editForm, payment_method: m}) : handleUpdatePayment(m)}
                        disabled={isUpdating}
                        className={`
                          px-4 py-2 rounded-xl text-[10px] font-black transition-all border-2
                          ${(isEditing ? editForm.payment_method : cremation.payment_method) === m ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted'}
                        `}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="flex flex-col items-center justify-center py-20 bg-muted/20 border-2 border-dashed border-border rounded-3xl text-muted-foreground">
            <Files className="w-12 h-12 mb-3 opacity-20" />
            <p className="font-medium text-lg">Brak załączonych dokumentów</p>
            <p className="text-sm">Funkcja przesyłania dokumentów w przygotowaniu</p>
          </div>
        )}
    </div>
  );
}
