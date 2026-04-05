'use server';

import { supabaseAdmin } from '@/lib/supabase';
import { requireAuth } from '@/modules/auth/auth.service';
import type { Schedule, ScheduleType } from '@/types';

function isSchedulesTableMissing(err: { message?: string } | null): boolean {
  const m = err?.message ?? '';
  return m.includes('schedules') && (m.includes('schema cache') || m.includes('Could not find the table'));
}

export async function getSchedulesAction(params: {
  branchId?: string | null;
  shopId?: string | null;
  userId?: string | null;
  startDateIso: string;
  endDateIso: string;
}) {
  const authUser = await requireAuth();

  let q = supabaseAdmin
    .from('schedules')
    .select('*, user:users(id, first_name, last_name, photo_url)')
    .gte('date', params.startDateIso)
    .lte('date', params.endDateIso);

  if (params.branchId) q = q.eq('branch_id', params.branchId);
  if (params.shopId) q = q.eq('shop_id', params.shopId);
  if (params.userId) q = q.eq('user_id', params.userId);

  const { data, error } = await q;
  if (error) {
    if (isSchedulesTableMissing(error)) {
      console.warn(
        '[schedules] Tabela public.schedules nie istnieje w bazie â€” uruchom migracjÄ™ supabase/migrations/20260322031834_add_schedules_and_advances.sql'
      );
      return [] as Schedule[];
    }
    throw new Error(error.message);
  }
  return data as Schedule[];
}

export async function upsertScheduleAction(data: {
  id?: string; // if updating existing
  userId: string;
  branchId: string | null;
  shopId: string | null;
  date: string;
  startTime: string | null;
  endTime: string | null;
  type: ScheduleType;
}) {
  const authUser = await requireAuth();

  // Basic admin check - Superadmin or company admin
  const isSuper = authUser.global_role === 'SUPERADMIN';
  const isCompanyAdmin = authUser.companyRoles.some((r: any) => r.role === 'ADMIN');
  const isBranchAdmin = data.branchId && authUser.companyRoles.some((r: any) => r.role === 'ADMIN' && (r.branch_id === data.branchId || !r.branch_id));
  const isShopAdmin = data.shopId && authUser.shopRoles.some((r: any) => r.role === 'ADMIN' && r.shop_id === data.shopId);

  // Users can't edit their own schedule unless they are admins.
  if (!isSuper && !isCompanyAdmin && !isBranchAdmin && !isShopAdmin) {
    throw new Error('Brak uprawnieĹ„ do edycji grafiku');
  }

  // SECURITY FIX: Tenant Isolation verification
  if (!isSuper) {
    const adminCompanyIds = Array.from(new Set([
      ...authUser.companyRoles.map((r: any) => r.company_id),
      ...(authUser.shopRoles || []).map((r: any) => r.company_id)
    ]));

    if (adminCompanyIds.length > 0) {
      const [{ data: targetCompanyRoles }, { data: targetShopRoles }] = await Promise.all([
        supabaseAdmin.from('user_company_roles').select('company_id').eq('user_id', data.userId),
        supabaseAdmin.from('user_shop_roles').select('company_id').eq('user_id', data.userId)
      ]);

      const targetCompanies = new Set([
        ...(targetCompanyRoles || []).map((r: any) => r.company_id),
        ...(targetShopRoles || []).map((r: any) => r.company_id)
      ]);

      const hasSharedCompany = Array.from(targetCompanies).some(cid => adminCompanyIds.includes(cid));
      
      if (!hasSharedCompany) {
        throw new Error('Tenant isolation error: Brak dostępu do przypisania grafiku temu pracownikowi.');
      }
    }
  }
  
  const payload = {
    user_id: data.userId,
    branch_id: data.branchId || null,
    shop_id: data.shopId || null,
    date: data.date,
    start_time: data.startTime || null,
    end_time: data.endTime || null,
    type: data.type,
    created_by: authUser.id,
  };

  if (data.id) {
    const { error } = await supabaseAdmin.from('schedules').update(payload).eq('id', data.id);
    if (error) {
      if (isSchedulesTableMissing(error)) {
        throw new Error(
          'Baza nie ma jeszcze tabeli grafiku (schedules). Zastosuj migracje Supabase: 20260322031834_add_schedules_and_advances.sql'
        );
      }
      throw new Error(error.message);
    }
  } else {
    // Check if one already exists for this exact day (to prevent accidental dupes)
    const { data: existing, error: findErr } = await supabaseAdmin.from('schedules')
      .select('id')
      .eq('user_id', data.userId)
      .eq('date', data.date)
      .maybeSingle();

    if (findErr && isSchedulesTableMissing(findErr)) {
      throw new Error(
        'Baza nie ma jeszcze tabeli grafiku (schedules). Zastosuj migracje Supabase: 20260322031834_add_schedules_and_advances.sql'
      );
    }

    if (existing) {
       // Just update it instead of crashing
       const { error } = await supabaseAdmin.from('schedules').update(payload).eq('id', existing.id);
       if (error) {
         if (isSchedulesTableMissing(error)) {
           throw new Error(
             'Baza nie ma jeszcze tabeli grafiku (schedules). Zastosuj migracje Supabase: 20260322031834_add_schedules_and_advances.sql'
           );
         }
         throw new Error(error.message);
       }
    } else {
       const { error } = await supabaseAdmin.from('schedules').insert(payload);
       if (error) {
         if (isSchedulesTableMissing(error)) {
           throw new Error(
             'Baza nie ma jeszcze tabeli grafiku (schedules). Zastosuj migracje Supabase: 20260322031834_add_schedules_and_advances.sql'
           );
         }
         throw new Error(error.message);
       }
    }
  }

  return { ok: true };
}

export async function deleteScheduleAction(id: string) {
  const authUser = await requireAuth();
  
  // RLS will ensure they have the proper admin rights or they can't delete it
  // But let's double check manually just to be safe.
  const { data: schedule, error: fetchErr } = await supabaseAdmin.from('schedules').select('*').eq('id', id).single();
  if (fetchErr && isSchedulesTableMissing(fetchErr)) {
    throw new Error(
      'Baza nie ma jeszcze tabeli grafiku (schedules). Zastosuj migracje Supabase: 20260322031834_add_schedules_and_advances.sql'
    );
  }
  if (!schedule) throw new Error('Nie znaleziono wpisu');

  const isSuper = authUser.global_role === 'SUPERADMIN';
  const isCompanyAdmin = authUser.companyRoles.some((r: any) => r.role === 'ADMIN');
  const isBranchAdmin = schedule.branch_id && authUser.companyRoles.some((r: any) => r.role === 'ADMIN' && (r.branch_id === schedule.branch_id || !r.branch_id));
  const isShopAdmin = schedule.shop_id && authUser.shopRoles.some((r: any) => r.role === 'ADMIN' && r.shop_id === schedule.shop_id);

  if (!isSuper && !isCompanyAdmin && !isBranchAdmin && !isShopAdmin) {
    throw new Error('Brak uprawnieĹ„ do usuwania');
  }

  const { error } = await supabaseAdmin.from('schedules').delete().eq('id', id);
  if (error) {
    if (isSchedulesTableMissing(error)) {
      throw new Error(
        'Baza nie ma jeszcze tabeli grafiku (schedules). Zastosuj migracje Supabase: 20260322031834_add_schedules_and_advances.sql'
      );
    }
    throw new Error(error.message);
  }
  
  return { ok: true };
}
