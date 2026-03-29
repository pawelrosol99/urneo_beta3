import { requireAuth } from '@/modules/auth/auth.service';
import { getCompanyAction } from '@/modules/companies/companies.actions';
import { getCompanyInvitationsAction } from '@/modules/notifications/notifications.actions';
import { redirect } from 'next/navigation';
import CompanyPanelClient from './CompanyPanelClient';

export default async function CompanyPanelPage() {
  const user = await requireAuth();

  const adminRole = user.companyRoles?.find(
    (r: any) => r.role === 'ADMIN' && (r.branch_id === null || user.company_id === r.company_id)
  );

  if (!adminRole) {
    redirect('/dashboard');
  }

  const [companyData, invitationsData] = await Promise.all([
    getCompanyAction(adminRole.company_id),
    getCompanyInvitationsAction(adminRole.company_id),
  ]);

  return (
    <CompanyPanelClient
      initialData={companyData as any}
      initialInvitations={invitationsData as any}
      adminRole={adminRole}
    />
  );
}
