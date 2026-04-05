import type { UserPermissions } from '@/types';

export interface BranchEmployeeRow {
  id: string; // ID roli
  user_id: string;
  company_id: string;
  branch_id: string;
  role: string;
  contract_start: string | null;
  contract_end: string | null;
  hourly_rate: number | null;
  vacation_days_total: number | null;
  vacation_days_used: number | null;
  permissions?: UserPermissions | null;
  added_at: string | null;
  user_number: string;
  first_name: string;
  last_name: string;
  email: string;
  photo_url: string | null;
  has_driving_license: boolean;
  birth_date: string | null;
  city: string | null;
  phone: string | null;
  branch_name: string | null;
}

export type ModalTab = 'summary' | 'personal' | 'leave' | 'contract' | 'shift_scheme' | 'schedule' | 'billing' | 'access';
