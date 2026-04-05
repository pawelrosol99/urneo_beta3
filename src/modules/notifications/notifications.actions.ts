'use server';

import { requireAuth, requireAuthSession } from '@/modules/auth/auth.service';
import { supabaseAdmin as supabase } from '@/lib/supabase';
import { revalidatePath } from 'next/cache';

function isCompanyAdmin(
  authUser: { global_role?: string; company_id?: string | null; companyRoles?: { company_id: string; branch_id: string | null; role: string }[] },
  companyId: string
) {
  if (authUser.global_role === 'SUPERADMIN') return true;
  if (authUser.company_id === companyId) return true;
  return authUser.companyRoles?.some((r) => r.company_id === companyId && r.branch_id === null && r.role === 'ADMIN') ?? false;
}

export async function getCompanyInvitationsAction(companyId: string) {
  const authUser = await requireAuth();

  // Sprawdzamy uprawnienia z DB (JWT może być nieaktualny po rejestracji firmy)
  if (authUser.global_role !== 'SUPERADMIN') {
    const { data: roleCheck } = await supabase
      .from('user_company_roles')
      .select('id')
      .eq('user_id', authUser.id)
      .eq('company_id', companyId)
      .limit(1)
      .maybeSingle();
    if (!roleCheck) throw new Error('Forbidden');
  }

  const { data: invitations, error } = await supabase
    .from('company_invitations')
    .select(`
      id,
      company_id,
      invited_user_id,
      invited_by_user_id,
      company_role,
      status,
      created_at,
      responded_at,
      invited_user:users!company_invitations_invited_user_id_fkey(id, first_name, last_name, email)
    `)
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const formattedInvitations = (invitations ?? []).map((inv: { invited_user: unknown | unknown[] }) => ({
    ...inv,
    invited_user: Array.isArray(inv.invited_user) ? inv.invited_user[0] : inv.invited_user
  }));

  return formattedInvitations;
}

export async function createInvitationAction(
  email: string,
  company_id: string,
  company_role?: string,
  options?: {
    branchId?: string | null;
    branchRole?: string | null;
    contractStart?: string | null;
    contractEnd?: string | null;
    hourlyRate?: number | null;
    vacationDaysTotal?: number | null;
    vacationDaysUsed?: number | null;
    shiftSchemeId?: string | null;
    shiftAnchorDate?: string | null;
  }
) {
  const authUser = await requireAuth();

  if (!email?.trim() || !company_id) throw new Error('email i company_id sÄ… wymagane');
  // Sprawdzamy uprawnienia z DB (JWT może być nieaktualny po rejestracji firmy)
  if (authUser.global_role !== 'SUPERADMIN') {
    const { data: adminCheck } = await supabase
      .from('user_company_roles')
      .select('id').eq('user_id', authUser.id).eq('company_id', company_id)
      .eq('role', 'ADMIN').is('branch_id', null).limit(1).maybeSingle();
    if (!adminCheck) throw new Error('Forbidden');
  }

  const role = company_role === 'ADMIN' ? 'ADMIN' : 'WORKER';

  const { data: invitedUser } = await supabase
    .from('users')
    .select('id')
    .eq('email', email.trim().toLowerCase())
    .maybeSingle();

  if (!invitedUser) throw new Error('Nie znaleziono uĹĽytkownika o podanym adresie e-mail');

  const { data: existing } = await supabase
    .from('user_company_roles')
    .select('id')
    .eq('user_id', invitedUser.id)
    .eq('company_id', company_id)
    .is('branch_id', null)
    .maybeSingle();

  if (existing) throw new Error('UĹĽytkownik jest juĹĽ w tej firmie');

  const { data: existingInvitation } = await supabase
    .from('company_invitations')
    .select('id')
    .eq('company_id', company_id)
    .eq('invited_user_id', invitedUser.id)
    .eq('status', 'PENDING')
    .maybeSingle();

  if (existingInvitation) throw new Error('Zaproszenie do tej firmy jest juĹĽ wysĹ‚ane i oczekuje na odpowiedĹş');

  const insertPayload: Record<string, unknown> = {
    company_id,
    invited_user_id: invitedUser.id,
    invited_by_user_id: authUser.id,
    company_role: role,
    status: 'PENDING',
  };

  if (options?.branchId) {
    insertPayload.branch_id = options.branchId;
    insertPayload.branch_role = options.branchRole ?? 'WORKER';
    if (options.contractStart) insertPayload.contract_start = options.contractStart;
    if (options.contractEnd) insertPayload.contract_end = options.contractEnd;
    if (options.hourlyRate != null) insertPayload.hourly_rate = options.hourlyRate;
    if (options.vacationDaysTotal != null) insertPayload.vacation_days_total = options.vacationDaysTotal;
    if (options.vacationDaysUsed != null) insertPayload.vacation_days_used = options.vacationDaysUsed;
    if (options.shiftSchemeId) insertPayload.shift_scheme_id = options.shiftSchemeId;
    if (options.shiftAnchorDate) insertPayload.shift_anchor_date = options.shiftAnchorDate;
  }

  const { data: invitation, error } = await supabase
    .from('company_invitations')
    .insert(insertPayload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return invitation;
}

export async function deleteInvitationAction(invitationId: string) {
  const authUser = await requireAuth();

  const { data: invitation, error: fetchError } = await supabase
    .from('company_invitations')
    .select('id, company_id, status')
    .eq('id', invitationId)
    .single();

  if (fetchError || !invitation) throw new Error('Zaproszenie nie znalezione');
  // Sprawdzamy uprawnienia z DB
  if (authUser.global_role !== 'SUPERADMIN') {
    const { data: adminCheck } = await supabase
      .from('user_company_roles')
      .select('id').eq('user_id', authUser.id).eq('company_id', invitation.company_id)
      .eq('role', 'ADMIN').is('branch_id', null).limit(1).maybeSingle();
    if (!adminCheck) throw new Error('Forbidden');
  }
  if (invitation.status !== 'PENDING') throw new Error('MoĹĽna anulowaÄ‡ tylko zaproszenie oczekujÄ…ce');

  const { error: deleteError } = await supabase
    .from('company_invitations')
    .delete()
    .eq('id', invitationId);

  if (deleteError) throw new Error(deleteError.message);
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function respondToInvitationAction(invitationId: string, action: 'ACCEPT' | 'REJECT') {
  const authUser = await requireAuth();

  if (action !== 'ACCEPT' && action !== 'REJECT') throw new Error('action musi byÄ‡ ACCEPT lub REJECT');

  const { data: invitation, error: fetchError } = await supabase
    .from('company_invitations')
    .select(`
      id, company_id, invited_user_id, company_role, status,
      branch_id, branch_role,
      contract_start, contract_end, hourly_rate,
      vacation_days_total, vacation_days_used,
      shift_scheme_id, shift_anchor_date
    `)
    .eq('id', invitationId)
    .single();

  if (fetchError || !invitation) throw new Error('Zaproszenie nie znalezione');
  if (invitation.invited_user_id !== authUser.id) throw new Error('Forbidden');
  if (invitation.status !== 'PENDING') throw new Error('Zaproszenie zostaĹ‚o juĹĽ obsĹ‚uĹĽone');

  const responded_at = new Date().toISOString();

  if (action === 'REJECT') {
    await supabase
      .from('company_invitations')
      .update({ status: 'REJECTED', responded_at })
      .eq('id', invitationId);
    revalidatePath('/', 'layout');
    return { status: 'REJECTED' };
  }

  // 1. Create company-level role if not exists
  const { data: existingRole } = await supabase
    .from('user_company_roles')
    .select('id')
    .eq('user_id', authUser.id)
    .eq('company_id', invitation.company_id)
    .is('branch_id', null)
    .maybeSingle();

  if (!existingRole) {
    const { error: insertError } = await supabase
      .from('user_company_roles')
      .insert({
        user_id: authUser.id,
        company_id: invitation.company_id,
        branch_id: null,
        role: invitation.company_role,
        added_by_user_id: null,
        added_at: responded_at,
      });
    if (insertError) throw new Error(insertError.message);
  }

  // 2. If branch was specified, create branch-level role with contract data
  if (invitation.branch_id) {
    const { data: existingBranchRole } = await supabase
      .from('user_company_roles')
      .select('id')
      .eq('user_id', authUser.id)
      .eq('company_id', invitation.company_id)
      .eq('branch_id', invitation.branch_id)
      .maybeSingle();

    if (!existingBranchRole) {
      const branchRolePayload: Record<string, unknown> = {
        user_id: authUser.id,
        company_id: invitation.company_id,
        branch_id: invitation.branch_id,
        role: invitation.branch_role ?? 'WORKER',
        added_by_user_id: null,
        added_at: responded_at,
      };
      if (invitation.contract_start) branchRolePayload.contract_start = invitation.contract_start;
      if (invitation.contract_end) branchRolePayload.contract_end = invitation.contract_end;
      if (invitation.hourly_rate != null) branchRolePayload.hourly_rate = invitation.hourly_rate;
      if (invitation.vacation_days_total != null) branchRolePayload.vacation_days_total = invitation.vacation_days_total;
      if (invitation.vacation_days_used != null) branchRolePayload.vacation_days_used = invitation.vacation_days_used;

      const { error: branchInsertError } = await supabase
        .from('user_company_roles')
        .insert(branchRolePayload);
      if (branchInsertError) throw new Error(branchInsertError.message);
    }

    // 3. Assign shift scheme if provided
    if (invitation.shift_scheme_id && invitation.shift_anchor_date) {
      await supabase.from('employee_shift_assignments').upsert(
        {
          user_id: authUser.id,
          branch_id: invitation.branch_id,
          scheme_id: invitation.shift_scheme_id,
          anchor_date: invitation.shift_anchor_date,
          updated_at: responded_at,
        },
        { onConflict: 'user_id,branch_id' }
      );
    }
  }

  // 4. Update user's company_id (and branch_id if specified)
  const userUpdate: Record<string, unknown> = { company_id: invitation.company_id };
  if (invitation.branch_id) userUpdate.branch_id = invitation.branch_id;

  await supabase
    .from('users')
    .update(userUpdate)
    .eq('id', authUser.id);

  await supabase
    .from('company_invitations')
    .update({ status: 'ACCEPTED', responded_at })
    .eq('id', invitationId);

  revalidatePath('/', 'layout');
  return { status: 'ACCEPTED' };
}

export async function getMyInvitationsAction() {
  const authUser = await requireAuthSession();

  const { data, error } = await supabase
    .from('company_invitations')
    .select(`
      id,
      company_id,
      company_role,
      status,
      created_at,
      company:companies(id, name),
      invited_by:users!company_invitations_invited_by_user_id_fkey(id, first_name, last_name, email)
    `)
    .eq('invited_user_id', authUser.id)
    .eq('status', 'PENDING')
    .order('created_at', { ascending: false });

  const formattedInvitations = (data ?? []).map((inv: { company: unknown | unknown[]; invited_by: unknown | unknown[] }) => ({
    ...inv,
    company: Array.isArray(inv.company) ? inv.company[0] : inv.company,
    invited_by: Array.isArray(inv.invited_by) ? inv.invited_by[0] : inv.invited_by
  }));

  return formattedInvitations;
}

export async function getMyNotificationsAction() {
  const authUser = await requireAuthSession();

  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, title, body, payload, read_at, created_at')
    .eq('user_id', authUser.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Single server action instead of parallel getMyInvitationsAction + getMyNotificationsAction (one POST). */
export async function getMyInvitationsAndNotificationsAction() {
  const authUser = await requireAuthSession();

  const [invRes, notifRes] = await Promise.all([
    supabase
      .from('company_invitations')
      .select(`
      id,
      company_id,
      company_role,
      status,
      created_at,
      company:companies(id, name),
      invited_by:users!company_invitations_invited_by_user_id_fkey(id, first_name, last_name, email)
    `)
      .eq('invited_user_id', authUser.id)
      .eq('status', 'PENDING')
      .order('created_at', { ascending: false }),
    supabase
      .from('notifications')
      .select('id, type, title, body, payload, read_at, created_at')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  if (invRes.error) throw new Error(invRes.error.message);
  if (notifRes.error) throw new Error(notifRes.error.message);

  const invitations = (invRes.data ?? []).map((inv: { company: unknown | unknown[]; invited_by: unknown | unknown[] }) => ({
    ...inv,
    company: Array.isArray(inv.company) ? inv.company[0] : inv.company,
    invited_by: Array.isArray(inv.invited_by) ? inv.invited_by[0] : inv.invited_by,
  }));

  return { invitations, notifications: notifRes.data ?? [] };
}

export async function getNotificationsBellSnapshotAction(branchIds: string[], shopIds: string[]) {
  const authUser = await requireAuthSession();

  const [invRes, notifRes] = await Promise.all([
    supabase
      .from('company_invitations')
      .select(`
      id,
      company_id,
      company_role,
      status,
      created_at,
      company:companies(id, name),
      invited_by:users!company_invitations_invited_by_user_id_fkey(id, first_name, last_name, email)
    `)
      .eq('invited_user_id', authUser.id)
      .eq('status', 'PENDING')
      .order('created_at', { ascending: false }),
    supabase
      .from('notifications')
      .select('id, type, title, body, payload, read_at, created_at')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false })
      .limit(50)
  ]);

  if (invRes.error) throw new Error(invRes.error.message);
  if (notifRes.error) throw new Error(notifRes.error.message);

  const invitations = (invRes.data ?? []).map((inv: { company: unknown | unknown[]; invited_by: unknown | unknown[] }) => ({
    ...inv,
    company: Array.isArray(inv.company) ? inv.company[0] : inv.company,
    invited_by: Array.isArray(inv.invited_by) ? inv.invited_by[0] : inv.invited_by,
  }));

  return {
    invitations,
    notifications: notifRes.data ?? [],
    orders: [] // Keep for type backwards-compatibility for now, we will handle it in the NotificationsBell
  };
}

export async function markNotificationReadAction(id: string) {
  const authUser = await requireAuth();

  const { data, error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', authUser.id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return data;
}

export async function getGroupedNotificationHistoryAction() {
  const authUser = await requireAuthSession();

  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, title, body, payload, read_at, created_at')
    .eq('user_id', authUser.id)
    .order('created_at', { ascending: false })
    .limit(300);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function markAllNotificationsReadAction() {
  const authUser = await requireAuth();

  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', authUser.id)
    .is('read_at', null);

  if (error) throw new Error(error.message);
  revalidatePath('/', 'layout');
  return { ok: true };
}
