import { requireAuthSession } from '@/modules/auth/auth.service';
import { supabaseAdmin } from '@/lib/supabase';
import { getCompanyAction } from '@/modules/companies/companies.actions';
import { getCompanyInvitationsAction } from '@/modules/notifications/notifications.actions';
import { redirect } from 'next/navigation';
import CompanyPanelClient from './CompanyPanelClient';

export default async function CompanyPanelPage() {
  // Odczytujemy tylko user.id z JWT — nie polegamy na zakeszowanych rolach w tokenie.
  const session = await requireAuthSession();

  // Zawsze świeże dane z DB — omija stały JWT.
  const { data: adminRole } = await supabaseAdmin
    .from('user_company_roles')
    .select('id, user_id, company_id, branch_id, role')
    .eq('user_id', session.id)
    .eq('role', 'ADMIN')
    .is('branch_id', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!adminRole) {
    redirect('/dashboard');
  }

  const [companyData, invitationsData] = await Promise.all([
    getCompanyAction(adminRole.company_id),
    getCompanyInvitationsAction(adminRole.company_id),
  ]);

  if (!companyData.company.setup_wizard_completed_at) {
    redirect('/company/wizard');
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <CompanyPanelClient
        initialData={companyData as any}
        initialInvitations={invitationsData as any}
        adminRole={adminRole}
      />
    </div>
  );
}
