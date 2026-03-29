import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) redirect('/login');

  if (session.user.globalRole === 'SUPERADMIN') {
    redirect('/superadmin/categories');
  }

  const [companyRolesRes, shopRolesRes] = await Promise.all([
    supabase
      .from('user_company_roles')
      .select('role, branch_id')
      .eq('user_id', userId),
    supabase
      .from('user_shop_roles')
      .select('shop_id')
      .eq('user_id', userId),
  ]);

  const companyRoles = companyRolesRes.data ?? [];
  const shopRoles = shopRolesRes.data ?? [];

  if (companyRoles.some((r: { role: string; branch_id: string | null }) => r.role === 'ADMIN' && r.branch_id === null)) {
    redirect('/company/panel');
  }
  const branchRole = companyRoles.find((r: { branch_id: string | null }) => r.branch_id !== null);
  if (branchRole?.branch_id) {
    redirect(`/branch/${branchRole.branch_id}`);
  }
  if (shopRoles.length > 0) {
    redirect(`/shop/${shopRoles[0].shop_id}`);
  }
  redirect('/profile');
}
