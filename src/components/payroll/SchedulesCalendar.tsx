'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { getShiftDaysInRangeForUserAction } from '@/modules/shift-schemes/shift-schemes.actions';
import { runDeduped } from '@/lib/inflight-promise';
import { Loader2 } from 'lucide-react';
import type { ShiftDayResult } from '@/modules/shift-schemes/shift-schemes.actions';

interface UserData {
  id: string;
  first_name: string;
  last_name: string;
}

interface Props {
  branchId: string | null;
  shopId: string | null;
  startDateIso: string;
  endDateIso: string;
  users: UserData[];
  isAdmin: boolean;
}

export function SchedulesCalendar({ branchId, shopId, startDateIso, endDateIso, users }: Props) {
  const [scheduleByUserDate, setScheduleByUserDate] = useState<Record<string, ShiftDayResult>>({});
  const [loading, setLoading] = useState(true);

  const days: Date[] = [];
  const end = new Date(endDateIso);
  for (
    let cur = new Date(startDateIso);
    cur <= end;
    cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1)
  ) {
    days.push(new Date(cur));
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (!branchId) {
        setScheduleByUserDate({});
        return;
      }
      const usersKey = users.map((u) => u.id).join(',');
      const sk = `${branchId}\t${shopId ?? ''}\t${startDateIso}\t${endDateIso}\t${usersKey}`;
      const matrix = await runDeduped('shift-scheme-range', sk, async () => {
        const results = await Promise.all(
          users.map(async (u) => {
            const rows = await getShiftDaysInRangeForUserAction(
              branchId,
              u.id,
              startDateIso.slice(0, 10),
              endDateIso.slice(0, 10)
            );
            return [u.id, rows] as const;
          })
        );
        const out: Record<string, ShiftDayResult> = {};
        for (const [uid, rows] of results) {
          for (const r of rows) {
            out[`${uid}::${r.date}`] = r.shift;
          }
        }
        return out;
      });
      setScheduleByUserDate(matrix);
    } catch (err: any) {
      toast.error(err.message || 'Błąd ładowania grafiku ze schematu zmian');
    } finally {
      setLoading(false);
    }
  }, [branchId, shopId, startDateIso, endDateIso, users]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!branchId) {
    return (
      <div className="bg-card rounded-2xl border border-border p-6 text-sm text-muted-foreground">
        Dla widoku sklepu grafik pracowniczy ze schematów nie jest dostępny (schematy są przypisane do oddziału).
      </div>
    );
  }

  return (
    <div className="bg-card rounded-2xl border border-border shadow-sm p-4 overflow-x-auto">
      <div className="min-w-max">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr>
              <th className="p-3 border-b border-r border-border bg-muted/20 font-semibold sticky left-0 z-10 w-48">
                Pracownik
              </th>
              {days.map((day) => {
                const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                return (
                  <th
                    key={day.toISOString()}
                    className={`p-2 border-b border-r border-border min-w-[80px] text-center text-xs ${isWeekend ? 'bg-red-500/5 text-red-600' : 'bg-muted/10 text-muted-foreground'}`}
                  >
                    {day.getDate()}
                    <br />
                    <span className="opacity-50 text-[10px] uppercase">
                      {day.toLocaleDateString('pl-PL', { weekday: 'short' })}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-border hover:bg-muted/5 transition-colors">
                <td className="p-3 border-r border-border font-medium sticky left-0 bg-card z-10 truncate">
                  {user.first_name} {user.last_name}
                </td>
                {days.map((day) => {
                  const dbDate = day.toISOString().split('T')[0];
                  const entry = scheduleByUserDate[`${user.id}::${dbDate}`];

                  return (
                    <td key={day.toISOString()} className="border-r border-border p-1 align-middle relative group transition-colors hover:bg-muted/10">
                      {entry?.hasRule ? (
                        <div className="flex items-center justify-center h-full min-h-[36px]">
                          <div
                            className="w-3.5 h-3.5 rounded shadow-sm cursor-help transition-all duration-200 hover:scale-125 hover:shadow-md"
                            style={{ backgroundColor: entry.scheme_color || (entry.rate_kind === 'PREMIUM' ? '#f59e0b' : '#3b82f6') }}
                            title={`${entry.scheme_name || 'Schemat'}\n${entry.start_time} - ${entry.end_time}${entry.rate_kind === 'PREMIUM' ? ` (+${entry.premium_percent}%)` : ''}`}
                          />
                        </div>
                      ) : (
                        <div className="h-full min-h-[36px] flex items-center justify-center text-muted-foreground/30 font-bold select-none">
                          ·
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
