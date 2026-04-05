import { requireAuthSession } from '@/modules/auth/auth.service';
import { supabaseAdmin } from '@/lib/supabase';
import { getCompanyAction } from '@/modules/companies/companies.actions';
import { redirect } from 'next/navigation';
import CompanyWizardClient from './CompanyWizardClient';

export default async function CompanyWizardPage() {
  const session = await requireAuthSession();

  const { data: adminRole } = await supabaseAdmin
    .from('user_company_roles')
    .select('company_id')
    .eq('user_id', session.id)
    .eq('role', 'ADMIN')
    .is('branch_id', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!adminRole) {
    redirect('/dashboard');
  }

  const { company } = await getCompanyAction(adminRole.company_id);

  // Usunięto blokadę redirect() by móc wielokrotnie wchodzić do wizarda przez panel firmy.

  // Pobierz główny oddział
  const { data: branch } = await supabaseAdmin
    .from('branches')
    .select('*')
    .eq('company_id', company.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  return (
    <CompanyWizardClient company={company} initialBranch={branch} />
  );
}
