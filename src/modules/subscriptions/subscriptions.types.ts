export type PlanType = 'FIRMA' | 'SKLEP' | 'KREMATORIUM' | 'FIRMA_KREMATORIUM';

export type SubscriptionPlan = {
  id: string;
  code: string;
  name: string;
  plan_type: PlanType;
  price_per_year: number;
  demo_days: number;
  max_branches: number;
  includes_crematorium: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CompanySubscriptionDetails = {
  company_number: string | null;
  current_plan_id: string | null;
  subscription_status: string | null;
  subscription_valid_until: string | null;
  referred_by_company_id: string | null;
  plan?: SubscriptionPlan | null;
};

export type ReferralReward = {
  id: string;
  referrer_company_id: string;
  invited_company_id: string;
  months_awarded: number;
  created_at: string;
  invited_company?: {
    id: string;
    name: string;
    company_number: string;
  };
};
