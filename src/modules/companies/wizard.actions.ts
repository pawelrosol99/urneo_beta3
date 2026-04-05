'use server';

import { requireAuthSession } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { revalidatePath } from 'next/cache';

export async function completeSetupWizardAction(
  companyId: string, 
  branchId?: string, 
  branchData?: { branchName: string; city: string; street: string }
) {
  const session = await requireAuthSession();
  
  // Weryfikacja uprawnień (czy użytkownik ma admina w tej firmie)
  const { data: roleCheck } = await supabase
    .from('user_company_roles')
    .select('id')
    .eq('user_id', session.id)
    .eq('company_id', companyId)
    .eq('role', 'ADMIN')
    .is('branch_id', null)
    .limit(1)
    .maybeSingle();

  if (!roleCheck && session.globalRole !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }

  // Jeśli podano branchId i dane, zaktualizuj branch
  if (branchId && branchData) {
    const { error: branchErr } = await supabase
      .from('branches')
      .update({
        name: branchData.branchName,
        city: branchData.city,
        street: branchData.street,
      })
      .eq('id', branchId)
      .eq('company_id', companyId);

    if (branchErr) throw new Error(branchErr.message);
  }

  // Zaktualizuj setup_wizard_completed_at na dzisiaj
  const { error } = await supabase
    .from('companies')
    .update({ setup_wizard_completed_at: new Date().toISOString() })
    .eq('id', companyId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath('/company/panel');
  revalidatePath('/', 'layout');

  return { success: true };
}
