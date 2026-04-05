'use server';

import { supabaseAdmin as supabase } from '@/lib/supabase';
import { requireAuth, requireSuperAdmin } from '@/modules/auth/auth.service';
import type { SubscriptionPlan, CompanySubscriptionDetails, ReferralReward } from './subscriptions.types';

export async function getAllSubscriptionPlansAction(): Promise<SubscriptionPlan[]> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .select('*')
    .order('price_per_year', { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function upsertSubscriptionPlanAction(payload: Partial<SubscriptionPlan>) {
  // Only superadmin can manage configuration
  await requireSuperAdmin();

  const { id, created_at, updated_at, ...updateData } = payload;
  
  if (id) {
    const { data, error } = await supabase
      .from('subscription_plans')
      .update({ ...updateData, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  } else {
    const { data, error } = await supabase
      .from('subscription_plans')
      .insert(updateData as any)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
}

export async function deleteSubscriptionPlanAction(id: string) {
  await requireSuperAdmin();
  const { error } = await supabase.from('subscription_plans').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return true;
}

export async function getCompanySubscriptionAction(companyId: string): Promise<CompanySubscriptionDetails | null> {
  await requireAuth(); 
  // RLS typically bypassed by admin since action is running with supabaseAdmin, 
  // but we assume user is authorized to see their company.
  
  const { data, error } = await supabase
    .from('companies')
    .select(`
      company_number,
      current_plan_id,
      subscription_status,
      subscription_valid_until,
      referred_by_company_id,
      plan:subscription_plans!companies_current_plan_id_fkey(*)
    `)
    .eq('id', companyId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as any;
}

export async function getCompanyReferralsAction(companyId: string): Promise<ReferralReward[]> {
  await requireAuth();
  
  const { data, error } = await supabase
    .from('referral_rewards')
    .select(`
      id,
      referrer_company_id,
      invited_company_id,
      months_awarded,
      created_at,
      invited_company:companies!invited_company_id(id, name, company_number)
    `)
    .eq('referrer_company_id', companyId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data as any;
}

export async function applyReferralCodeAction(companyId: string, referralCode: string) {
  // Tylko dla Admina firmy ustawiającego referala
  const authUser = await requireAuth();

  const { data: referrer, error: refError } = await supabase
    .from('companies')
    .select('id, subscription_status')
    .eq('company_number', referralCode.toUpperCase())
    .maybeSingle();

  if (refError || !referrer) throw new Error('Podany kod polecający nie istnieje');
  if (referrer.id === companyId) throw new Error('Nie możesz polecić sam siebie');
  // W systemie można zablokować polecenia od firm DEMO, ale tu polegamy na referencyjnym module

  // Ustaw referred_by_company_id
  const { error: updateErr } = await supabase
    .from('companies')
    .update({ referred_by_company_id: referrer.id })
    .eq('id', companyId)
    .is('referred_by_company_id', null); // prevent overriding

  if (updateErr) throw new Error('Nie udało się przypisać kodu. Być może był już użyty.');
  
  return true;
}

export async function mockPurchaseSubscriptionAction(companyId: string, planId: string) {
  await requireAuth();

  // "Zakup" subskrypcji - daje +1 Rok
  const { data: plan } = await supabase.from('subscription_plans').select('id, name').eq('id', planId).single();
  if (!plan) throw new Error('Nieprawidłowy plan');

  // Dla uproszczenia (Brak bramek płatności) - po prostu akceptujemy mock
  const validUntil = new Date();
  validUntil.setFullYear(validUntil.getFullYear() + 1);

  const { data: updatedCompany, error } = await supabase
    .from('companies')
    .update({
      current_plan_id: planId,
      subscription_status: 'ACTIVE',
      subscription_valid_until: validUntil.toISOString()
    })
    .eq('id', companyId)
    .select('id, referred_by_company_id')
    .single();

  if (error) throw new Error(error.message);

  // LOGIKA POLECEŃ (Referrals Reward)
  // Jeżeli przehandlowała z DEMO na ACTIVE *Oraz* ma polecającego:
  if (updatedCompany.referred_by_company_id) {
    // Check if we haven't rewarded yet
    const { data: existingReward } = await supabase
      .from('referral_rewards')
      .select('id')
      .eq('invited_company_id', companyId)
      .maybeSingle();

    if (!existingReward) {
      // 1) Dodaj log
      await supabase.from('referral_rewards').insert({
        referrer_company_id: updatedCompany.referred_by_company_id,
        invited_company_id: companyId,
        months_awarded: 1
      });

      // 2) Wydłuż pakiet polecającemu + 1 Miesiąc (jeśli ma ważny expiry)
      const { data: refCompany } = await supabase
        .from('companies')
        .select('subscription_valid_until')
        .eq('id', updatedCompany.referred_by_company_id)
        .single();
      
      if (refCompany && refCompany.subscription_valid_until) {
        const refValidDate = new Date(refCompany.subscription_valid_until);
        refValidDate.setMonth(refValidDate.getMonth() + 1);
        await supabase
          .from('companies')
          .update({ subscription_valid_until: refValidDate.toISOString() })
          .eq('id', updatedCompany.referred_by_company_id);
      }

      // 3) Wydłuż pakiet ZAPROSZONEMU + 1 miesiąc za użycie kodu (czyli to my)
      const invitedValidDate = new Date(validUntil);
      invitedValidDate.setMonth(invitedValidDate.getMonth() + 1);
      await supabase
        .from('companies')
        .update({ subscription_valid_until: invitedValidDate.toISOString() })
        .eq('id', companyId);
    }
  }

  return true;
}
