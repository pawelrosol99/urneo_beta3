'use client';

import { useState, useEffect, useCallback } from 'react';
import { Users, User, ChevronRight, LayoutGrid, Table2 } from 'lucide-react';
import { formatDatePL } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';

import type { BranchEmployeeRow, ModalTab } from './types';
import { EmployeeDetailPanel } from './EmployeeDetailPanel';
import { getBranchEmployeesAction } from '@/modules/employees/employees.actions';
import { runDeduped } from '@/lib/inflight-promise';
import { toast } from 'sonner';

interface Props {
  branchId: string;
  companyId: string;
  isAdmin: boolean;
  isCompanyAdmin?: boolean;
}

export function EmployeesView({ branchId, companyId, isAdmin }: Props) {
  const [employees, setEmployees] = useState<BranchEmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  
  const [selectedEmployee, setSelectedEmployee] = useState<BranchEmployeeRow | null>(null);
  const [modalTab, setModalTab] = useState<ModalTab>('summary');

  const load = useCallback(async () => {
    try {
      const data = await runDeduped('branch-employees', branchId, () => getBranchEmployeesAction(branchId));
      setEmployees(data);
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd ładowania pracowników');
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">
          Pracownicy oddziału ({employees.length})
        </h2>
        {employees.length > 0 && (
          <div className="flex rounded-lg border border-border p-0.5 bg-muted/30">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={['flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors', viewMode === 'table' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'].join(' ')}
            >
              <Table2 className="w-4 h-4" />
              Tabela
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={['flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors', viewMode === 'cards' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'].join(' ')}
            >
              <LayoutGrid className="w-4 h-4" />
              Karty
            </button>
          </div>
        )}
      </div>

      {employees.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-2xl border border-border text-muted-foreground">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Brak przypisanych pracowników</p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {employees.map((emp) => (
            <button
              key={emp.id ?? emp.user_id}
              type="button"
              onClick={() => {
                setSelectedEmployee((cur) => (cur?.user_id === emp.user_id ? null : emp));
                setModalTab('summary');
              }}
              className={[
                'flex items-center gap-3 p-4 rounded-2xl border text-left transition-colors',
                selectedEmployee?.user_id === emp.user_id ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/30 hover:bg-muted/20',
              ].join(' ')}
            >
              <div className="w-11 h-11 rounded-full bg-primary/15 flex items-center justify-center overflow-hidden shrink-0">
                {emp.photo_url ? (
                  <img src={emp.photo_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-primary" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-foreground truncate">{emp.first_name} {emp.last_name}</p>
                <p className="text-xs text-muted-foreground truncate">{emp.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={emp.role === 'ADMIN' ? 'primary' : 'default'} className="text-[10px]">{emp.role}</Badge>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>
          ))}
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Pracownik</th>
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Rola</th>
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Umowa / Stawka</th>
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Urlop</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr
                    key={emp.id ?? emp.user_id}
                    onClick={() => {
                      setSelectedEmployee((cur) => (cur?.user_id === emp.user_id ? null : emp));
                      setModalTab('summary');
                    }}
                    className={[
                      'border-b border-border cursor-pointer transition-colors',
                      selectedEmployee?.user_id === emp.user_id ? 'bg-primary/5' : 'hover:bg-muted/30',
                    ].join(' ')}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center overflow-hidden shrink-0">
                          {emp.photo_url ? (
                            <img src={emp.photo_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-4 h-4 text-primary" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {emp.first_name} {emp.last_name}
                          </p>
                          <p className="text-xs text-muted-foreground">{emp.user_number} · {emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={emp.role === 'ADMIN' ? 'primary' : 'default'}>{emp.role}</Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {emp.contract_start && formatDatePL(emp.contract_start)}
                      {emp.hourly_rate != null && ` · ${emp.hourly_rate} zł/h`}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {(emp.vacation_days_used ?? 0)} / {(emp.vacation_days_total ?? 0)} dni
                    </td>
                    <td className="px-4 py-3">
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedEmployee && (
        <EmployeeDetailPanel
          employee={employees.find(e => e.user_id === selectedEmployee.user_id) || selectedEmployee}
          branchId={branchId}
          companyId={companyId}
          isAdmin={isAdmin}
          activeTab={modalTab}
          onTabChange={setModalTab}
          onClose={() => setSelectedEmployee(null)}
          onSaved={load}
        />
      )}
    </div>
  );
}
