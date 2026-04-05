'use server';

import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { FUNERAL_EVENT_TYPES, DEFAULT_EVENT_COLORS, type BranchFuneralEventColors } from './funerals.event-colors';

export type FuneralEventType = 'BODY_PICKUP' | 'CREMATION' | 'FAREWELL';

export interface FuneralEvent {
  id: string;
  funeral_id: string;
  event_type: string;
  scheduled_at: string;
  notes: string | null;
}

export interface FuneralProduct {
  id: string;
  funeral_id: string;
  branch_funeral_link_id: string;
  link_name?: string;
  product_id: string;
  product_name?: string;
  product_number?: string;
  quantity: number;
  unit_price: number;
}

export interface Funeral {
  id: string;
  company_id: string;
  branch_id: string;
  funeral_number: string;
  deceased_first_name: string | null;
  deceased_last_name: string | null;
  deceased_street: string | null;
  deceased_postal_code: string | null;
  deceased_city: string | null;
  deceased_date_of_death: string | null;
  body_pickup_address: string | null;
  deceased_date_of_birth: string | null;
  deceased_place_of_birth: string | null;
  death_certificate_number: string | null;
  registry_office: string | null;
  commissioning_first_name: string | null;
  commissioning_last_name: string | null;
  commissioning_phone: string | null;
  commissioning_street: string | null;
  commissioning_postal_code: string | null;
  commissioning_city: string | null;
  commissioning_id_number: string | null;
  commissioning_id_series: string | null;
  commissioning_email: string | null;
  partner_company_id: string | null;
  body_pickup_departure_at: string | null;
  pension_number?: string | null;
  employer_nip_or_data?: string | null;
  bank_account_number?: string | null;
  death_certificate_url?: string | null;
  kinship_certificate_url?: string | null;
  employment_certificate_url?: string | null;
  zus_status?: string | null;
  zus_allowance_amount?: number | null;
  deceased_id_front_url?: string | null;
  deceased_id_back_url?: string | null;
  deceased_death_cert_url?: string | null;
  deceased_zus_card_url?: string | null;
  deceased_death_card_url?: string | null;
  commissioning_id_front_url?: string | null;
  commissioning_id_back_url?: string | null;
  marriage_certificate_url?: string | null;
  zus_death_cert_url?: string | null;
  zus_kinship_url?: string | null;
  zus_employment_url?: string | null;
  created_at: string;
  updated_at: string;
  vehicles?: { id: string; name: string; vehicle_number?: string }[];
  employees?: { user_id: string; first_name: string; last_name: string }[];
  partner_company?: { name: string; street: string | null; city: string | null } | null;
  events?: FuneralEvent[];
  products?: FuneralProduct[];
}

function canAccessBranch(
  authUser: { global_role?: string; company_id?: string | null; companyRoles?: { branch_id: string | null; company_id: string; role: string }[] },
  branchId: string,
  companyId?: string
) {
  if (authUser.global_role === 'SUPERADMIN') return true;
  if (companyId && authUser.company_id === companyId) return true;
  return authUser.companyRoles?.some(
    (r) => r.branch_id === branchId || (r.company_id === companyId && r.branch_id === null && r.role === 'ADMIN')
  ) ?? false;
}

async function nextFuneralNumber(branchId: string): Promise<string> {
  const { data: branch } = await supabase.from('branches').select('branch_number').eq('id', branchId).single();
  const branchNum = (branch as { branch_number?: string } | null)?.branch_number ?? '1';

  const { data: last } = await supabase
    .from('funerals')
    .select('funeral_number')
    .eq('branch_id', branchId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  let next = 1;
  if (last?.funeral_number) {
    const pogMatch = last.funeral_number.match(/\/POG-(\d+)$/i);
    const oldMatch = last.funeral_number.match(/^POGR-(\d+)$/i);
    if (pogMatch) next = parseInt(pogMatch[1], 10) + 1;
    else if (oldMatch) next = parseInt(oldMatch[1], 10) + 1;
  }
  return `${branchNum}/POG-${String(next).padStart(3, '0')}`;
}

/** Zwraca nastÄ™pny numer pogrzebu dla oddziaĹ‚u (do podglÄ…du w formularzu przed zapisem). */
export async function getNextFuneralNumberAction(branchId: string): Promise<string> {
  const authUser = await requireAuth();
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');
  return nextFuneralNumber(branchId);
}

export async function getFuneralsAction(branchId: string): Promise<Funeral[]> {
  const authUser = await requireAuth();
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const { data: rows, error } = await supabase
    .from('funerals')
    .select(`
      *,
      partner_company:partner_companies!partner_company_id(name, street, city)
    `)
    .eq('branch_id', branchId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  const funerals = (rows ?? []) as (Funeral & { partner_company?: unknown })[];

  const funeralIds = funerals.map((f) => f.id);
  const { data: allFp } = await supabase
    .from('funeral_products')
    .select('id, funeral_id, branch_funeral_link_id, product_id, quantity, unit_price')
    .in('funeral_id', funeralIds);
  let linkIds: string[] = [];
  let productIds: string[] = [];
  if (allFp?.length) {
    linkIds = Array.from(new Set(allFp.map((r: any) => r.branch_funeral_link_id as string)));
    productIds = Array.from(new Set(allFp.map((r: any) => r.product_id as string)));
  }
  const [linksRes, prodsRes] = await Promise.all([
    linkIds.length ? supabase.from('branch_funeral_links').select('id, name').in('id', linkIds) : { data: [] },
    productIds.length ? supabase.from('products').select('id, name, product_number').in('id', productIds) : { data: [] },
  ]);
  const linkMap = new Map((linksRes.data ?? []).map((l: { id: string; name: string }) => [l.id, l.name]));
  const prodMap = new Map<string, { name: string; number?: string }>((prodsRes.data ?? []).map((p: any) => [p.id, { name: p.name, number: p.product_number }]));

  const [vehiclesRes, employeesRes, eventsRes] = await Promise.all([
    funeralIds.length ? supabase.from('funeral_vehicles').select('funeral_id, vehicle_id').in('funeral_id', funeralIds) : { data: [] },
    funeralIds.length ? supabase.from('funeral_employees').select('funeral_id, user_id').in('funeral_id', funeralIds) : { data: [] },
    funeralIds.length ? supabase.from('funeral_events').select('*').in('funeral_id', funeralIds).order('scheduled_at') : { data: [] },
  ]);

  const allVehicleIds = Array.from(new Set((vehiclesRes.data ?? []).map((r: any) => r.vehicle_id)));
  const allUserIds = Array.from(new Set((employeesRes.data ?? []).map((r: any) => r.user_id)));

  const [vRes, uRes] = await Promise.all([
    allVehicleIds.length ? supabase.from('vehicles').select('id, name, vehicle_number').in('id', allVehicleIds) : { data: [] },
    allUserIds.length ? supabase.from('users').select('id, first_name, last_name').in('id', allUserIds) : { data: [] },
  ]);

  const vehiclesMap = new Map((vRes.data ?? []).map((v: any) => [v.id, v]));
  const usersMap = new Map((uRes.data ?? []).map((u: any) => [u.id, u]));

  const fvMap = new Map<string, any[]>();
  for (const row of (vehiclesRes.data ?? [])) {
    if (!fvMap.has(row.funeral_id)) fvMap.set(row.funeral_id, []);
    const vInfo = vehiclesMap.get(row.vehicle_id);
    if (vInfo) fvMap.get(row.funeral_id)!.push(vInfo);
  }

  const fuMap = new Map<string, any[]>();
  for (const row of (employeesRes.data ?? [])) {
    if (!fuMap.has(row.funeral_id)) fuMap.set(row.funeral_id, []);
    const uInfo = usersMap.get(row.user_id) as { id: string; first_name: string; last_name: string } | undefined;
    if (uInfo) {
      fuMap.get(row.funeral_id)!.push({
        user_id: uInfo.id,
        first_name: uInfo.first_name,
        last_name: uInfo.last_name,
      });
    }
  }

  const feMap = new Map<string, any[]>();
  for (const row of (eventsRes.data ?? [])) {
    if (!feMap.has(row.funeral_id)) feMap.set(row.funeral_id, []);
    feMap.get(row.funeral_id)!.push(row);
  }

  const withRelations = funerals.map((f) => {
    const products: FuneralProduct[] = (allFp ?? [])
      .filter((r: { funeral_id: string }) => r.funeral_id === f.id)
      .map((r: { id: string; funeral_id: string; branch_funeral_link_id: string; product_id: string; quantity: number; unit_price: number }) => ({
        id: r.id,
        funeral_id: r.funeral_id,
        branch_funeral_link_id: r.branch_funeral_link_id,
        link_name: linkMap.get(r.branch_funeral_link_id),
        product_id: r.product_id,
        product_name: prodMap.get(r.product_id)?.name,
        product_number: prodMap.get(r.product_id)?.number,
        quantity: r.quantity,
        unit_price: r.unit_price,
      }));
      
    const { partner_company, ...rest } = f;
    return {
      ...rest,
      partner_company: partner_company ?? null,
      vehicles: fvMap.get(f.id) || [],
      employees: fuMap.get(f.id) || [],
      events: feMap.get(f.id) || [],
      products,
    } as Funeral;
  });

  return withRelations;
}

export async function getFuneralByIdAction(funeralId: string): Promise<Funeral | null> {
  const authUser = await requireAuth();
  const { data: f, error } = await supabase
    .from('funerals')
    .select('*, partner_company:partner_companies!partner_company_id(name, street, city)')
    .eq('id', funeralId)
    .single();
  if (error || !f) return null;
  const branchId = (f as { branch_id: string }).branch_id;
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch || !canAccessBranch(authUser, branchId, branch.company_id)) return null;

  const [vehiclesRes, employeesRes, eventsRes] = await Promise.all([
    supabase.from('funeral_vehicles').select('vehicle_id').eq('funeral_id', funeralId),
    supabase.from('funeral_employees').select('user_id').eq('funeral_id', funeralId),
    supabase.from('funeral_events').select('*').eq('funeral_id', funeralId).order('scheduled_at'),
  ]);
  const vehicleIds = (vehiclesRes.data ?? []).map((r: { vehicle_id: string }) => r.vehicle_id);
  const userIds = (employeesRes.data ?? []).map((r: { user_id: string }) => r.user_id);
  let vehicles: { id: string; name: string; vehicle_number?: string }[] = [];
  let employees: { user_id: string; first_name: string; last_name: string }[] = [];
  if (vehicleIds.length) {
    const { data: v } = await supabase.from('vehicles').select('id, name, vehicle_number').in('id', vehicleIds);
    vehicles = v ?? [];
  }
  if (userIds.length) {
    const { data: u } = await supabase.from('users').select('id, first_name, last_name').in('id', userIds);
    employees = (u ?? []).map((x: { id: string; first_name: string; last_name: string }) => ({
      user_id: x.id,
      first_name: x.first_name,
      last_name: x.last_name,
    }));
  }
  const { data: fpRows } = await supabase
    .from('funeral_products')
    .select('id, funeral_id, branch_funeral_link_id, product_id, quantity, unit_price')
    .eq('funeral_id', funeralId);
  let products: FuneralProduct[] = [];
  if (fpRows?.length) {
    const linkIds = Array.from(new Set(fpRows.map((r: any) => r.branch_funeral_link_id as string)));
    const productIds = Array.from(new Set(fpRows.map((r: any) => r.product_id as string)));
    const [linksRes, prodsRes] = await Promise.all([
      supabase.from('branch_funeral_links').select('id, name').in('id', linkIds),
      supabase.from('products').select('id, name, product_number').in('id', productIds),
    ]);
    const linkMap = new Map((linksRes.data ?? []).map((l: { id: string; name: string }) => [l.id, l.name]));
    const prodMap = new Map<string, { name: string; number?: string }>((prodsRes.data ?? []).map((p: any) => [p.id, { name: p.name, number: p.product_number }]));
    products = fpRows.map((r: { id: string; funeral_id: string; branch_funeral_link_id: string; product_id: string; quantity: number; unit_price: number }) => ({
      id: r.id,
      funeral_id: r.funeral_id,
      branch_funeral_link_id: r.branch_funeral_link_id,
      link_name: linkMap.get(r.branch_funeral_link_id),
      product_id: r.product_id,
      product_name: prodMap.get(r.product_id)?.name,
      product_number: prodMap.get(r.product_id)?.number,
      quantity: r.quantity,
      unit_price: r.unit_price,
    }));
  }
  const { partner_company, ...rest } = f as Funeral & { partner_company?: unknown };
  return {
    ...rest,
    partner_company: partner_company ?? null,
    vehicles,
    employees,
    events: eventsRes.data ?? [],
    products,
  } as Funeral;
}

export async function getFuneralEventsForDayAction(branchId: string, date: string): Promise<{ event: FuneralEvent; funeral: any }[]> {
  const authUser = await requireAuth();
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const { data: funeralIds } = await supabase.from('funerals').select('id').eq('branch_id', branchId);
  const ids = (funeralIds ?? []).map((r: { id: string }) => r.id);
  if (ids.length === 0) return [];

  const dayStart = `${date}T00:00:00.000Z`;
  const dayEnd = `${date}T23:59:59.999Z`;
  const { data: events, error } = await supabase
    .from('funeral_events')
    .select('*')
    .in('funeral_id', ids)
    .gte('scheduled_at', dayStart)
    .lte('scheduled_at', dayEnd)
    .order('scheduled_at');
  if (error) throw new Error(error.message);
  if (!events?.length) return [];

  const funeralIdList = Array.from(new Set(events.map((e: any) => e.funeral_id as string)));
  const { data: funerals } = await supabase.from('funerals').select(`
    *,
    partner_company:partner_companies!partner_company_id(name),
    cremation_partner:partner_companies!cremation_partner_company_id(name),
    mass_partner:partner_companies!mass_partner_company_id(name),
    farewell_partner:partner_companies!farewell_partner_company_id(name),
    cemetery_partner:partner_companies!cemetery_partner_company_id(name)
  `).in('id', funeralIdList);
  const funeralMap = new Map((funerals ?? []).map((f: any) => [f.id, f]));

  return events.map((e: { id: string; funeral_id: string; event_type: string; scheduled_at: string; notes: string | null }) => ({
    event: { id: e.id, funeral_id: e.funeral_id, event_type: e.event_type, scheduled_at: e.scheduled_at, notes: e.notes } as FuneralEvent,
    funeral: funeralMap.get(e.funeral_id) ?? { id: e.funeral_id, funeral_number: '', deceased_first_name: null, deceased_last_name: null },
  }));
}

/** Jeden POST: lista spraw + wydarzenia dnia + kolory (Ĺ‚adowanie zakĹ‚adki Pogrzeby / bootstrap oddziaĹ‚u). */
export async function getFuneralsTabBootstrapAction(branchId: string, scheduleDateIso: string) {
  const [funerals, dayEvents, eventColors] = await Promise.all([
    getFuneralsAction(branchId),
    getFuneralEventsForDayAction(branchId, scheduleDateIso),
    getBranchFuneralEventColorsAction(branchId),
  ]);
  return { funerals, dayEvents, eventColors };
}

export interface CreateFuneralInput {
  branch_id: string;
  company_id: string;
  deceased_first_name: string;
  deceased_last_name?: string | null;
  body_pickup_address?: string | null;
  partner_company_id?: string | null;
  commissioning_first_name?: string | null;
  commissioning_last_name?: string | null;
  commissioning_phone?: string | null;
  body_pickup_departure_at?: string | null;
  vehicle_ids?: string[];
  employee_ids?: string[];
  deceased?: Partial<Record<string, string | null>>;
  commissioning?: Partial<Record<string, string | null>>;
  // Planowanie
  funeral_type?: 'NORMAL' | 'CREMATION';
  cremation_partner_company_id?: string | null;
  cremation_at?: string | null;
  cremation_family_present?: boolean | null;
  cremation_confirmed?: boolean;
  cremation_employee_ids?: string[];
  cremation_vehicle_ids?: string[];
  cemetery_partner_company_id?: string | null;
  cemetery_custom_text?: string | null;
  cemetery_address?: string | null;
  cemetery_grave_type?: string | null;
  cemetery_grave_opening?: 'cemetery' | 'own' | null;
  cemetery_grave_closing?: 'cemetery' | 'own' | null;
  mass_partner_company_id?: string | null;
  mass_custom_text?: string | null;
  mass_at?: string | null;
  farewell_partner_company_id?: string | null;
  farewell_custom_text?: string | null;
  farewell_at?: string | null;
  funeral_products?: { branch_funeral_link_id: string; product_id: string; quantity: number; unit_price: number }[];
  pension_number?: string | null;
  employer_nip_or_data?: string | null;
  bank_account_number?: string | null;
  death_certificate_url?: string | null;
  kinship_certificate_url?: string | null;
  employment_certificate_url?: string | null;
  zus_status?: string | null;
  zus_allowance_amount?: number | null;
  deceased_id_front_url?: string | null;
  deceased_id_back_url?: string | null;
  deceased_death_cert_url?: string | null;
  deceased_zus_card_url?: string | null;
  deceased_death_card_url?: string | null;
  commissioning_id_front_url?: string | null;
  commissioning_id_back_url?: string | null;
  marriage_certificate_url?: string | null;
  zus_death_cert_url?: string | null;
  zus_kinship_url?: string | null;
  zus_employment_url?: string | null;
}

export async function createFuneralAction(input: CreateFuneralInput): Promise<Funeral> {
  const authUser = await requireAuth();
  if (!canAccessBranch(authUser, input.branch_id, input.company_id)) throw new Error('Brak uprawnieĹ„');
  if (!input.deceased_first_name?.trim()) throw new Error('ImiÄ™ zmarĹ‚ego jest wymagane');

  const funeralNumber = await nextFuneralNumber(input.branch_id);
  const now = new Date().toISOString();
  const departureAt = input.body_pickup_departure_at ?? now;

  const { data: funeral, error: err } = await supabase
    .from('funerals')
    .insert({
      company_id: input.company_id,
      branch_id: input.branch_id,
      funeral_number: funeralNumber,
      deceased_first_name: input.deceased_first_name.trim(),
      deceased_last_name: input.deceased_last_name?.trim() || null,
      body_pickup_address: input.body_pickup_address?.trim() || null,
      partner_company_id: input.partner_company_id || null,
      commissioning_first_name: input.commissioning_first_name?.trim() || null,
      commissioning_last_name: input.commissioning_last_name?.trim() || null,
      commissioning_phone: input.commissioning_phone?.trim() || null,
      body_pickup_departure_at: departureAt,
      updated_at: now,
      deceased_street: input.deceased?.deceased_street?.trim() || null,
      deceased_postal_code: input.deceased?.deceased_postal_code?.trim() || null,
      deceased_city: input.deceased?.deceased_city?.trim() || null,
      deceased_date_of_death: input.deceased?.deceased_date_of_death || null,
      deceased_date_of_birth: input.deceased?.deceased_date_of_birth || null,
      deceased_place_of_birth: input.deceased?.deceased_place_of_birth?.trim() || null,
      death_certificate_number: input.deceased?.death_certificate_number?.trim() || null,
      registry_office: input.deceased?.registry_office?.trim() || null,
      commissioning_street: input.commissioning?.commissioning_street?.trim() || null,
      commissioning_postal_code: input.commissioning?.commissioning_postal_code?.trim() || null,
      commissioning_city: input.commissioning?.commissioning_city?.trim() || null,
      commissioning_id_number: input.commissioning?.commissioning_id_number?.trim() || null,
      commissioning_id_series: input.commissioning?.commissioning_id_series?.trim() || null,
      commissioning_email: input.commissioning?.commissioning_email?.trim() || null,
      funeral_type: input.funeral_type ?? 'NORMAL',
      cremation_partner_company_id: input.cremation_partner_company_id || null,
      cremation_at: input.cremation_at || null,
      cremation_family_present: input.cremation_family_present ?? false,
      cremation_confirmed: input.cremation_confirmed ?? false,
      cremation_employee_ids: input.cremation_employee_ids ?? [],
      cremation_vehicle_ids: input.cremation_vehicle_ids ?? [],
      cemetery_partner_company_id: input.cemetery_partner_company_id || null,
      cemetery_custom_text: input.cemetery_custom_text?.trim() || null,
      cemetery_address: input.cemetery_address?.trim() || null,
      cemetery_grave_type: input.cemetery_grave_type || null,
      cemetery_grave_opening: input.cemetery_grave_opening || null,
      cemetery_grave_closing: input.cemetery_grave_closing || null,
      mass_partner_company_id: input.mass_partner_company_id || null,
      mass_custom_text: input.mass_custom_text?.trim() || null,
      mass_at: input.mass_at || null,
      farewell_partner_company_id: input.farewell_partner_company_id || null,
      farewell_custom_text: input.farewell_custom_text?.trim() || null,
      farewell_at: input.farewell_at || null,
      pension_number: input.pension_number?.trim() || null,
      employer_nip_or_data: input.employer_nip_or_data?.trim() || null,
      bank_account_number: input.bank_account_number?.trim() || null,
      death_certificate_url: input.death_certificate_url || null,
      kinship_certificate_url: input.kinship_certificate_url || null,
      employment_certificate_url: input.employment_certificate_url || null,
      zus_status: input.zus_status || 'BRAK',
      zus_allowance_amount: input.zus_allowance_amount ?? 4000.00,
      deceased_id_front_url: input.deceased_id_front_url || null,
      deceased_id_back_url: input.deceased_id_back_url || null,
      deceased_death_cert_url: input.deceased_death_cert_url || null,
      deceased_zus_card_url: input.deceased_zus_card_url || null,
      deceased_death_card_url: input.deceased_death_card_url || null,
      commissioning_id_front_url: input.commissioning_id_front_url || null,
      commissioning_id_back_url: input.commissioning_id_back_url || null,
      marriage_certificate_url: input.marriage_certificate_url || null,
      zus_death_cert_url: input.zus_death_cert_url || null,
      zus_kinship_url: input.zus_kinship_url || null,
      zus_employment_url: input.zus_employment_url || null,
    })
    .select()
    .single();

  if (err) throw new Error(err.message);

  await supabase.from('funeral_events').insert({
    funeral_id: funeral.id,
    event_type: 'BODY_PICKUP',
    scheduled_at: departureAt,
    notes: null,
  });

  if (input.cremation_at) {
    await supabase.from('funeral_events').insert({
      funeral_id: funeral.id,
      event_type: 'CREMATION',
      scheduled_at: input.cremation_at,
      notes: null,
    });
  }
  if (input.farewell_at) {
    await supabase.from('funeral_events').insert({
      funeral_id: funeral.id,
      event_type: 'FAREWELL',
      scheduled_at: input.farewell_at,
      notes: null,
    });
  }

  if (input.vehicle_ids?.length) {
    await supabase.from('funeral_vehicles').insert(
      input.vehicle_ids.map((vehicle_id) => ({ funeral_id: funeral.id, vehicle_id }))
    );
  }
  if (input.employee_ids?.length) {
    await supabase.from('funeral_employees').insert(
      input.employee_ids.map((user_id) => ({ funeral_id: funeral.id, user_id }))
    );
  }
  if (input.funeral_products?.length) {
    await supabase.from('funeral_products').insert(
      input.funeral_products.map((fp) => ({
        funeral_id: funeral.id,
        branch_funeral_link_id: fp.branch_funeral_link_id,
        product_id: fp.product_id,
        quantity: fp.quantity,
        unit_price: fp.unit_price,
      }))
    );
  }

  await supabase.from('funeral_edit_history').insert({
    funeral_id: funeral.id,
    edited_by_user_id: (authUser as { id?: string }).id ?? null,
    change_summary: 'Utworzono',
  });

  const full = await getFuneralByIdAction(funeral.id);
  return full!;
}

export type UpdateFuneralInput = Partial<{
  deceased_first_name: string | null;
  deceased_last_name: string | null;
  deceased_street: string | null;
  deceased_postal_code: string | null;
  deceased_city: string | null;
  deceased_date_of_death: string | null;
  body_pickup_address: string | null;
  deceased_date_of_birth: string | null;
  deceased_place_of_birth: string | null;
  death_certificate_number: string | null;
  registry_office: string | null;
  commissioning_first_name: string | null;
  commissioning_last_name: string | null;
  commissioning_phone: string | null;
  commissioning_street: string | null;
  commissioning_postal_code: string | null;
  commissioning_city: string | null;
  commissioning_id_number: string | null;
  commissioning_id_series: string | null;
  commissioning_email: string | null;
  partner_company_id: string | null;
  body_pickup_departure_at: string | null;
  vehicle_ids: string[];
  employee_ids: string[];
  funeral_type: string | null;
  cremation_partner_company_id: string | null;
  cremation_at: string | null;
  cremation_family_present: boolean | null;
  cremation_confirmed: boolean;
  cremation_employee_ids: string[];
  cremation_vehicle_ids: string[];
  cemetery_partner_company_id: string | null;
  cemetery_custom_text: string | null;
  cemetery_address: string | null;
  cemetery_grave_type: string | null;
  cemetery_grave_opening: string | null;
  cemetery_grave_closing: string | null;
  mass_partner_company_id: string | null;
  mass_custom_text: string | null;
  mass_at: string | null;
  farewell_partner_company_id: string | null;
  farewell_custom_text: string | null;
  farewell_at: string | null;
  funeral_products?: { branch_funeral_link_id: string; product_id: string; quantity: number; unit_price: number }[];
  pension_number: string | null;
  employer_nip_or_data: string | null;
  bank_account_number: string | null;
  death_certificate_url: string | null;
  kinship_certificate_url: string | null;
  employment_certificate_url: string | null;
  zus_status: string | null;
  zus_allowance_amount: number | null;
  deceased_id_front_url: string | null;
  deceased_id_back_url: string | null;
  deceased_death_cert_url: string | null;
  deceased_zus_card_url: string | null;
  deceased_death_card_url: string | null;
  commissioning_id_front_url: string | null;
  commissioning_id_back_url: string | null;
  marriage_certificate_url: string | null;
  zus_death_cert_url: string | null;
  zus_kinship_url: string | null;
  zus_employment_url: string | null;
}>;

export async function updateFuneralAction(funeralId: string, data: UpdateFuneralInput): Promise<Funeral> {
  const authUser = await requireAuth();
  const { data: f } = await supabase.from('funerals').select('branch_id, company_id').eq('id', funeralId).single();
  if (!f) throw new Error('Nie znaleziono pogrzebu');
  if (!canAccessBranch(authUser, f.branch_id, f.company_id)) throw new Error('Brak uprawnieĹ„');

  const { vehicle_ids, employee_ids, cremation_employee_ids, cremation_vehicle_ids, funeral_products: fpInput, ...rest } = data;
  const updates: Record<string, unknown> = { ...rest, updated_at: new Date().toISOString() };
  if (cremation_employee_ids !== undefined) updates.cremation_employee_ids = cremation_employee_ids;
  if (cremation_vehicle_ids !== undefined) updates.cremation_vehicle_ids = cremation_vehicle_ids;
  Object.keys(updates).forEach((k) => {
    if (updates[k] === undefined) delete updates[k];
  });
  if (Object.keys(updates).length > 1) {
    const { error } = await supabase.from('funerals').update(updates).eq('id', funeralId);
    if (error) throw new Error(error.message);
  }
  if (vehicle_ids !== undefined) {
    await supabase.from('funeral_vehicles').delete().eq('funeral_id', funeralId);
    if (vehicle_ids.length)
      await supabase.from('funeral_vehicles').insert(vehicle_ids.map((vehicle_id) => ({ funeral_id: funeralId, vehicle_id })));
  }
  if (employee_ids !== undefined) {
    await supabase.from('funeral_employees').delete().eq('funeral_id', funeralId);
    if (employee_ids.length)
      await supabase.from('funeral_employees').insert(employee_ids.map((user_id) => ({ funeral_id: funeralId, user_id })));
  }
  if (data.body_pickup_departure_at !== undefined) {
    const { data: ev } = await supabase.from('funeral_events').select('id').eq('funeral_id', funeralId).eq('event_type', 'BODY_PICKUP').maybeSingle();
    if (ev) {
      const { error } = await supabase.from('funeral_events').update({ scheduled_at: data.body_pickup_departure_at }).eq('id', ev.id);
      if (error) throw new Error(error.message);
    } else if (data.body_pickup_departure_at) {
      const { error } = await supabase.from('funeral_events').insert({ funeral_id: funeralId, event_type: 'BODY_PICKUP', scheduled_at: data.body_pickup_departure_at, notes: null });
      if (error) throw new Error(error.message);
    }
  }
  if (data.cremation_at !== undefined) {
    const { data: ev } = await supabase.from('funeral_events').select('id').eq('funeral_id', funeralId).eq('event_type', 'CREMATION').maybeSingle();
    if (ev) {
      if (!data.cremation_at) {
        const { error } = await supabase.from('funeral_events').delete().eq('id', ev.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('funeral_events').update({ scheduled_at: data.cremation_at }).eq('id', ev.id);
        if (error) throw new Error(error.message);
      }
    } else if (data.cremation_at) {
      const { error } = await supabase.from('funeral_events').insert({ funeral_id: funeralId, event_type: 'CREMATION', scheduled_at: data.cremation_at, notes: null });
      if (error) throw new Error(error.message);
    }
  }
  if (data.farewell_at !== undefined) {
    const { data: ev } = await supabase.from('funeral_events').select('id').eq('funeral_id', funeralId).eq('event_type', 'FAREWELL').maybeSingle();
    if (ev) {
      if (!data.farewell_at) {
        const { error } = await supabase.from('funeral_events').delete().eq('id', ev.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('funeral_events').update({ scheduled_at: data.farewell_at }).eq('id', ev.id);
        if (error) throw new Error(error.message);
      }
    } else if (data.farewell_at) {
      const { error } = await supabase.from('funeral_events').insert({ funeral_id: funeralId, event_type: 'FAREWELL', scheduled_at: data.farewell_at, notes: null });
      if (error) throw new Error(error.message);
    }
  }
  if (data.mass_at !== undefined) {
    const { data: ev } = await supabase.from('funeral_events').select('id').eq('funeral_id', funeralId).eq('event_type', 'MASS').maybeSingle();
    if (ev) {
      if (!data.mass_at) {
        const { error } = await supabase.from('funeral_events').delete().eq('id', ev.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('funeral_events').update({ scheduled_at: data.mass_at }).eq('id', ev.id);
        if (error) throw new Error(error.message);
      }
    } else if (data.mass_at) {
      const { error } = await supabase.from('funeral_events').insert({ funeral_id: funeralId, event_type: 'MASS', scheduled_at: data.mass_at, notes: null });
      if (error) throw new Error(error.message);
    }
  }
  if (fpInput !== undefined) {
    const { error: delErr } = await supabase.from('funeral_products').delete().eq('funeral_id', funeralId);
    if (delErr) throw new Error(delErr.message);
    if (fpInput.length) {
      const { error } = await supabase.from('funeral_products').insert(
        fpInput.map((fp: { branch_funeral_link_id: string; product_id: string; quantity: number; unit_price: number }) => ({
          funeral_id: funeralId,
          branch_funeral_link_id: fp.branch_funeral_link_id,
          product_id: fp.product_id,
          quantity: fp.quantity,
          unit_price: fp.unit_price,
        }))
      );
      if (error) throw new Error(error.message);
    }
  }

  await supabase.from('funeral_edit_history').insert({
    funeral_id: funeralId,
    edited_by_user_id: (authUser as { id?: string }).id ?? null,
    change_summary: 'Zaktualizowano',
  });

  const full = await getFuneralByIdAction(funeralId);
  return full!;
}

export interface FuneralEditHistoryEntry {
  id: string;
  edited_at: string;
  change_summary: string | null;
  user: { first_name: string; last_name: string } | null;
}

export async function getFuneralEditHistoryAction(funeralId: string): Promise<FuneralEditHistoryEntry[]> {
  const authUser = await requireAuth();
  const { data: f } = await supabase.from('funerals').select('branch_id, company_id').eq('id', funeralId).single();
  if (!f) return [];
  if (!canAccessBranch(authUser, f.branch_id, f.company_id)) return [];

  const { data, error } = await supabase
    .from('funeral_edit_history')
    .select('id, edited_at, change_summary, edited_by_user_id')
    .eq('funeral_id', funeralId)
    .order('edited_at', { ascending: false });

  if (error) return [];
  const entries = data ?? [];
  const userIds = Array.from(new Set(entries.map((e: any) => e.edited_by_user_id).filter(Boolean))) as string[];
  const userMap = new Map<string, { first_name: string; last_name: string }>();
  if (userIds.length) {
    const { data: users } = await supabase.from('users').select('id, first_name, last_name').in('id', userIds);
    (users ?? []).forEach((u: { id: string; first_name: string; last_name: string }) => userMap.set(u.id, { first_name: u.first_name, last_name: u.last_name }));
  }
  return entries.map((e: { id: string; edited_at: string; change_summary: string | null; edited_by_user_id: string | null }) => ({
    id: e.id,
    edited_at: e.edited_at,
    change_summary: e.change_summary,
    user: e.edited_by_user_id ? userMap.get(e.edited_by_user_id) ?? null : null,
  }));
}

export async function getBranchFuneralEventColorsAction(branchId: string): Promise<BranchFuneralEventColors> {
  const authUser = await requireAuth();
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const { data: rows } = await supabase
    .from('branch_funeral_event_colors')
    .select('event_type, color')
    .eq('branch_id', branchId);
  const map = new Map<string, string>((rows ?? []).map((r: { event_type: string; color: string }) => [r.event_type, r.color]));
  return {
    BODY_PICKUP: map.get('BODY_PICKUP') ?? DEFAULT_EVENT_COLORS.BODY_PICKUP,
    FAREWELL: map.get('FAREWELL') ?? DEFAULT_EVENT_COLORS.FAREWELL,
    CREMATION: map.get('CREMATION') ?? DEFAULT_EVENT_COLORS.CREMATION,
    MASS: map.get('MASS') ?? DEFAULT_EVENT_COLORS.MASS,
  };
}

export async function updateBranchFuneralEventColorsAction(
  branchId: string,
  colors: Partial<BranchFuneralEventColors>
): Promise<void> {
  const authUser = await requireAuth();
  const { data: branch } = await supabase.from('branches').select('company_id').eq('id', branchId).single();
  if (!branch) throw new Error('Nie znaleziono oddziaĹ‚u');
  if (!canAccessBranch(authUser, branchId, branch.company_id)) throw new Error('Brak uprawnieĹ„');

  const now = new Date().toISOString();
  for (const eventType of FUNERAL_EVENT_TYPES) {
    const color = colors[eventType];
    if (color == null) continue;
    await supabase.from('branch_funeral_event_colors').upsert(
      { branch_id: branchId, event_type: eventType, color, updated_at: now },
      { onConflict: 'branch_id,event_type' }
    );
  }
}

export async function searchFuneralsAction(query: string, branchId: string) {
  const authUser = await requireAuth();

  let q = supabase
    .from('funerals')
    .select('id, funeral_number, deceased_first_name, deceased_last_name, deceased_date_of_death')
    .eq('branch_id', branchId)
    .order('created_at', { ascending: false });

  if (query) {
    q = q.or(`deceased_first_name.ilike.%${query}%,deceased_last_name.ilike.%${query}%,funeral_number.ilike.%${query}%`);
  }

  const { data, error } = await q.limit(20);
  if (error) throw new Error(error.message);
  return data || [];
}
