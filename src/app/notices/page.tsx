'use client';

import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  getNoticesAction,
  getNoticeCategoriesAction,
  getNoticeSubcategoriesAction,
  addNoticeAction,
  type Notice,
  type NoticeCategory,
  type NoticeSubcategory,
} from '@/modules/notices/notices.actions';
import { formatDateTimePL } from '@/lib/format';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { uploadNoticeImageAction } from '@/modules/upload/upload.actions';
import {
  Plus,
  Search,
  Tag,
  Clock,
  X,
  ChevronRight,
  LayoutGrid,
  List,
  ImagePlus,
  Mail,
  Phone,
  MapPin,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

type ViewMode = 'cards' | 'table';
type SortKey = 'title_asc' | 'title_desc' | 'price_asc' | 'price_desc';

const inpCls = 'rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary placeholder:text-muted-foreground';

function NoticesContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [categories, setCategories] = useState<NoticeCategory[]>([]);
  const [subcategories, setSubcategories] = useState<NoticeSubcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterSubcategory, setFilterSubcategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [sortBy, setSortBy] = useState<SortKey>('title_asc');
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [expandedNoticeId, setExpandedNoticeId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category_id: '',
    subcategory_id: '',
    price: '',
    email: '',
    phone: '',
    city: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('add') === '1' && user) setFormOpen(true);
  }, [searchParams, user]);

  useEffect(() => {
    if (filterCategory && filterSubcategory)
      setExpandedCategories((prev) => new Set(prev).add(filterCategory));
  }, [filterCategory, filterSubcategory]);

  useEffect(() => {
    if (categories.length > 0)
      setExpandedCategories((prev) => (prev.size === 0 ? new Set(categories.map((c) => c.id)) : prev));
  }, [categories]);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        email: user.email ?? '',
        phone: user.phone ?? '',
        city: user.city ?? '',
      }));
    }
  }, [user]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [cats, subcats, nots] = await Promise.all([
        getNoticeCategoriesAction(),
        getNoticeSubcategoriesAction(),
        getNoticesAction({
          categoryId: filterCategory || undefined,
          subcategoryId: filterSubcategory || undefined,
          query: searchQuery || undefined,
        }),
      ]);
      setCategories(cats);
      setSubcategories(subcats);
      setNotices(nots);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filterCategory, filterSubcategory, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formSubcategories = subcategories.filter((s) => s.category_id === form.category_id);

  const sortedNotices = useMemo(() => {
    const list = [...notices];
    if (sortBy === 'title_asc') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === 'title_desc') list.sort((a, b) => b.title.localeCompare(a.title));
    if (sortBy === 'price_asc') list.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    if (sortBy === 'price_desc') list.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    return list;
  }, [notices, sortBy]);

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectCategory = (catId: string, subId?: string) => {
    setFilterCategory(catId);
    setFilterSubcategory(subId ?? '');
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.category_id || !form.subcategory_id || !form.email) {
      toast.error('Wypełnij wymagane pola');
      return;
    }
    try {
      setSubmitting(true);
      let imageUrl: string | null = null;
      if (imageFile) {
        const fd = new FormData();
        fd.append('file', imageFile);
        imageUrl = await uploadNoticeImageAction(fd);
      }
      const formData = new FormData();
      formData.append('title', form.title);
      formData.append('description', form.description);
      formData.append('category_id', form.category_id);
      formData.append('subcategory_id', form.subcategory_id);
      formData.append('email', form.email);
      if (form.phone) formData.append('phone', form.phone);
      if (form.city) formData.append('city', form.city);
      if (form.price) formData.append('price', form.price);
      if (imageUrl) formData.append('image_url', imageUrl);
      await addNoticeAction(formData);
      toast.success('Ogłoszenie dodane');
      setFormOpen(false);
      setForm({ title: '', description: '', category_id: '', subcategory_id: '', price: '', email: form.email, phone: form.phone, city: form.city });
      setImageFile(null);
      setImagePreview(null);
      loadData();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Błąd');
    } finally {
      setSubmitting(false);
    }
  };

  const categoryBreadcrumb = useMemo(() => {
    if (!filterCategory) return null;
    const cat = categories.find((c) => c.id === filterCategory);
    if (!cat) return null;
    if (filterSubcategory) {
      const sub = subcategories.find((s) => s.id === filterSubcategory);
      return sub ? [cat.name, sub.name] : [cat.name];
    }
    return [cat.name];
  }, [filterCategory, filterSubcategory, categories, subcategories]);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-6 flex gap-6 items-start">
        {/* Lewa kolumna – kategorie (wyrównana do góry) */}
        <aside className="w-56 lg:w-64 shrink-0 hidden sm:block sticky top-24">
          <Card padding="none" className="border border-border overflow-hidden max-h-[calc(100vh-8rem)] flex flex-col">
            <div className="p-3 border-b border-border">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Kategorie</h2>
            </div>
            <nav className="p-2 flex-1 overflow-y-auto min-h-0">
              <button
                type="button"
                onClick={() => selectCategory('')}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  !filterCategory ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'
                }`}
              >
                Wszystkie
              </button>
              {categories.map((cat) => {
                const subs = subcategories.filter((s) => s.category_id === cat.id);
                const isExpanded = expandedCategories.has(cat.id);
                const isCatSelected = filterCategory === cat.id && !filterSubcategory;
                return (
                  <div key={cat.id} className="mt-0.5">
                    <div className="flex items-center min-w-0">
                      <button
                        type="button"
                        onClick={() => subs.length && toggleCategory(cat.id)}
                        className="p-1 rounded-lg text-muted-foreground hover:text-foreground shrink-0"
                      >
                        <ChevronRight className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => selectCategory(cat.id)}
                        className={`flex-1 text-left px-2 py-2 rounded-xl text-sm font-medium truncate transition-colors ${
                          isCatSelected ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'
                        }`}
                      >
                        {cat.name}
                      </button>
                    </div>
                    {isExpanded && subs.length > 0 && (
                      <div className="ml-6 pl-2 border-l border-border space-y-0.5 mt-1">
                        {subs.map((sub) => {
                          const isSubSelected = filterSubcategory === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => selectCategory(cat.id, sub.id)}
                              className={`block w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                isSubSelected ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted'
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
            </nav>
          </Card>
        </aside>

        <main className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Pasek: wyszukiwarka, widok, sort, dodaj */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Szukaj..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                className={`w-full h-10 pl-9 pr-4 ${inpCls}`}
              />
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl border border-border bg-muted/30">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'cards' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                title="Karty"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'table' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                title="Tabela"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className={`h-10 px-3 ${inpCls} min-w-[140px]`}
            >
              <option value="title_asc">Nazwa A→Z</option>
              <option value="title_desc">Nazwa Z→A</option>
              <option value="price_asc">Cena ↑</option>
              <option value="price_desc">Cena ↓</option>
            </select>
            {user && (
              <Button onClick={() => setFormOpen((o) => !o)} size="sm" className="gap-2 h-10">
                <Plus className="w-4 h-4" />
                Dodaj
              </Button>
            )}
          </div>

          {/* Ścieżka kategorii nad listą */}
          {categoryBreadcrumb && categoryBreadcrumb.length > 0 && (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Kategorie</span>
              {' › '}
              {categoryBreadcrumb.join(' › ')}
            </p>
          )}

          {/* Mobile: kategorie */}
          <div className="flex flex-wrap gap-2 sm:hidden">
            <select
              value={filterCategory}
              onChange={(e) => { setFilterCategory(e.target.value); setFilterSubcategory(''); }}
              className={`h-9 px-3 ${inpCls} min-w-[120px]`}
            >
              <option value="">Wszystkie</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {filterCategory && subcategories.filter((s) => s.category_id === filterCategory).length > 0 && (
              <select
                value={filterSubcategory}
                onChange={(e) => setFilterSubcategory(e.target.value)}
                className={`h-9 px-3 ${inpCls} min-w-[120px]`}
              >
                <option value="">Podkategoria</option>
                {subcategories.filter((s) => s.category_id === filterCategory).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            )}
          </div>

          {/* Formularz dodawania – w kolumnach, zwarty */}
          {user && formOpen && (
            <Card padding="md" className="border border-border">
              <form onSubmit={handleSubmitNotice} className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-foreground">Nowe ogłoszenie</h3>
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">Zdjęcie</label>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-muted/30 text-xs text-muted-foreground hover:bg-muted cursor-pointer">
                          <ImagePlus className="w-3.5 h-3.5" /> Wybierz
                          <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                        </label>
                        {imagePreview && (
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-border shrink-0">
                            <img src={imagePreview} alt="" className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    </div>
                    <Input
                      label="Tytuł *"
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="np. Sprzedam rower"
                      className={`${inpCls} py-1.5 text-sm`}
                    />
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">Opis *</label>
                      <textarea
                        required
                        rows={2}
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        className={`w-full ${inpCls} resize-none py-1.5 text-sm`}
                        placeholder="Krótki opis..."
                      />
                    </div>
                    <Input
                      label="Cena (zł)"
                      type="number"
                      step="0.01"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="0.00"
                      className={`${inpCls} py-1.5 text-sm`}
                    />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1.5">Kategoria *</label>
                      <div className="flex flex-wrap gap-1.5">
                        {categories.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setForm({ ...form, category_id: c.id, subcategory_id: '' })}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                              form.category_id === c.id ? 'bg-primary text-primary-foreground border-primary' : 'border-border bg-muted/30 hover:bg-muted'
                            }`}
                          >
                            {c.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    {form.category_id && formSubcategories.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1.5">Podkategoria *</label>
                        <div className="flex flex-wrap gap-1.5">
                          {formSubcategories.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setForm({ ...form, subcategory_id: s.id })}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                                form.subcategory_id === s.id ? 'bg-primary text-primary-foreground border-primary' : 'border-border bg-muted/30 hover:bg-muted'
                              }`}
                            >
                              {s.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="border-t border-border pt-2">
                      <span className="block text-xs font-medium text-foreground mb-1.5">Kontakt</span>
                      <div className="grid grid-cols-1 gap-2">
                        <Input label="E-mail *" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`${inpCls} py-1.5 text-sm`} />
                        <Input label="Telefon" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="123 456 789" className={`${inpCls} py-1.5 text-sm`} />
                        <Input label="Miasto" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Warszawa" className={`${inpCls} py-1.5 text-sm`} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" size="sm" onClick={() => setFormOpen(false)}>Anuluj</Button>
                  <Button type="submit" size="sm" loading={submitting}>Opublikuj</Button>
                </div>
              </form>
            </Card>
          )}

          {!user && (
            <p className="text-sm text-muted-foreground">Zaloguj się, aby dodać ogłoszenie.</p>
          )}

          {/* Lista ogłoszeń */}
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : sortedNotices.length === 0 ? (
            <Card padding="lg" className="border border-border border-dashed text-center">
              <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <Tag className="w-7 h-7 text-muted-foreground" />
              </div>
              <h3 className="text-base font-semibold text-foreground">Brak ogłoszeń</h3>
              <p className="text-muted-foreground text-sm mt-1">Zmień filtry lub dodaj pierwsze ogłoszenie.</p>
            </Card>
          ) : viewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {sortedNotices.map((notice) => (
                <Link key={notice.id} href={`/notices/${notice.id}`} className="group block">
                  <Card padding="none" className="border border-border overflow-hidden hover:border-primary/50 transition-colors">
                    <div className="aspect-[4/3] bg-muted/30 relative overflow-hidden">
                      {notice.image_url ? (
                        <img src={notice.image_url} alt="" className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Tag className="w-12 h-12 text-muted-foreground/40" />
                        </div>
                      )}
                      <div className="absolute top-2 left-2 flex gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-background/90 text-[10px] font-medium text-foreground border border-border">
                          {notice.notice_categories?.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-background/80 text-[10px] text-muted-foreground border border-border">
                          {notice.notice_subcategories?.name}
                        </span>
                      </div>
                      {notice.price != null && (
                        <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-primary text-primary-foreground text-sm font-bold tabular-nums">
                          {notice.price} zł
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">{notice.title}</h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{notice.description}</p>
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-border text-[11px] text-muted-foreground">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatDateTimePL(notice.created_at)}</span>
                        <span className="font-mono">{notice.notice_number}</span>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Card padding="none" className="border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="w-14 sm:w-16 py-2 pl-3 pr-1" />
                      <th className="text-left py-2 px-3 font-semibold text-foreground">Tytuł</th>
                      <th className="text-right py-2 px-3 font-semibold text-foreground whitespace-nowrap">Miasto</th>
                      <th className="text-right py-2 px-3 font-semibold text-foreground whitespace-nowrap">Cena</th>
                      <th className="w-9 py-2 px-1" />
                    </tr>
                  </thead>
                  <tbody>
                    {sortedNotices.map((notice) => {
                      const isExpanded = expandedNoticeId === notice.id;
                      return (
                        <React.Fragment key={notice.id}>
                          <tr
                            key={notice.id}
                            onClick={() => setExpandedNoticeId((id) => (id === notice.id ? null : notice.id))}
                            className="border-b border-border last:border-b-0 hover:bg-muted/20 transition-colors cursor-pointer"
                          >
                            <td className="py-2 pl-3 pr-1 align-middle w-14 sm:w-16">
                              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden bg-muted/30 border border-border shrink-0">
                                {notice.image_url ? (
                                  <img src={notice.image_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Tag className="w-5 h-5 text-muted-foreground/50" />
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="py-2 px-3">
                              <span className="font-medium text-foreground line-clamp-1">{notice.title}</span>
                            </td>
                            <td className="py-2 px-3 text-right text-muted-foreground whitespace-nowrap">
                              {notice.city ?? '—'}
                            </td>
                            <td className="py-2 px-3 text-right font-semibold text-primary tabular-nums whitespace-nowrap">
                              {notice.price != null ? `${notice.price} zł` : '—'}
                            </td>
                            <td className="py-2 px-1 align-middle">
                              {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr key={`${notice.id}-exp`} className="bg-muted/10">
                              <td colSpan={5} className="p-0 align-top">
                                <div className="px-3 sm:px-4 py-4 border-b border-border">
                                  <div className="flex flex-col md:flex-row md:items-stretch gap-4 min-h-[120px] w-full">
                                    <div className="flex flex-col flex-1 min-w-0">
                                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Opis</p>
                                      <p className="text-sm text-foreground whitespace-pre-wrap">{notice.description}</p>
                                      {notice.image_url && (
                                        <div className="mt-3 rounded-xl overflow-hidden border border-border max-w-xs">
                                          <img src={notice.image_url} alt="" className="w-full h-auto object-contain max-h-48" />
                                        </div>
                                      )}
                                      <p className="text-xs text-muted-foreground mt-auto pt-3">
                                        <strong className="text-foreground">Nr ogłoszenia:</strong> {notice.notice_number} · {formatDateTimePL(notice.created_at)}
                                      </p>
                                    </div>
                                    <div className="flex flex-col md:ml-auto md:shrink-0 md:text-right">
                                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Kontakt</p>
                                      <div className="space-y-2 flex flex-col md:items-end">
                                        <p className="text-sm">
                                          <strong className="text-foreground">Kategoria:</strong>{' '}
                                          {notice.notice_categories?.name} {notice.notice_subcategories?.name && `/ ${notice.notice_subcategories.name}`}
                                        </p>
                                        <a href={`mailto:${notice.email}`} className="flex items-center gap-2 text-sm text-primary hover:underline">
                                          <Mail className="w-4 h-4 shrink-0" />
                                          <strong>{notice.email}</strong>
                                        </a>
                                        {notice.phone && (
                                          <a href={`tel:${notice.phone}`} className="flex items-center gap-2 text-sm text-primary hover:underline">
                                            <Phone className="w-4 h-4 shrink-0" />
                                            <strong>{notice.phone}</strong>
                                          </a>
                                        )}
                                        {notice.city && (
                                          <p className="flex items-center gap-2 text-sm text-foreground">
                                            <MapPin className="w-4 h-4 shrink-0 text-muted-foreground" />
                                            <strong>{notice.city}</strong>
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}

export default function NoticesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <NoticesContent />
    </Suspense>
  );
}
