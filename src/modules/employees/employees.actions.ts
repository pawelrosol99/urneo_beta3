'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

/**
 * ZastÄ™puje stary plik /api/branches/[id]/users/route.ts
 * UĹĽywa w peĹ‚ni otpowanego widoku v_branch_employees co usuwa potrzebÄ™ joinĂłw.
 */
export async function getBranchEmployeesAction(branchId: string) {
  const authUser = await requireAuth();

  // Sprawdzanie uprawnieĹ„ do oddziaĹ‚u
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');

  const companyId = branch.company_id;
  const callerCompanyRole = authUser.companyRoles.find((r) => r.company_id === companyId && r.branch_id === null)?.role;
  const callerBranchRole = authUser.companyRoles.find((r) => r.company_id === companyId && r.branch_id === branchId)?.role;
  const isCompanyAdmin = callerCompanyRole === 'ADMIN' || authUser.company_id === companyId;
  const isBranchAdmin = callerBranchRole === 'ADMIN' || isCompanyAdmin;

  if (!isCompanyAdmin && !isBranchAdmin && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Brak uprawnieĹ„');
  }

  // UĹĽywamy nowego, pĹ‚askiego widoku SQL! Zwraca proste wiersze bez zagnieĹĽdĹĽeĹ„.
  const { data, error } = await supabase
    .from('v_branch_employees')
    .select('*')
    .eq('branch_id', branchId)
    .order('last_name', { ascending: true });

  if (error) throw new Error(error.message);

  // PoniewaĹĽ usunÄ™liĹ›my tryb 'company', zawsze zwracamy pracownikĂłw dla podanego branchId.
  return data ?? [];
}
