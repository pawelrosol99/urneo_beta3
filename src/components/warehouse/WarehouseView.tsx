'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AddProductForm } from './AddProductForm';
import {
  LayoutGrid, Table as TableIcon, Plus, X, Package,
  Search, ShoppingCart, Globe, Building2, ChevronRight, ChevronDown, Filter, Layers
} from 'lucide-react';
import type { InventoryItem, CategoryGroup, Category } from '@/types';
import { getWarehouseViewDataAction } from '@/modules/products/products.actions';
import { runDeduped } from '@/lib/inflight-promise';

type WarehouseBundle = {
  inventory: InventoryItem[];
  groups: CategoryGroup[];
  categories: Category[];
  total?: number;
};

type ViewMode = 'grid' | 'table';

interface WarehouseViewProps {
  ownerType: 'SHOP' | 'BRANCH';
  ownerId: string;
  shopId?: string;
  branchId?: string;
  companyId?: string;
  isShop?: boolean;
  canEdit?: boolean;
  hideQuantity?: boolean;
  onAddToCart?: (productId: string) => void;
}

export function WarehouseView({ ownerType, ownerId, shopId, branchId, companyId, isShop, canEdit, hideQuantity, onAddToCart }: WarehouseViewProps) {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 40;
  
  // Expanded states for the sidebar tree
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const [allGroups, setAllGroups] = useState<CategoryGroup[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedGroup, selectedCategory, selectedSubcategory]);

  const load = useCallback(async () => {
    try {
      const catalogCompanyId = companyId || branchId || undefined;
      const key = `${ownerType}\t${ownerId}\t${catalogCompanyId ?? ''}\t${debouncedSearch}\t${selectedGroup}\t${selectedCategory}\t${selectedSubcategory}\t${page}`;
      const bundle = await runDeduped('warehouse-bundle', key, () =>
        getWarehouseViewDataAction(ownerType, ownerId, catalogCompanyId, {
          search: debouncedSearch || undefined,
          groupId: selectedGroup !== 'all' ? selectedGroup : undefined,
          categoryId: selectedCategory !== 'all' ? selectedCategory : undefined,
          subcategoryId: selectedSubcategory !== 'all' ? selectedSubcategory : undefined,
          page,
          pageSize,
        })
      );
      setInventory(bundle.inventory);
      setAllGroups(bundle.groups);
      setAllCategories(bundle.categories);
      setTotal(bundle.total ?? bundle.inventory.length);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [
    ownerType,
    ownerId,
    companyId,
    branchId,
    debouncedSearch,
    selectedGroup,
    selectedCategory,
    selectedSubcategory,
    page,
  ]);

  useEffect(() => { load(); }, [load]);

  const groups = useMemo<CategoryGroup[]>(() => {
    return [...allGroups].sort((a, b) => a.name.localeCompare(b.name, 'pl'));
  }, [allGroups]);

  const toggleGroup = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedGroups(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCategory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedCategories(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const filtered = inventory;

  // Derived tree for the sidebar
  const getCategoriesForGroup = (groupId: string) => allCategories
    .filter(c => c.group_id === groupId && !c.parent_id)
    .sort((a, b) => a.name.localeCompare(b.name, 'pl'));

  const getSubcategories = (parentId: string) => allCategories
    .filter(c => c.parent_id === parentId)
    .sort((a, b) => a.name.localeCompare(b.name, 'pl'));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (addOpen && canEdit) {
    return (
      <AddProductForm
        onAdded={load}
        onCancel={() => setAddOpen(false)}
        shopId={shopId}
        branchId={branchId}
        companyId={companyId}
        isShop={isShop}
      />
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      
      {/* ── Left Sidebar (Categories Tree) ─────────────────────── */}
      <div className="w-full lg:w-72 shrink-0 flex flex-col gap-4">
        
        {/* Search */}
        <div className="relative bg-card rounded-2xl shadow-sm border border-border p-1.5 flex items-center">
          <Search className="absolute left-4 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Szukaj produktów..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-transparent text-sm focus:outline-none text-foreground placeholder-muted-foreground"
          />
        </div>

        {/* Categories Tree */}
        <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden flex flex-col max-h-[calc(100vh-12rem)]">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-muted/20">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              Katalog
            </h3>
            <Badge variant="gray" className="text-[10px]">{inventory.length}</Badge>
          </div>
          
          <div className="overflow-y-auto p-3 flex flex-col gap-0.5 scrollbar-thin scrollbar-thumb-border">
            <button
              onClick={() => { setSelectedGroup('all'); setSelectedCategory('all'); setSelectedSubcategory('all'); }}
              className={`flex items-center justify-between w-full px-3 py-2 text-sm rounded-xl transition-colors ${
                selectedGroup === 'all' ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              <span>Wszystkie produkty</span>
            </button>

            {groups.map(group => {
              const cats = getCategoriesForGroup(group.id);
              const isGroupActive = selectedGroup === group.id && selectedCategory === 'all';
              const isExpanded = expandedGroups[group.id] || selectedGroup === group.id;

              return (
                <div key={group.id} className="flex flex-col mt-1">
                  <div className={`flex items-center w-full rounded-xl transition-colors ${isGroupActive ? 'bg-primary/10 text-primary' : 'hover:bg-muted/50'}`}>
                    <button 
                      onClick={(e) => toggleGroup(group.id, e)}
                      className="p-2 text-muted-foreground hover:text-foreground shrink-0"
                    >
                      {cats.length > 0 ? (isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />) : <div className="w-3.5" />}
                    </button>
                    <button
                      className={`flex-1 text-left py-2 pr-3 text-sm font-medium ${isGroupActive ? 'text-primary' : 'text-foreground'}`}
                      onClick={() => { setSelectedGroup(group.id); setSelectedCategory('all'); setSelectedSubcategory('all'); setExpandedGroups(p => ({ ...p, [group.id]: true })); }}
                    >
                      {group.name}
                    </button>
                    {group.is_products_type && (
                      <span className="mr-3 text-[9px] rounded px-1.5 py-0.5 font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 uppercase tracking-wider">Prod</span>
                    )}
                  </div>

                  {/* Categories */}
                  {isExpanded && cats.length > 0 && (
                    <div className="flex flex-col ml-4 pl-2 border-l border-border/50 mt-1 mb-2 gap-0.5">
                      {cats.map(cat => {
                        const subcats = getSubcategories(cat.id);
                        const isCatActive = selectedCategory === cat.id && selectedSubcategory === 'all';
                        const isCatExpanded = expandedCategories[cat.id] || selectedCategory === cat.id;

                        return (
                          <div key={cat.id} className="flex flex-col">
                            <div className={`flex items-center w-full rounded-lg transition-colors ${isCatActive ? 'bg-primary/10 text-primary' : 'hover:bg-muted/50'}`}>
                              <button 
                                onClick={(e) => toggleCategory(cat.id, e)}
                                className="p-1.5 text-muted-foreground/50 hover:text-muted-foreground shrink-0"
                              >
                                {subcats.length > 0 ? (isCatExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />) : <div className="w-3" />}
                              </button>
                              <button
                                className={`flex items-center gap-1.5 flex-1 py-1.5 pr-2 text-xs ${isCatActive ? 'font-semibold text-primary' : 'font-medium text-muted-foreground hover:text-foreground'}`}
                                onClick={() => { setSelectedGroup(group.id); setSelectedCategory(cat.id); setSelectedSubcategory('all'); setExpandedCategories(p => ({ ...p, [cat.id]: true })); }}
                              >
                                {cat.is_global ? <Globe className="w-3 h-3 opacity-50" /> : <Building2 className="w-3 h-3 opacity-50" />}
                                {cat.name}
                              </button>
                            </div>

                            {/* Subcategories */}
                            {isCatExpanded && subcats.length > 0 && (
                              <div className="flex flex-col ml-3 pl-3 border-l border-border/50 mt-1 mb-1 gap-0.5">
                                {subcats.map(sub => {
                                  const isSubActive = selectedSubcategory === sub.id;
                                  return (
                                    <button
                                      key={sub.id}
                                      onClick={() => { setSelectedGroup(group.id); setSelectedCategory(cat.id); setSelectedSubcategory(sub.id); }}
                                      className={`flex items-center gap-1.5 w-full px-2 py-1.5 text-xs rounded-md transition-colors ${
                                        isSubActive ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                                      }`}
                                    >
                                      {sub.name}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Main Content Area ──────────────────────────────── */}
      <div className="flex-1 flex flex-col gap-5">
        
        {/* Top Header Bar */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">
              {selectedGroup === 'all' ? 'Wszystkie produkty' : groups.find(g => g.id === selectedGroup)?.name}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Znaleziono {total} {total === 1 ? 'produkt' : total >= 2 && total <= 4 ? 'produkty' : 'produktów'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex gap-1 bg-card rounded-xl p-1 shadow-sm border border-border">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}
                title="Siatka"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors ${viewMode === 'table' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}
                title="Tabela"
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
            {canEdit && (
              <Button size="sm" onClick={() => setAddOpen(true)} className="gap-1.5 shadow-sm hidden sm:flex">
                <Plus className="w-4 h-4" />
                Nowy produkt
              </Button>
            )}
            {canEdit && (
              <Button size="icon" onClick={() => setAddOpen(true)} className="shadow-sm sm:hidden">
                <Plus className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
        {total > pageSize && (
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Poprzednia
            </Button>
            <span className="text-xs text-muted-foreground">
              Strona {page} / {Math.max(1, Math.ceil(total / pageSize))}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= Math.ceil(total / pageSize)}
              onClick={() => setPage((p) => p + 1)}
            >
              Następna
            </Button>
          </div>
        )}

        {/* Empty State */}
        {filtered.length === 0 && (
          <div className="flex-1 flex items-center justify-center p-8 bg-card rounded-3xl border border-border">
            <div className="text-center max-w-sm">
              <div className="w-16 h-16 bg-muted/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-muted-foreground/50" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Brak wyników</h3>
              <p className="text-sm text-muted-foreground mt-1 mb-6">
                Nie znaleziono produktów spełniających wybrane kryteria wyszukiwania. Upewnij się, że kategoria lub zapytanie są poprawne.
              </p>
              <Button variant="outline" onClick={() => { setSearch(''); setSelectedGroup('all'); }}>
                Wyczyść filtry
              </Button>
            </div>
          </div>
        )}

        {/* Grid View */}
        {viewMode === 'grid' && filtered.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 auto-rows-max">
            {filtered.map((item) => {
              const p = item.product!;
              const inStock = item.quantity > 0;
              return (
                <div key={item.id} className="group relative bg-card border border-border shadow-sm rounded-2xl overflow-hidden hover:shadow-card hover:-translate-y-0.5 transition-all duration-300 flex flex-col">
                  {/* Image area */}
                  <div className="aspect-[4/3] bg-muted/30 relative overflow-hidden flex items-center justify-center p-4">
                    {p.photo_url ? (
                      <img src={p.photo_url} alt={p.name} className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal transform group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <Package className="w-12 h-12 text-muted-foreground/20" />
                    )}
                    <div className="absolute top-3 right-3">
                      {!hideQuantity ? (
                        <Badge variant={inStock ? 'success' : 'destructive'} className="shadow-sm backdrop-blur-md bg-background/80">
                          {item.quantity} szt.
                        </Badge>
                      ) : (
                        <Badge variant={inStock ? 'success' : 'destructive'} className="shadow-sm backdrop-blur-md bg-background/80">
                          {inStock ? 'Dostępny' : 'Niedostępny'}
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {/* Content area */}
                  <div className="p-4 flex flex-col flex-1 border-t border-border/50 bg-gradient-to-b from-transparent to-muted/10">
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-primary/70 mb-1.5">
                      {p.category?.name || 'Inne'}
                    </div>
                    <h3 className="font-semibold text-sm leading-snug text-foreground line-clamp-2 mb-3">
                      {p.name}
                    </h3>
                    
                    <div className="mt-auto flex items-end justify-between">
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-0.5 font-medium">{p.product_number}</p>
                        <p className="font-bold text-lg text-foreground">
                          {p.sale_price.toFixed(2)} <span className="text-sm font-medium text-muted-foreground">zł</span>
                        </p>
                      </div>
                      
                      {onAddToCart && inStock && (
                        <Button 
                          size="icon" 
                          variant="secondary" 
                          onClick={() => onAddToCart(p.id)}
                          className="w-8 h-8 rounded-full shadow-sm hover:bg-primary hover:text-primary-foreground transform active:scale-95 transition-all"
                          title="Dodaj do koszyka"
                        >
                          <ShoppingCart className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Table View */}
        {viewMode === 'table' && filtered.length > 0 && (
          <div className="bg-card rounded-2xl shadow-card overflow-hidden border border-border">
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap">
                <thead>
                  <tr className="border-b border-border bg-muted/20">
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3.5">Produkt</th>
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3.5">Kategoria</th>
                    <th className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3.5">Cena sprzedaży</th>
                    {!hideQuantity && <th className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3.5">Stan magazynowy</th>}
                    {onAddToCart && <th className="px-5 py-3.5 w-16" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((item) => {
                    const p = item.product!;
                    const inStock = item.quantity > 0;
                    return (
                      <tr key={item.id} className="hover:bg-muted/30 transition-colors group">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-muted/50 flex items-center justify-center overflow-hidden shrink-0 border border-border">
                              {p.photo_url
                                ? <img src={p.photo_url} alt="" className="w-full h-full object-cover" />
                                : <Package className="w-5 h-5 text-muted-foreground/40" />
                              }
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground">{p.name}</p>
                              <p className="text-xs text-muted-foreground font-mono mt-0.5">{p.product_number}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5">
                              {p.category && !p.category.is_global && (
                                <Building2 className="w-3 h-3 text-amber-500/70 shrink-0" />
                              )}
                              <span className="text-sm text-foreground font-medium">{p.category?.name || '-'}</span>
                            </div>
                            <span className="text-[11px] text-muted-foreground">{p.category_group?.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <span className="font-semibold text-foreground">{p.sale_price.toFixed(2)} zł</span>
                        </td>
                        {!hideQuantity && (
                          <td className="px-5 py-3 text-right">
                            <Badge variant={inStock ? 'success' : 'destructive'} className="font-medium shadow-sm">
                              {item.quantity} szt.
                            </Badge>
                          </td>
                        )}
                        {onAddToCart && (
                          <td className="px-5 py-3 text-right">
                            <Button 
                              size="sm" 
                              variant={inStock ? "secondary" : "ghost"} 
                              disabled={!inStock}
                              onClick={() => { if (inStock) onAddToCart(p.id); }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity gap-1.5 rounded-lg"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              Dodaj
                            </Button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
