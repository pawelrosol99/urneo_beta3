'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { generateCompanyNumber, generateBranchNumber } from '@/lib/numbers';
import type { SubscriptionType, CompanyRole } from '@/types';
import { revalidatePath } from 'next/cache';

export async function createCompanyAction(data: {
  nip: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
  subscription: SubscriptionType;
  referralCode?: string;
}) {
  const authUser = await requireAuth();

  if (!data.nip || !data.name || !data.street || !data.city || !data.email || !data.phone || !data.subscription) {
    throw new Error('All fields are required');
  }

  // FIRMA_KREMATORIUM (combo) — szukamy planów dla obu typów
  const subType = data.subscription as string;
  let planTypes: SubscriptionType[] = ['FIRMA'];
  if (subType === 'KREMATORIUM') planTypes = ['KREMATORIUM'];
  else if (subType === 'FIRMA_KREMATORIUM') planTypes = ['FIRMA', 'KREMATORIUM'];
  else if (subType === 'SKLEP') planTypes = ['SKLEP'];

  // Pobierz plany subskrypcji dla wybranych typów (najtańsze pierwsze = DEMO mają 0.00)
  const { data: plans } = await supabase
    .from('subscription_plans')
    .select('id, demo_days, plan_type, price_per_year, is_demo')
    .in('plan_type', planTypes)
    .eq('is_active', true)
    .order('price_per_year', { ascending: true });

  // branch_type — jak oznaczyć oddział
  let branchType: 'FIRMA' | 'KREMATORIUM' | 'FIRMA_KREMATORIUM' = 'FIRMA';
  if (subType === 'KREMATORIUM') branchType = 'KREMATORIUM';
  else if (subType === 'FIRMA_KREMATORIUM') branchType = 'FIRMA_KREMATORIUM';

  const today = new Date();
  const company_number = await generateCompanyNumber();

  // Determine if the whole company starts in DEMO or ACTIVE status based on the primary plan
  const primaryPlan = plans?.find((p: any) => p.plan_type === planTypes[0]);
  const isCompanyDemo = subType !== 'SKLEP' && ((primaryPlan as any)?.is_demo || (primaryPlan?.price_per_year ?? 0) === 0);

  // Zabezpieczenie przed stworzeniem więcej niż jednego środowiska DEMO per użytkownik
  if (isCompanyDemo) {
    const { data: pastCompanies } = await supabase
      .from('companies')
      .select('subscription_status')
      .eq('created_by_user_id', authUser.id);
      
    if (pastCompanies && pastCompanies.some((c: any) => c.subscription_status === 'DEMO')) {
      throw new Error('Wykorzystałeś już swój darmowy okres testowy DEMO. Wybierz płatny wariant.');
    }
  }

  // 1. Sprawdz referralCode jesli istnieje
  let referrerId: string | null = null;
  let rewardMonths = 0;
  if (data.referralCode && data.referralCode.trim()) {
    const { data: ref } = await supabase
      .from('companies')
      .select('id')
      .eq('company_number', data.referralCode.trim().toUpperCase())
      .single();
    if (ref) {
      referrerId = ref.id;
      // Pobierz ustawienie (np. 1 miesiąc)
      const { data: settings } = await supabase.from('app_settings').select('referral_reward_months').single();
      rewardMonths = settings?.referral_reward_months ? parseInt(settings.referral_reward_months) : 1;
    }
  }

  const { data: company, error: companyError } = await supabase
    .from('companies')
    .insert({
      company_number,
      nip: data.nip,
      name: data.name,
      street: data.street,
      city: data.city,
      email: data.email,
      phone: data.phone,
      subscription: data.subscription === 'FIRMA_KREMATORIUM' as any ? 'FIRMA' : data.subscription,
      created_by_user_id: authUser.id,
      subscription_status: isCompanyDemo ? 'DEMO' : 'ACTIVE',
      subscription_start_date: today.toISOString().split('T')[0],
      // Dla SKLEP domyślna bezterminowa data
      subscription_valid_until: subType === 'SKLEP' ? new Date(today.getFullYear() + 100, today.getMonth(), today.getDate()).toISOString() : undefined,
    })
    .select()
    .single();

  if (companyError) throw new Error(companyError.message);

  const subInserts = planTypes.map((type) => {
    const plan = plans?.find((p: any) => p.plan_type === type);
    const demoDays = plan?.demo_days ?? 14;
    const isDemo = type !== 'SKLEP' && ((plan as any)?.is_demo || (plan?.price_per_year ?? 0) === 0);
    
    // Podstawowa dlugosc + reward (w dany moment, zakladamy 30 dni za 1 msc)
    const baseDuration = type === 'SKLEP' ? 36500 : (isDemo ? demoDays : 365);
    const durationDays = baseDuration + (rewardMonths > 0 ? rewardMonths * 30 : 0);
    const expiresAt = new Date(today);
    expiresAt.setDate(expiresAt.getDate() + durationDays);
    
    return {
      company_id: company.id,
      subscription_type: type,
      subscription_plan_id: plan?.id ?? null,
      status: isDemo ? 'DEMO' : 'ACTIVE',

      purchased_at: today.toISOString(),
      starts_at: today.toISOString().split('T')[0],
      expires_at: expiresAt.toISOString().split('T')[0],
      demo_days: durationDays, // nadpisujemy rowniez pole pomocnicze
    };
  });

  await supabase.from('company_subscriptions').insert(subInserts);

  // Zapisz zdarzenie polecenia i przedluz firme polecajaca
  if (referrerId && rewardMonths > 0) {
    await supabase.from('referral_rewards').insert({
      referrer_company_id: referrerId,
      invited_company_id: company.id,
      months_awarded: rewardMonths
    });

    const { data: refSubs } = await supabase
      .from('company_subscriptions')
      .select('id, expires_at')
      .eq('company_id', referrerId)
      .in('status', ['ACTIVE', 'DEMO'])
      .order('expires_at', { ascending: false })
      .limit(1);

    if (refSubs && refSubs.length > 0) {
      const currentExpiresObj = new Date(refSubs[0].expires_at);
      currentExpiresObj.setDate(currentExpiresObj.getDate() + (rewardMonths * 30));
      await supabase
        .from('company_subscriptions')
        .update({ expires_at: currentExpiresObj.toISOString().split('T')[0] })
        .eq('id', refSubs[0].id);

      const { data: refCompany } = await supabase.from('companies').select('subscription_valid_until').eq('id', referrerId).single();
      if (refCompany && refCompany.subscription_valid_until) {
         const newDate = new Date(refCompany.subscription_valid_until);
         newDate.setDate(newDate.getDate() + (rewardMonths * 30));
         await supabase.from('companies').update({ subscription_valid_until: newDate.toISOString() }).eq('id', referrerId);
      }
    }
  }

  const branch_number = await generateBranchNumber(company_number, company.id);

  const { data: branch, error: branchError } = await supabase
    .from('branches')
    .insert({
      branch_number,
      company_id: company.id,
      name: data.name,
      street: data.street,
      city: data.city,
      email: data.email,
      phone: data.phone,
      is_crematorium: branchType === 'KREMATORIUM' || branchType === 'FIRMA_KREMATORIUM',
      branch_type: branchType,
    })
    .select()
    .single();

  if (branchError) throw new Error(branchError.message);

  const { error: companyRoleError } = await supabase
    .from('user_company_roles')
    .insert({
      user_id: authUser.id,
      company_id: company.id,
      branch_id: null,
      role: 'ADMIN',
    });
  if (companyRoleError) throw new Error(companyRoleError.message);

  const { error: userUpdateError } = await supabase
    .from('users')
    .update({ company_id: company.id, branch_id: branch.id })
    .eq('id', authUser.id);

  if (userUpdateError) throw new Error(userUpdateError.message);

  revalidatePath('/', 'layout');
  revalidatePath('/company/panel');
  return { company, branch };
}

/**
 * Dokupienie nowej subskrypcji do istniejącej firmy.
 * Np. firma z FIRMA dokupuje KREMATORIUM → status FIRMA_KREMATORIUM.
 */
export async function addSubscriptionToCompanyAction(
  companyId: string,
  subscriptionType: SubscriptionType
) {
  const authUser = await requireAuth();

  // Tylko admin firmy lub superadmin może dokupić subskrypcję
  let isAdmin = authUser.global_role === 'SUPERADMIN';
  
  if (!isAdmin) {
    const { data: roleData } = await supabase
      .from('user_company_roles')
      .select('id')
      .eq('user_id', authUser.id)
      .eq('company_id', companyId)
      .is('branch_id', null)
      .eq('role', 'ADMIN')
      .maybeSingle();
      
    if (roleData) {
      isAdmin = true;
    }
  }

  if (!isAdmin) {
    throw new Error('Forbidden');
  }

  // Sprawdź czy taka subskrypcja już istnieje (aktywna lub demo)
  const { data: existing } = await supabase
    .from('company_subscriptions')
    .select('id, status')
    .eq('company_id', companyId)
    .eq('subscription_type', subscriptionType)
    .in('status', ['DEMO', 'ACTIVE'])
    .maybeSingle();

  if (existing) throw new Error(`Firma już posiada aktywną subskrypcję ${subscriptionType}`);

  // Pobierz plan
  const { data: plan } = await supabase
    .from('subscription_plans')
    .select('id, demo_days, plan_type')
    .eq('plan_type', subscriptionType)
    .eq('is_active', true)
    .order('price_per_year', { ascending: true })
    .limit(1)
    .maybeSingle();

  const today = new Date();
  const demoDays = plan?.demo_days ?? 14;
  const expiresAt = new Date(today);
  expiresAt.setDate(expiresAt.getDate() + demoDays);

  await supabase.from('company_subscriptions').insert({
    company_id: companyId,
    subscription_type: subscriptionType,
    subscription_plan_id: plan?.id ?? null,
    status: 'DEMO',
    purchased_at: today.toISOString(),
    starts_at: today.toISOString().split('T')[0],
    expires_at: expiresAt.toISOString().split('T')[0],
    demo_days: demoDays,
  });

  revalidatePath('/company/panel');
  revalidatePath(`/branch/[branchId]`, 'page');
  return { success: true };
}

/**
 * Pobierz wszystkie subskrypcje firmy (z datami i statusami).
 */
export async function getCompanySubscriptionsAction(companyId: string) {
  const { data, error } = await supabase
    .from('company_subscriptions')
    .select('*, plan:subscription_plans(name, price_per_year)')
    .eq('company_id', companyId)
    .order('purchased_at', { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

/**
 * Sprawdź jakie subskrypcje ma firma (zwraca zestaw typów).
 */
export async function getActiveCompanySubscriptionTypesAction(companyId: string): Promise<Set<SubscriptionType>> {
  const { data } = await supabase
    .from('company_subscriptions')
    .select('subscription_type')
    .eq('company_id', companyId)
    .in('status', ['DEMO', 'ACTIVE']);

  const types = new Set<SubscriptionType>();
  for (const row of data ?? []) {
    types.add(row.subscription_type as SubscriptionType);
  }
  return types;
}

/**
 * Zmień branch_type oddziału (FIRMA | KREMATORIUM | FIRMA_KREMATORIUM).
 * Tylko admin firmy lub superadmin.
 */
export async function updateBranchTypeAction(
  branchId: string,
  branchType: 'FIRMA' | 'KREMATORIUM' | 'FIRMA_KREMATORIUM'
) {
  const authUser = await requireAuth();
  if (authUser.global_role !== 'SUPERADMIN') {
    const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
    if (!branch) throw new Error('Nie znaleziono oddziału');
    const isAdmin = authUser.companyRoles.some(
      (r: any) => r.company_id === branch.company_id && r.branch_id === null && r.role === 'ADMIN'
    );
    if (!isAdmin) throw new Error('Brak uprawnień');
  }

  const { error } = await supabase.from('branches').update({
    branch_type: branchType,
    is_crematorium: branchType === 'KREMATORIUM' || branchType === 'FIRMA_KREMATORIUM',
  }).eq('id', branchId);

  if (error) throw new Error(error.message);
  revalidatePath('/company/panel');
  revalidatePath(`/branch/${branchId}`, 'page');
  return { success: true };
}

export async function getCompanyAction(companyId: string) {

  const authUser = await requireAuth();

  // Sprawdzamy uprawnienia bezpośrednio z DB (JWT może być nieaktualny po rejestracji firmy)
  const { data: roleCheck } = await supabase
    .from('user_company_roles')
    .select('id')
    .eq('user_id', authUser.id)
    .eq('company_id', companyId)
    .limit(1)
    .maybeSingle();

  if (!roleCheck && authUser.global_role !== 'SUPERADMIN') {
    throw new Error('Forbidden');
  }

  const [companyRes, branchesRes, rolesRes, companyUsersRes, companyRowRes] = await Promise.all([
    supabase.from('companies').select('*').eq('id', companyId).single(),
    supabase.from('branches').select('*').eq('company_id', companyId).order('created_at', { ascending: true }),
    supabase.from('user_company_roles').select('id, user_id, company_id, branch_id, role, user:users!user_company_roles_user_id_fkey(id, user_number, first_name, last_name, email, photo_url)').eq('company_id', companyId),
    supabase.from('users').select('id, user_number, first_name, last_name, email, photo_url').eq('company_id', companyId),
    supabase.from('companies').select('created_by_user_id').eq('id', companyId).single(),
  ]);

  const company = companyRes.data;
  const branches = branchesRes.data ?? [];
  const roles = rolesRes.data ?? [];
  const companyUsers = companyUsersRes.data ?? [];
  const companyRow = companyRowRes.data;

  const formattedRoles = (roles as { id: string; user_id: string; company_id: string; branch_id: string | null; role: string; user: unknown }[]).map((r) => ({
    ...r,
    user: Array.isArray(r.user) ? r.user[0] : r.user
  }));

  let creatorId = companyRow?.created_by_user_id ?? null;
  if (!creatorId && companyUsers.length > 0) {
    creatorId = companyUsers[0].id;
  }
  const { data: creator } = creatorId
    ? await supabase
        .from('users')
        .select('id, user_number, first_name, last_name, email, photo_url')
        .eq('id', creatorId)
        .maybeSingle()
    : { data: null };

  const creatorRole = creator
    ? (formattedRoles || []).find((r: { user_id: string; branch_id: string | null; role: string }) => r.user_id === creator.id && r.branch_id === null)
    : null;

  const companyRoleByUser = new Map<string, { role: CompanyRole; roleRowId: string }>();
  const branchRolesByUser = new Map<string, { branch_id: string; branch_name: string; role: CompanyRole; roleRowId: string }[]>();
  for (const r of formattedRoles ?? []) {
    const branch = (branches || []).find((b: any) => b.id === r.branch_id);
    if (r.branch_id) {
      const arr = branchRolesByUser.get(r.user_id) ?? [];
      arr.push({ branch_id: r.branch_id, branch_name: branch?.name ?? '', role: r.role as CompanyRole, roleRowId: r.id });
      branchRolesByUser.set(r.user_id, arr);
    } else {
      companyRoleByUser.set(r.user_id, { role: r.role as CompanyRole, roleRowId: r.id });
    }
  }

  const companyEmployees = (companyUsers ?? []).map((u: any) => ({
    user: {
      id: u.id,
      user_number: u.user_number,
      first_name: u.first_name,
      last_name: u.last_name,
      email: u.email,
      photo_url: u.photo_url ?? undefined,
    },
    companyRole: companyRoleByUser.get(u.id) ?? undefined,
    branchRoles: branchRolesByUser.get(u.id) ?? [],
  }));

  return {
    company,
    branches,
    roles: formattedRoles,
    companyEmployees,
    creator: creator
      ? {
          id: creator.id,
          user_number: creator.user_number,
          first_name: creator.first_name,
          last_name: creator.last_name,
          email: creator.email,
          photo_url: creator.photo_url ?? undefined,
          role: (creatorRole?.role as 'ADMIN' | 'WORKER') ?? 'ADMIN',
        }
      : null,
  };
}

export async function updateCompanyUserRoleAction(companyId: string, roleId: string, role: CompanyRole) {
  const authUser = await requireAuth();

  const isCompanyAdmin = authUser.global_role === 'SUPERADMIN' || 
    authUser.company_id === companyId || 
    authUser.companyRoles.some((r: { company_id: string; branch_id: string | null; role: string }) => r.company_id === companyId && r.branch_id === null && r.role === 'ADMIN');

  if (!isCompanyAdmin) throw new Error('Forbidden');

  const { data: roleRow } = await supabase
    .from('user_company_roles')
    .select('id, company_id, branch_id, user_id')
    .eq('id', roleId)
    .single();

  if (!roleRow || roleRow.company_id !== companyId) throw new Error('Not found');
  if (roleRow.branch_id != null) throw new Error('Tylko rola na poziomie firmy moĹĽe byÄ‡ zmieniona tutaj');
  if (role !== 'ADMIN' && role !== 'WORKER') throw new Error('role musi byÄ‡ ADMIN lub WORKER');

  const { data, error } = await supabase
    .from('user_company_roles')
    .update({ role })
    .eq('id', roleId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return data;
}

/**
 * Kończy Setup Wizard dla firmy, ustawiając flagę zakończenia.
 */
export async function completeSetupWizardAction(companyId: string) {
  const authUser = await requireAuth();

  const isCompanyAdmin = authUser.global_role === 'SUPERADMIN' || 
    authUser.companyRoles.some((r: any) => r.company_id === companyId && r.branch_id === null && r.role === 'ADMIN');

  if (!isCompanyAdmin) throw new Error('Brak uprawnień do zakończenia konfiguracji');

  const { error } = await supabase
    .from('companies')
    .update({ setup_wizard_completed_at: new Date().toISOString() })
    .eq('id', companyId);

  if (error) throw new Error(error.message);
  
  revalidatePath('/', 'layout');
  revalidatePath('/company/panel');
  return { success: true };
}

