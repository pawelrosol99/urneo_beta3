'use client';

import { useEffect, useState, useMemo } from 'react';
import { getAllCompaniesAction, getAllShopsAction, changeCompanySubscriptionAction, changeBranchIsCrematoriumAction } from '@/modules/superadmin/superadmin.actions';
import { Building2, Mail, Phone, MapPin, Search, Users, Calendar, Crown, Shield, Hexagon, Store, Flame } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { SuperadminBranchSubView } from '@/components/superadmin/SuperadminBranchSubView';
import { SuperadminShopSubView } from '@/components/superadmin/SuperadminShopSubView';

type EntityType = 'FIRM' | 'SHOP';

interface Entity {
  id: string;
  type: EntityType;
  number: string;
  nip: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  street: string;
  created_at: string;
  // Specific to Firm
  subscription?: string;
  branches?: { id: string; name: string; city: string; branch_number: string; is_crematorium?: boolean }[];
  creator?: { id: string; first_name: string; last_name: string; email: string } | null;
  // Common for roles
  roles: { id: string; user_id: string; role: string; user: { id: string; first_name: string; last_name: string; email: string; photo_url: string | null } }[];
}

export default function SuperadminCompaniesPage() {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'FIRM' | 'SHOP'>('ALL');
  
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'pracownicy' | 'oddzialy'>('info');

  const [exploringBranch, setExploringBranch] = useState<{ id: string; name: string; companyId: string } | null>(null);
  const [exploringShop, setExploringShop] = useState<{ id: string; name: string } | null>(null);

  const fetchData = () => {
    setLoading(true);
    Promise.all([getAllCompaniesAction(), getAllShopsAction()])
      .then(([companiesObj, shopsObj]) => {
        const companiesAsEntities: Entity[] = (companiesObj as any[]).map(c => ({
          id: c.id, type: 'FIRM', number: c.company_number, nip: c.nip, name: c.name,
          email: c.email, phone: c.phone, city: c.city, street: c.street, created_at: c.created_at,
          subscription: c.subscription, branches: c.branches || [], creator: c.creator, roles: c.roles || []
        }));

        const shopsAsEntities: Entity[] = (shopsObj as any[]).map(s => ({
          id: s.id, type: 'SHOP', number: s.shop_number, nip: s.nip, name: s.name,
          email: s.email, phone: s.phone, city: s.city, street: s.street, created_at: s.created_at,
          roles: s.roles || []
        }));

        const combined = [...companiesAsEntities, ...shopsAsEntities].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );

        setEntities(combined);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubscriptionChange = async (companyId: string, newSub: string) => {
    try {
      await changeCompanySubscriptionAction(companyId, newSub);
      fetchData();
    } catch (e) {
      console.error(e);
      alert('Błąd podczas zmiany subskrypcji');
    }
  };

  const handleCrematoriumToggle = async (branchId: string, is_crematorium: boolean) => {
    try {
      await changeBranchIsCrematoriumAction(branchId, is_crematorium);
      fetchData();
    } catch (e) {
      console.error(e);
      alert('Błąd podczas zmiany statusu krematorium');
    }
  };

  const filtered = useMemo(() => {
    let result = entities;
    if (filterType !== 'ALL') {
      result = result.filter(e => e.type === filterType);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((e) => 
        e.name.toLowerCase().includes(q) || 
        e.nip.toLowerCase().includes(q) ||
        e.number.toLowerCase().includes(q)
      );
    }
    return result;
  }, [entities, searchQuery, filterType]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (exploringBranch) {
    return (
      <SuperadminBranchSubView 
        branchId={exploringBranch.id}
        companyId={exploringBranch.companyId}
        branchName={exploringBranch.name}
        onBack={() => setExploringBranch(null)}
      />
    );
  }

  if (exploringShop) {
    return (
      <SuperadminShopSubView 
        shopId={exploringShop.id}
        shopName={exploringShop.name}
        onBack={() => setExploringShop(null)}
      />
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">Baza Firm i Sklepów</h1>
          </div>
          <p className="text-muted-foreground text-sm">Zarządzaj firmami, oddziałami i samodzielnymi sklepami.</p>
        </div>
        <div className="w-full sm:w-72 relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <Search className="w-4 h-4" />
          </div>
          <Input 
            placeholder="Szukaj po nazwie firmy/sklepu..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex gap-2 bg-card p-1.5 rounded-2xl border border-border overflow-x-auto shadow-sm">
        {[
          { id: 'ALL', label: 'Wszystkie' },
          { id: 'FIRM', label: 'Tylko Firmy (Agnacje)' },
          { id: 'SHOP', label: 'Tylko Sklepy' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => { setFilterType(t.id as any); setExpandedId(null); }}
            className={[
              'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap',
              filterType === t.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filtered.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-2xl border border-border">
            <Building2 className="w-12 h-12 mx-auto text-muted-foreground opacity-30 mb-3" />
            <p className="text-muted-foreground font-medium">Brak wyników spełniających kryteria</p>
          </div>
        ) : (
          filtered.map((entity) => {
            const isExpanded = expandedId === entity.id;
            // distinct users
            const employeeCount = [...new Set(entity.roles.map(r => r.user_id))].length;

            return (
              <div 
                key={entity.id} 
                className={['rounded-2xl border transition-all duration-200 overflow-hidden', isExpanded ? 'border-primary shadow-md' : 'border-border bg-card hover:border-primary/40 focus-within:border-primary/40'].join(' ')}
                style={!isExpanded ? { boxShadow: 'var(--shadow-card)' } : {}}
              >
                <button 
                  onClick={() => {
                    setExpandedId(isExpanded ? null : entity.id);
                    if (!isExpanded) setActiveTab('info');
                  }}
                  className={['w-full flex items-center justify-between gap-4 p-4 text-left transition-colors', isExpanded ? 'bg-primary/[0.03]' : 'bg-transparent'].join(' ')}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                      {entity.type === 'FIRM' ? <Hexagon className="w-6 h-6 text-primary" /> : <Store className="w-6 h-6 text-green-600" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h3 className="text-base font-bold text-foreground truncate">{entity.name}</h3>
                        <Badge variant="secondary" className="bg-transparent border-border text-muted-foreground text-[10px] px-1.5 py-0 h-5 font-mono hidden sm:inline-flex">{entity.nip}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground truncate flex items-center gap-3">
                        <span>{entity.city}</span>
                        {entity.type === 'FIRM' && (
                          <span className="hidden sm:inline-flex items-center gap-1.5">
                            <span className="w-1 h-1 rounded-full bg-muted-foreground" /> 
                            {entity.branches?.length || 0} {(entity.branches?.length || 0) === 1 ? 'oddział' : (entity.branches?.length || 0) > 4 ? 'oddziałów' : 'oddziały'}
                          </span>
                        )}
                        <span className="hidden sm:inline-flex items-center gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-muted-foreground" /> 
                          {employeeCount} {employeeCount === 1 ? 'pracownik' : 'pracowników'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={entity.type === 'SHOP' ? 'secondary' : 'primary'} className="hidden md:inline-flex">
                      {entity.type === 'FIRM' ? entity.subscription : 'SKLEP'}
                    </Badge>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-border bg-card">
                    <div className="px-5 pt-5 pb-1 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex gap-2 bg-muted/30 p-1.5 rounded-2xl border border-border shadow-none overflow-x-auto">
                        {[
                          { id: 'info', label: 'Informacje', icon: <Building2 className="w-4 h-4" /> },
                          { id: 'pracownicy', label: `Pracownicy (${employeeCount})`, icon: <Users className="w-4 h-4" /> },
                          ...(entity.type === 'FIRM' ? [{ id: 'oddzialy', label: `Oddziały (${entity.branches?.length || 0})`, icon: <MapPin className="w-4 h-4" /> }] : []),
                        ].map((t) => (
                          <button
                            key={t.id}
                            onClick={() => setActiveTab(t.id as any)}
                            className={['flex shrink-0 items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap', activeTab === t.id ? 'bg-background text-foreground shadow-sm border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-muted'].join(' ')}
                          >
                            {t.icon}
                            {t.label}
                          </button>
                        ))}
                      </div>
                      
                      {entity.type === 'SHOP' && (
                        <div>
                          <Button 
                            variant="primary" 
                            size="sm" 
                            className="h-9 text-xs font-semibold px-4 rounded-xl shadow-sm"
                            onClick={() => setExploringShop({ id: entity.id, name: entity.name })}
                          >
                            <Store className="w-4 h-4" />
                            Wejdź do sklepu
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      {activeTab === 'info' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <Card className="shadow-none border-border bg-muted/20">
                            <CardHeader title={entity.type === "FIRM" ? "Dane Firmy" : "Dane Sklepu"} />
                            <div className="p-4 pt-0 grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">NIP</p>
                                <p className="font-medium text-sm font-mono">{entity.nip}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Numer w systemie</p>
                                <p className="font-medium text-sm font-mono text-primary">{entity.number}</p>
                              </div>
                              <div className="col-span-2">
                                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> E-mail</p>
                                <p className="font-medium text-sm">{entity.email}</p>
                              </div>
                              <div className="col-span-2">
                                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Telefon</p>
                                <p className="font-medium text-sm">{entity.phone}</p>
                              </div>
                              <div className="col-span-2">
                                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Adres</p>
                                <p className="font-medium text-sm">{entity.street}, {entity.city}</p>
                              </div>
                              <div className="col-span-2">
                                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Utworzono</p>
                                <p className="font-medium text-sm">{new Date(entity.created_at).toLocaleDateString()}</p>
                              </div>
                              {entity.type === 'FIRM' && (
                                <div className="col-span-2 mt-4 pt-4 border-t border-border">
                                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5"><Crown className="w-3.5 h-3.5" /> Subskrypcja (Zmień)</p>
                                  <select 
                                    className="w-full text-sm bg-background border border-border rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
                                    value={entity.subscription || 'FIRMA'}
                                    onChange={(e) => handleSubscriptionChange(entity.id, e.target.value)}
                                  >
                                    <option value="FIRMA">FIRMA</option>
                                    <option value="KREMATORIUM">KREMATORIUM</option>
                                    <option value="FIRMA+KREMATORIUM">FIRMA + KREMATORIUM</option>
                                  </select>
                                </div>
                              )}
                            </div>
                          </Card>
                          
                          {entity.creator && (
                            <Card className="shadow-none border-border bg-muted/20 h-fit">
                              <CardHeader title="Utworzono przez" />
                              <div className="p-4 pt-0 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold">
                                  {entity.creator.first_name[0]}{entity.creator.last_name[0]}
                                </div>
                                <div>
                                  <p className="text-sm font-semibold">{entity.creator.first_name} {entity.creator.last_name}</p>
                                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                    <Crown className="w-3 h-3 text-amber-500" /> Twórca Konta
                                  </p>
                                </div>
                              </div>
                            </Card>
                          )}
                        </div>
                      )}

                      {activeTab === 'pracownicy' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {entity.roles.map((r) => (
                            <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border hover:bg-muted transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                                  {r.user?.photo_url ? (
                                    <img src={r.user.photo_url} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    `${r.user?.first_name?.[0] || '?'}${r.user?.last_name?.[0] || '?'}`
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium truncate">{r.user?.first_name} {r.user?.last_name}</p>
                                  <p className="text-xs text-muted-foreground truncate">{r.user?.email}</p>
                                </div>
                              </div>
                              <Badge variant={r.role === 'ADMIN' ? 'primary' : 'default'} className="scale-90 font-mono tracking-wider">{r.role}</Badge>
                            </div>
                          ))}
                        </div>
                      )}

                      {activeTab === 'oddzialy' && entity.type === 'FIRM' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                          {entity.branches?.map((b) => (
                            <button
                              key={b.id}
                              onClick={() => setExploringBranch({ id: b.id, name: b.name, companyId: entity.id })}
                              className="group p-4 bg-muted/30 border border-border hover:border-primary/50 hover:bg-primary/5 rounded-2xl text-left transition-all"
                            >
                              <div className="flex items-center gap-3 mb-2">
                                <div className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                                  <Building2 className="w-5 h-5 text-primary" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-foreground truncate">{b.name}</p>
                                  <p className="text-xs font-mono text-muted-foreground truncate">{b.branch_number}</p>
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground flex items-center gap-1.5 mb-3">
                                <MapPin className="w-3.5 h-3.5" />
                                {b.city}
                              </p>

                              <div className="mt-2 mb-3 max-w-fit" onClick={(e) => e.stopPropagation()}>
                                <label className="flex items-center gap-2 cursor-pointer group/toggle p-1 rounded-md hover:bg-muted transition-colors">
                                  <input 
                                    type="checkbox" 
                                    className="hidden" 
                                    checked={b.is_crematorium || false}
                                    onChange={(e) => handleCrematoriumToggle(b.id, e.target.checked)}
                                  />
                                  <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${b.is_crematorium ? 'bg-orange-500 border-orange-500 text-white' : 'bg-transparent border-border text-transparent group-hover/toggle:border-orange-500/50'}`}>
                                    <Flame className="w-3.5 h-3.5" />
                                  </div>
                                  <span className="text-xs font-semibold text-muted-foreground select-none">Oznacz jako Krematorium</span>
                                </label>
                              </div>

                              <div className="w-full py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-lg text-center opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                Wejdź do oddziału 
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
