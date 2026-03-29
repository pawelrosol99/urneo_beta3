'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabase } from '@/lib/supabase';

/**
 * Zastępuje stary plik /api/branches/[id]/users/route.ts
 * Używa w pełni otpowanego widoku v_branch_employees co usuwa potrzebę joinów.
 */
export async function getBranchEmployeesAction(branchId: string) {
  const authUser = await requireAuth();

  // Sprawdzanie uprawnień do oddziału
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziału');

  const companyId = branch.company_id;
  const callerCompanyRole = authUser.companyRoles.find((r) => r.company_id === companyId && r.branch_id === null)?.role;
  const callerBranchRole = authUser.companyRoles.find((r) => r.company_id === companyId && r.branch_id === branchId)?.role;
  const isCompanyAdmin = callerCompanyRole === 'ADMIN' || authUser.company_id === companyId;
  const isBranchAdmin = callerBranchRole === 'ADMIN' || isCompanyAdmin;

  if (!isCompanyAdmin && !isBranchAdmin && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Brak uprawnień');
  }

  // Używamy nowego, płaskiego widoku SQL! Zwraca proste wiersze bez zagnieżdżeń.
  const { data, error } = await supabase
    .from('v_branch_employees')
    .select('*')
    .eq('branch_id', branchId)
    .order('last_name', { ascending: true });

  if (error) throw new Error(error.message);

  // Ponieważ usunęliśmy tryb 'company', zawsze zwracamy pracowników dla podanego branchId.
  return data ?? [];
}
