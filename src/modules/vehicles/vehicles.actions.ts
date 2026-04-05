'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';

// Typy
export interface VehicleData {
  name: string;
  branch_id: string;
  company_id: string;
  photo_url?: string | null;
  model?: string | null;
  manufacturer?: string | null;
  fuel_type?: string | null;
  seats_count?: number | null;
  color?: string | null;
  registration_number?: string | null;
  inspection_date?: string | null;
  insurance_date?: string | null;
}

// Funkcja pomocnicza
function canAccessBranch(
  authUser: { global_role?: string; company_id?: string | null; companyRoles?: { branch_id: string | null; company_id: string; role: string }[] },
  branchId: string,
  companyId: string
) {
  if (authUser.global_role === 'SUPERADMIN') return true;
  if (authUser.company_id === companyId) return true;
  return authUser.companyRoles?.some(
    (r) => r.branch_id === branchId || (r.company_id === companyId && r.branch_id === null && r.role === 'ADMIN')
  ) ?? false;
}

export async function getBranchVehiclesAction(branchId: string) {
  const authUser = await requireAuth();

  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const { data, error } = await supabase
    .from('vehicles')
    .select('*, added_by:users!added_by_user_id(id, first_name, last_name, user_number)')
    .eq('branch_id', branchId)
    .order('vehicle_number');

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addVehicleAction(data: VehicleData) {
  const authUser = await requireAuth();

  if (!data.name?.trim()) throw new Error('Nazwa jest wymagana');
  if (!data.branch_id || !data.company_id) throw new Error('Brak danych oddziaĹ‚u/firmy');
  if (!canAccessBranch(authUser, data.branch_id, data.company_id)) throw new Error('Brak uprawnieĹ„');

  // Generowanie nr pojazdu
  const { data: existing } = await supabase
    .from('vehicles')
    .select('vehicle_number')
    .eq('branch_id', data.branch_id)
    .like('vehicle_number', 'VEH-%')
    .order('vehicle_number', { ascending: false })
    .limit(1);

  let nextNum = 1;
  if (existing?.[0]?.vehicle_number) {
    const m = existing[0].vehicle_number.match(/^VEH-(\d+)$/);
    if (m) nextNum = parseInt(m[1], 10) + 1;
  }
  const vehicle_number = `VEH-${nextNum}`;

  const insert: Record<string, unknown> = {
    vehicle_number,
    name: data.name.trim(),
    company_id: data.company_id,
    branch_id: data.branch_id,
    added_by_user_id: authUser.id,
    added_at: new Date().toISOString(),
    photo_url: data.photo_url || null,
    model: data.model?.trim() || null,
    manufacturer: data.manufacturer?.trim() || null,
    fuel_type: data.fuel_type?.trim() || null,
    seats_count: data.seats_count || null,
    color: data.color?.trim() || null,
    registration_number: data.registration_number?.trim() || null,
    inspection_date: data.inspection_date || null,
    insurance_date: data.insurance_date || null,
  };

  const { data: insertedData, error } = await supabase.from('vehicles').insert(insert).select().single();

  if (error) throw new Error(error.message);
  return insertedData;
}
