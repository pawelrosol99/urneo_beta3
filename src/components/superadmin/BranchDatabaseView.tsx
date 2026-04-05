'use client';

import { useState, useEffect, useCallback } from 'react';
import { getBranchDatabaseAction, updateBranchTableRowAction, deleteBranchTableRowAction } from '@/modules/superadmin/superadmin.actions';
import { ShoppingCart, Clock, Users, Umbrella, Flower2, Trash2, Check, X, Loader2, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { toast } from 'sonner';

type SubTab = 'orders' | 'sessions' | 'employees' | 'leaves' | 'funerals';

const SUB_TABS: { id: SubTab; label: string; icon: React.ReactNode }[] = [
  { id: 'orders',    label: 'Zamówienia',   icon: <ShoppingCart className="w-3.5 h-3.5" /> },
  { id: 'sessions',  label: 'Sesje pracy',  icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'employees', label: 'Pracownicy',   icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'leaves',    label: 'Urlopy',       icon: <Umbrella className="w-3.5 h-3.5" /> },
  { id: 'funerals',  label: 'Pogrzeby',     icon: <Flower2 className="w-3.5 h-3.5" /> },
];

interface CellProps {
  value: string | number | null;
  type?: 'text' | 'date' | 'select';
  options?: string[];
  onSave: (val: string) => void;
}

function EditableCell({ value, type = 'text', options, onSave }: CellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value ?? ''));
  const [saving, setSaving] = useState(false);

  const displayVal = value === null || value === undefined || value === '' ? '—' : String(value);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      setEditing(false);
    } finally { setSaving(false); }
  };

  if (editing) {
    return (
      <td className="px-3 py-2 min-w-[120px]">
        <div className="flex items-center gap-1">
          {type === 'select' && options ? (
            <select
              autoFocus
              value={draft}
              onChange={e => setDraft(e.target.value)}
              className="w-full text-xs border border-primary rounded px-1 py-0.5 bg-background focus:outline-none"
            >
              {options.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : (
            <input
              autoFocus
              type={type}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false); }}
              className="w-full text-xs border border-primary rounded px-1 py-0.5 bg-background focus:outline-none"
            />
          )}
          <button onClick={handleSave} className="text-primary hover:text-primary/80 shrink-0" disabled={saving}>
            {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
          </button>
          <button onClick={() => setEditing(false)} className="text-muted-foreground hover:text-foreground shrink-0">
            <X className="w-3 h-3" />
          </button>
        </div>
      </td>
    );
  }

  return (
    <td
      className="px-3 py-2 text-xs text-foreground cursor-pointer hover:bg-primary/5 group relative"
      onClick={() => setEditing(true)}
      title="Kliknij aby edytować"
    >
      <span className="group-hover:underline decoration-dashed">{displayVal}</span>
    </td>
  );
}

function fmt(d: string | null) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('pl-PL');
}
function fmtDT(d: string | null) {
  if (!d) return null;
  return new Date(d).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' });
}

interface Props { branchId: string; }

export default function BranchDatabaseView({ branchId }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('orders');
  const [data, setData] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await getBranchDatabaseAction(branchId);
      setData(d);
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [branchId]);

  useEffect(() => { load(); }, [load]);

  const handleUpdate = async (table: string, id: string, field: string, val: string) => {
    try {
      await updateBranchTableRowAction(table, id, { [field]: val || null });
      toast.success('Zaktualizowano');
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (table: string, id: string) => {
    setDeletingId(id);
    try {
      await deleteBranchTableRowAction(table, id);
      toast.success('Usunięto wiersz');
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setDeletingId(null); }
  };

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-0.5 bg-muted/40 rounded-xl p-1 overflow-x-auto">
          {SUB_TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={[
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all',
                subTab === t.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              ].join(' ')}
            >
              {t.icon} {t.label}
              {data[t.id] && <span className="ml-1 text-[10px] opacity-60">({data[t.id]?.length})</span>}
            </button>
          ))}
        </div>
        <button onClick={load} className="text-muted-foreground hover:text-foreground transition-colors" title="Odśwież">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">

            {/* ── Orders ── */}
            {subTab === 'orders' && (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border bg-muted/30">
                  {['Status','Kwota','Klient','Telefon','Notatki','Data',''].map(h => (
                    <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-border">
                  {(data.orders || []).map((row: any) => (
                    <tr key={row.id} className="hover:bg-muted/20 group">
                      <EditableCell value={row.status} type="select" options={['PENDING','CONFIRMED','IN_PROGRESS','COMPLETED','CANCELLED']} onSave={v => handleUpdate('orders', row.id, 'status', v)} />
                      <td className="px-3 py-2 text-xs font-mono">{Number(row.total_price||0).toFixed(2)} zł</td>
                      <EditableCell value={row.customer_name} onSave={v => handleUpdate('orders', row.id, 'customer_name', v)} />
                      <EditableCell value={row.customer_phone} onSave={v => handleUpdate('orders', row.id, 'customer_phone', v)} />
                      <EditableCell value={row.notes} onSave={v => handleUpdate('orders', row.id, 'notes', v)} />
                      <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">{fmt(row.created_at)}</td>
                      <td className="px-3 py-2"><button onClick={() => handleDelete('orders', row.id)} className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-600 transition-all" disabled={deletingId===row.id}><Trash2 className="w-3.5 h-3.5" /></button></td>
                    </tr>
                  ))}
                  {!data.orders?.length && <tr><td colSpan={7} className="text-center text-muted-foreground text-xs py-10">Brak zamówień</td></tr>}
                </tbody>
              </table>
            )}

            {/* ── Sessions ── */}
            {subTab === 'sessions' && (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border bg-muted/30">
                  {['Pracownik','Początek','Koniec','Czas',''].map(h => (
                    <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-border">
                  {(data.sessions || []).map((row: any) => {
                    const dur = row.ended_at ? Math.round((new Date(row.ended_at).getTime() - new Date(row.started_at).getTime()) / 60000) : null;
                    return (
                      <tr key={row.id} className="hover:bg-muted/20 group">
                        <td className="px-3 py-2 text-xs">{row.user?.first_name} {row.user?.last_name}</td>
                        <EditableCell value={row.started_at ? fmtDT(row.started_at) : null} onSave={v => handleUpdate('work_sessions', row.id, 'started_at', v)} />
                        <EditableCell value={row.ended_at ? fmtDT(row.ended_at) : null} onSave={v => handleUpdate('work_sessions', row.id, 'ended_at', v)} />
                        <td className="px-3 py-2 text-xs text-muted-foreground">{dur !== null ? (dur < 60 ? `${dur}m` : `${Math.floor(dur/60)}h ${dur%60}m`) : <span className="text-primary">Trwa</span>}</td>
                        <td className="px-3 py-2"><button onClick={() => handleDelete('work_sessions', row.id)} className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-600 transition-all"><Trash2 className="w-3.5 h-3.5" /></button></td>
                      </tr>
                    );
                  })}
                  {!data.sessions?.length && <tr><td colSpan={5} className="text-center text-muted-foreground text-xs py-10">Brak sesji pracy</td></tr>}
                </tbody>
              </table>
            )}

            {/* ── Employees ── */}
            {subTab === 'employees' && (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border bg-muted/30">
                  {['Pracownik','Email','Nr użytkownika','Rola','Przypisany od',''].map(h => (
                    <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-border">
                  {(data.employees || []).map((row: any) => (
                    <tr key={row.id} className="hover:bg-muted/20 group">
                      <td className="px-3 py-2 text-xs font-medium">{row.user?.first_name} {row.user?.last_name}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{row.user?.email}</td>
                      <td className="px-3 py-2 text-xs font-mono text-muted-foreground">{row.user?.user_number}</td>
                      <EditableCell value={row.role} type="select" options={['ADMIN','EMPLOYEE']} onSave={v => handleUpdate('user_company_roles', row.id, 'role', v)} />
                      <td className="px-3 py-2 text-xs text-muted-foreground">{fmt(row.created_at)}</td>
                      <td className="px-3 py-2"><button onClick={() => handleDelete('user_company_roles', row.id)} className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-600 transition-all"><Trash2 className="w-3.5 h-3.5" /></button></td>
                    </tr>
                  ))}
                  {!data.employees?.length && <tr><td colSpan={6} className="text-center text-muted-foreground text-xs py-10">Brak pracowników</td></tr>}
                </tbody>
              </table>
            )}

            {/* ── Leaves ── */}
            {subTab === 'leaves' && (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border bg-muted/30">
                  {['Pracownik','Typ','Status','Od','Do','Powód','Data',''].map(h => (
                    <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-border">
                  {(data.leaves || []).map((row: any) => (
                    <tr key={row.id} className="hover:bg-muted/20 group">
                      <td className="px-3 py-2 text-xs">{row.user?.first_name} {row.user?.last_name}</td>
                      <EditableCell value={row.type} type="select" options={['ANNUAL','SICK','OTHER','SPECIAL','ON_DEMAND']} onSave={v => handleUpdate('leave_requests', row.id, 'type', v)} />
                      <EditableCell value={row.status} type="select" options={['PENDING','APPROVED','REJECTED']} onSave={v => handleUpdate('leave_requests', row.id, 'status', v)} />
                      <EditableCell value={row.date_from} type="date" onSave={v => handleUpdate('leave_requests', row.id, 'date_from', v)} />
                      <EditableCell value={row.date_to} type="date" onSave={v => handleUpdate('leave_requests', row.id, 'date_to', v)} />
                      <EditableCell value={row.reason} onSave={v => handleUpdate('leave_requests', row.id, 'reason', v)} />
                      <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">{fmt(row.created_at)}</td>
                      <td className="px-3 py-2"><button onClick={() => handleDelete('leave_requests', row.id)} className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-600 transition-all"><Trash2 className="w-3.5 h-3.5" /></button></td>
                    </tr>
                  ))}
                  {!data.leaves?.length && <tr><td colSpan={8} className="text-center text-muted-foreground text-xs py-10">Brak urlopów</td></tr>}
                </tbody>
              </table>
            )}

            {/* ── Funerals ── */}
            {subTab === 'funerals' && (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border bg-muted/30">
                  {['Zmarły','Status','Data pogrzebu','Utworzono',''].map(h => (
                    <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-border">
                  {(data.funerals || []).map((row: any) => (
                    <tr key={row.id} className="hover:bg-muted/20 group">
                      <EditableCell value={row.deceased_name} onSave={v => handleUpdate('funerals', row.id, 'deceased_name', v)} />
                      <EditableCell value={row.status} type="select" options={['PENDING','CONFIRMED','COMPLETED','CANCELLED']} onSave={v => handleUpdate('funerals', row.id, 'status', v)} />
                      <EditableCell value={row.funeral_date} type="date" onSave={v => handleUpdate('funerals', row.id, 'funeral_date', v)} />
                      <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">{fmt(row.created_at)}</td>
                      <td className="px-3 py-2"><button onClick={() => handleDelete('funerals', row.id)} className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-600 transition-all"><Trash2 className="w-3.5 h-3.5" /></button></td>
                    </tr>
                  ))}
                  {!data.funerals?.length && <tr><td colSpan={5} className="text-center text-muted-foreground text-xs py-10">Brak pogrzebów</td></tr>}
                </tbody>
              </table>
            )}

          </div>
        </div>
      )}
    </div>
  );
}
