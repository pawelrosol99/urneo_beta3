'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { getAllCompaniesAction, getAllShopsAction } from '@/modules/superadmin/superadmin.actions';
import { Building2, Store, Search, Hexagon, MapPin, Users, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import dynamic from 'next/dynamic';
import { BranchPreviewPanel } from '@/components/superadmin/BranchPreviewPanel';

const CompanyCommandCenter = dynamic(() => import('@/components/superadmin/CompanyCommandCenter'), { ssr: false });
const SuperadminShopSubView = dynamic(() => import('@/components/superadmin/SuperadminShopSubView').then(m => ({ default: m.SuperadminShopSubView })), { ssr: false });

interface Company {
  id: string; type: 'FIRM'; company_number: string; nip: string; name: string;
  email: string; phone: string; city: string; street: string; created_at: string;
  subscription: string;
  branches: { id: string; name: string; city: string; branch_number: string }[];
  roles: { user_id: string }[];
}
interface Shop {
  id: string; type: 'SHOP'; shop_number: string; nip: string; name: string;
  email: string; city: string; created_at: string;
  roles: { user_id: string }[];
}
type Entity = Company | Shop;

type PreviewBranch = { id: string; name: string; companyId: string; companyName: string } | null;
type PreviewShop   = { id: string; name: string } | null;

export default function SuperadminCompaniesPage() {
  const [entities, setEntities]           = useState<Entity[]>([]);
  const [loading, setLoading]             = useState(true);
  const [search, setSearch]               = useState('');
  const [filter, setFilter]               = useState<'ALL' | 'FIRM' | 'SHOP'>('ALL');
  const [openCompanyId, setOpenCompanyId] = useState<string | null>(null);
  const [previewBranch, setPreviewBranch] = useState<PreviewBranch>(null);
  const [previewShop, setPreviewShop]     = useState<PreviewShop>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [companies, shops] = await Promise.all([getAllCompaniesAction(), getAllShopsAction()]);
      const c: Company[] = (companies as any[]).map(x => ({ ...x, type: 'FIRM' as const }));
      const s: Shop[]    = (shops    as any[]).map(x => ({ ...x, type: 'SHOP' as const }));
      setEntities([...c, ...s].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    let r = entities;
    if (filter !== 'ALL') r = r.filter(e => e.type === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter(e => e.name.toLowerCase().includes(q) || e.nip.toLowerCase().includes(q) || (e.type === 'FIRM' ? e.company_number : (e as Shop).shop_number).toLowerCase().includes(q));
    }
    return r;
  }, [entities, search, filter]);

  // ── Branch preview mode ──────────────────────────────────────────────────
  if (previewBranch) {
    return (
      <BranchPreviewPanel
        branchId={previewBranch.id}
        companyId={previewBranch.companyId}
        branchName={previewBranch.name}
        companyName={previewBranch.companyName}
        onBack={() => setPreviewBranch(null)}
      />
    );
  }

  // ── Shop preview mode ────────────────────────────────────────────────────
  if (previewShop) {
    return (
      <div className="space-y-0">
        <SuperadminShopSubView shopId={previewShop.id} shopName={previewShop.name} onBack={() => setPreviewShop(null)} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <Building2 className="w-5 h-5 text-primary" />
            <h1 className="text-xl font-semibold text-foreground">Baza Firm i Sklepów</h1>
          </div>
          <p className="text-sm text-muted-foreground">{entities.length} podmiotów w systemie</p>
        </div>
        <div className="w-full sm:w-64 relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"><Search className="w-3.5 h-3.5" /></div>
          <Input placeholder="Szukaj..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 text-sm" />
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Wszystkie',  val: entities.length },
          { label: 'Firmy',      val: entities.filter(e => e.type === 'FIRM').length },
          { label: 'Sklepy',     val: entities.filter(e => e.type === 'SHOP').length },
        ].map(s => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{s.val}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Filter tabs ── */}
      <div className="flex gap-1.5 bg-muted/30 p-1 rounded-xl border border-border w-fit">
        {(['ALL','FIRM','SHOP'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={['px-4 py-1.5 rounded-lg text-xs font-semibold transition-all',
              filter === f ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            ].join(' ')}
          >
            {f === 'ALL' ? 'Wszystkie' : f === 'FIRM' ? 'Firmy' : 'Sklepy'}
          </button>
        ))}
      </div>

      {/* ── Empty ── */}
      {filtered.length === 0 && (
        <div className="text-center py-16 bg-card rounded-xl border border-border">
          <Building2 className="w-10 h-10 mx-auto text-muted-foreground opacity-30 mb-3" />
          <p className="text-sm text-muted-foreground">Brak wyników</p>
        </div>
      )}

      {/* ── List ── */}
      <div className="space-y-2">
        {filtered.map(entity => {
          const isFirm = entity.type === 'FIRM';
          const empCount = [...new Set(entity.roles.map(r => r.user_id))].length;

          return (
            <button
              key={entity.id}
              onClick={() => {
                if (isFirm) setOpenCompanyId(entity.id);
                else setPreviewShop({ id: entity.id, name: entity.name });
              }}
              className="w-full flex items-center gap-4 p-3.5 rounded-xl border border-border bg-card hover:border-primary/40 hover:bg-primary/[0.02] transition-all text-left group"
            >
              {/* Icon */}
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                {isFirm ? <Hexagon className="w-5 h-5 text-primary" /> : <Store className="w-5 h-5 text-primary" />}
              </div>

              {/* Name + meta */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{entity.name}</span>
                  <Badge variant={isFirm ? 'primary' : 'secondary'} className="text-[10px] h-4 px-1.5">
                    {isFirm ? (entity as Company).subscription || 'FIRMA' : 'SKLEP'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {entity.nip} · {entity.city}
                  {isFirm && (
                    <span className="hidden sm:inline">
                      {' · '}
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{(entity as Company).branches?.length || 0} oddziałów</span>
                    </span>
                  )}
                </p>
              </div>

              {/* Employees count */}
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
                <Users className="w-3.5 h-3.5" /> {empCount}
              </div>

              {/* Date */}
              <div className="hidden md:block text-right shrink-0">
                <p className="text-xs text-muted-foreground">{new Date(entity.created_at).toLocaleDateString('pl-PL')}</p>
              </div>

              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
            </button>
          );
        })}
      </div>

      {/* ── Company Command Center modal ── */}
      {openCompanyId && (
        <CompanyCommandCenter
          companyId={openCompanyId}
          onClose={() => setOpenCompanyId(null)}
          onEnterBranch={branch => {
            // Znajdź companyName
            const company = entities.find(e => e.id === openCompanyId);
            setOpenCompanyId(null);
            setPreviewBranch({ ...branch, companyId: openCompanyId!, companyName: company?.name || '' });
          }}
          onRefresh={load}
        />
      )}
    </div>
  );
}
