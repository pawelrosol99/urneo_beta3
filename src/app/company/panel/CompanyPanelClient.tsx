'use client';

import { useEffect, useState, useCallback } from 'react';
import { getCompanyInvitationsAction, createInvitationAction, deleteInvitationAction } from '@/modules/notifications/notifications.actions';
import { createBranchAction, assignBranchUserAction, removeBranchUserAction, updateBranchUserRoleAction } from '@/modules/branches/branches.actions';
import { getCompanyAction, updateCompanyUserRoleAction, updateBranchTypeAction } from '@/modules/companies/companies.actions';
import { searchUserByEmailAction } from '@/modules/users/users.actions';
import { listShiftSchemesForBranchAction } from '@/modules/shift-schemes/shift-schemes.actions';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Collapsible } from '@/components/ui/Collapsible';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Input';
import { Building2, Users, MapPin, Mail, Phone, Plus, Search, UserPlus, MailQuestion, Trash2, Flame, Wand2 } from 'lucide-react';
import type { Company, Branch, CompanyRole, BranchType } from '@/types';
import { CompanySubscriptionWidget } from '@/components/subscriptions/CompanySubscriptionWidget';

interface UserRoleEntry {
  id: string;
  user_id: string;
  branch_id: string | null;
  role: CompanyRole;
  user: { id: string; user_number: string; first_name: string; last_name: string; email: string; photo_url?: string };
}

interface CompanyCreator {
  id: string;
  user_number: string;
  first_name: string;
  last_name: string;
  email: string;
  photo_url?: string;
  role: CompanyRole;
}

interface CompanyInvitation {
  id: string;
  company_id: string;
  invited_user_id: string;
  company_role: string;
  status: string;
  created_at: string;
  responded_at?: string | null;
  invited_user: { id: string; first_name: string; last_name: string; email: string } | null;
}

interface CompanyEmployeeEntry {
  user: { id: string; user_number: string; first_name: string; last_name: string; email: string; photo_url?: string };
  companyRole?: { role: CompanyRole; roleRowId: string };
  branchRoles: { branch_id: string; branch_name: string; role: CompanyRole; roleRowId: string }[];
}

export default function CompanyPanelClient({
  initialData,
  initialInvitations,
  adminRole,
}: {
  initialData: {
    company: Company;
    branches: Branch[];
    roles: UserRoleEntry[];
    creator: CompanyCreator | null;
    companyEmployees: CompanyEmployeeEntry[];
  };
  initialInvitations: CompanyInvitation[];
  adminRole: any;
}) {
  const { company, branches, roles, creator, companyEmployees } = initialData;
  const invitations = initialInvitations;

  const [addBranchOpen, setAddBranchOpen] = useState(false);
  const [assignUserOpen, setAssignUserOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [assignForUser, setAssignForUser] = useState<{ id: string; first_name: string; last_name: string; email: string } | null>(null);
  const [changingRoleId, setChangingRoleId] = useState<string | null>(null);
  const [changingCompanyRoleId, setChangingCompanyRoleId] = useState<string | null>(null);
  const [removingRoleId, setRemovingRoleId] = useState<string | null>(null);
  const [showInvitationHistory, setShowInvitationHistory] = useState(false);

  const [branchForm, setBranchForm] = useState({ name: '', street: '', city: '', email: '', phone: '' });
  const [assignForm, setAssignForm] = useState({ email: '', role: 'WORKER' as CompanyRole });
  const [inviteForm, setInviteForm] = useState({
    email: '', role: 'WORKER' as CompanyRole,
    branchId: '', branchRole: 'WORKER' as CompanyRole,
    contractStart: '', contractEnd: '',
    hourlyRate: '', vacationDaysTotal: '', vacationDaysUsed: '',
    shiftSchemeId: '', shiftAnchorDate: '',
  });
  const [inviteBranchSchemes, setInviteBranchSchemes] = useState<{ id: string; name: string; color: string }[]>([]);
  const [searchResult, setSearchResult] = useState<{ id: string; first_name: string; last_name: string; email: string } | null>(null);
  const [searchResultInCompany, setSearchResultInCompany] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');



  async function handleAddBranch(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await createBranchAction({ ...branchForm, company_id: adminRole!.company_id });
      setAddBranchOpen(false);
      setBranchForm({ name: '', street: '', city: '', email: '', phone: '' });
    } catch (err: any  ) {
      setFormError(err.message || 'Błąd');
    } finally {
      setSaving(false);
    }
  }

  async function searchUser() {
    setFormError('');
    if (!adminRole?.company_id) return;
    try {
      const data = await searchUserByEmailAction(assignForm.email, adminRole.company_id);
      setSearchResult(data.user);
      setSearchResultInCompany(!!data.in_company);
    } catch (err: any  ) {
      setFormError('Nie znaleziono użytkownika');
      setSearchResult(null);
      setSearchResultInCompany(false);
    }
  }

  async function handleInviteToCompany(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteForm.email.trim() || !adminRole?.company_id) return;
    setSaving(true);
    setFormError('');
    try {
      const options = inviteForm.branchId ? {
        branchId: inviteForm.branchId,
        branchRole: inviteForm.branchRole,
        contractStart: inviteForm.contractStart || null,
        contractEnd: inviteForm.contractEnd || null,
        hourlyRate: inviteForm.hourlyRate ? Number(inviteForm.hourlyRate) : null,
        vacationDaysTotal: inviteForm.vacationDaysTotal ? Number(inviteForm.vacationDaysTotal) : null,
        vacationDaysUsed: inviteForm.vacationDaysUsed ? Number(inviteForm.vacationDaysUsed) : null,
        shiftSchemeId: inviteForm.shiftSchemeId || null,
        shiftAnchorDate: inviteForm.shiftAnchorDate || null,
      } : undefined;
      await createInvitationAction(inviteForm.email.trim(), adminRole.company_id, inviteForm.role, options);
      toast.success('Zaproszenie wysłane');
      setInviteOpen(false);
      setInviteForm({ email: '', role: 'WORKER', branchId: '', branchRole: 'WORKER', contractStart: '', contractEnd: '', hourlyRate: '', vacationDaysTotal: '', vacationDaysUsed: '', shiftSchemeId: '', shiftAnchorDate: '' });
      setInviteBranchSchemes([]);
    } catch (err: any) {
      setFormError(err.message || 'Błąd wysyłania zaproszenia');
    } finally {
      setSaving(false);
    }
  }

  async function handleInviteBranchChange(branchId: string) {
    setInviteForm((f) => ({ ...f, branchId, shiftSchemeId: '' }));
    if (!branchId) { setInviteBranchSchemes([]); return; }
    try {
      const schemes = await listShiftSchemesForBranchAction(branchId);
      setInviteBranchSchemes(schemes as { id: string; name: string; color: string }[]);
    } catch { setInviteBranchSchemes([]); }
  }

  async function sendInviteFromAssignModal() {
    if (!searchResult || !adminRole?.company_id) return;
    setSaving(true);
    setFormError('');
    try {
      await createInvitationAction(assignForm.email.trim(), adminRole.company_id, assignForm.role);
      toast.success('Zaproszenie wysłane. Użytkownik będzie mógł je zaakceptować w powiadomieniach.');
      setAssignUserOpen(false);
      setSearchResult(null);
      setAssignForm({ email: '', role: 'WORKER' });
    } catch (err: any  ) {
      setFormError(err.message || 'Błąd');
    } finally {
      setSaving(false);
    }
  }

  async function deleteInvitation(invitationId: string) {
    try {
      await deleteInvitationAction(invitationId);
      toast.success('Zaproszenie anulowane');
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    }
  }

  async function handleChangeRoleInBranch(branchId: string, roleRowId: string, newRole: CompanyRole) {
    setChangingRoleId(roleRowId);
    try {
      await updateBranchUserRoleAction(branchId, roleRowId, { role: newRole });
      toast.success('Rola zaktualizowana');
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    } finally {
      setChangingRoleId(null);
    }
  }

  async function handleChangeCompanyRole(companyId: string, roleRowId: string, newRole: CompanyRole) {
    setChangingCompanyRoleId(roleRowId);
    try {
      await updateCompanyUserRoleAction(companyId, roleRowId, newRole);
      toast.success('Rola w firmie zaktualizowana');
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    } finally {
      setChangingCompanyRoleId(null);
    }
  }

  async function handleRemoveFromBranch(branchId: string, roleRowId: string) {
    setRemovingRoleId(roleRowId);
    try {
      await removeBranchUserAction(branchId, roleRowId);
      toast.success('Pracownik usunięty z oddziału');
    } catch (err: any  ) {
      toast.error(err.message || 'Błąd');
    } finally {
      setRemovingRoleId(null);
    }
  }

  async function handleAssignUser(e: React.FormEvent) {
    e.preventDefault();
    const userId = assignForUser?.id ?? searchResult?.id;
    if (!userId || !selectedBranchId) return;
    setSaving(true);
    setFormError('');
    try {
      await assignBranchUserAction(selectedBranchId, userId, assignForm.role, adminRole!.company_id);
      toast.success('Pracownik przypisany do oddziału. Otrzyma powiadomienie.');
      setAssignUserOpen(false);
      setSearchResult(null);
      setAssignForUser(null);
      setAssignForm({ email: '', role: 'WORKER' });
    } catch (err: any  ) {
      setFormError(err.message || 'Błąd');
    } finally {
      setSaving(false);
    }
  }



  if (!company) return null;

  return (
    <div className="flex flex-col gap-6">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground leading-tight">Panel Firmy</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Zarządzaj firmą, oddziałami i pracownikami</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setInviteOpen(true)} size="sm" variant="outline">
            <UserPlus className="w-4 h-4" />
            <span className="hidden sm:inline">Zaproś do firmy</span>
          </Button>
          <Button onClick={() => setAddBranchOpen(true)} size="sm">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Nowy oddział</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 flex flex-col gap-5">
      {/* Company card */}
      <Collapsible
        trigger={
          <div className="flex items-center gap-3 w-full">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-foreground text-sm leading-tight">{company.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{company.company_number} · NIP: {company.nip}</p>
            </div>
            <Badge variant="primary" className="ml-auto mr-3 shrink-0">{company.subscription}</Badge>
          </div>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4">
          {[
            { label: 'Numer firmy', value: company.company_number },
            { label: 'NIP', value: company.nip },
            { label: 'Nazwa', value: company.name },
            { label: 'Ulica', value: company.street },
            { label: 'Miasto', value: company.city },
            { label: 'E-mail', value: company.email },
            { label: 'Telefon', value: company.phone },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-sm font-medium text-foreground mt-0.5">{value}</p>
            </div>
          ))}
        </div>
        {creator && (
          <div className="border-t border-border pt-4 mt-4">
            <p className="text-xs font-medium text-muted-foreground mb-3 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Założyciel firmy
            </p>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center overflow-hidden text-xs font-semibold text-primary-foreground">
                  {creator.photo_url
                    ? <img src={creator.photo_url} alt="" className="w-full h-full object-cover" />
                    : `${creator.first_name[0]}${creator.last_name[0]}`
                  }
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{creator.first_name} {creator.last_name}</p>
                  <p className="text-xs text-muted-foreground">{creator.email}</p>
                  <p className="text-xs text-muted-foreground">Nr: {creator.user_number}</p>
                </div>
              </div>
              <Badge variant={creator.role === 'ADMIN' ? 'primary' : 'default'}>{creator.role === 'ADMIN' ? 'Admin' : 'Pracownik'}</Badge>
            </div>
          </div>
        )}
        {companyEmployees.length > 0 && (
          <div className="border-t border-border pt-4 mt-4">
            <p className="text-xs font-medium text-muted-foreground mb-3 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Pracownicy firmy ({companyEmployees.length})
            </p>
            <div className="flex flex-col gap-2">
              {companyEmployees.map(({ user, companyRole, branchRoles }) => (
                <div key={user.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-muted/50 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center overflow-hidden text-xs font-semibold text-primary-foreground shrink-0">
                      {user.photo_url ? <img src={user.photo_url} alt="" className="w-full h-full object-cover" /> : `${user.first_name[0]}${user.last_name[0]}`}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{user.first_name} {user.last_name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      <div className="flex flex-wrap gap-1.5 mt-1 items-center">
                        {companyRole && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-muted-foreground">Firma:</span>
                            <select
                              value={companyRole.role}
                              onChange={(e) => adminRole && handleChangeCompanyRole(adminRole.company_id, companyRole.roleRowId, e.target.value as CompanyRole)}
                              disabled={changingCompanyRoleId === companyRole.roleRowId}
                              className="rounded-lg border border-border bg-input px-2 py-0.5 text-xs text-foreground"
                            >
                              <option value="WORKER">Pracownik</option>
                              <option value="ADMIN">Admin</option>
                            </select>
                          </div>
                        )}
                        {branchRoles.length > 0 && (
                          <span className="text-xs text-muted-foreground">
                            Przypisany do oddziałów:{' '}
                            {branchRoles.map((br) => (
                              <span key={br.roleRowId} className="inline-flex items-center gap-1 mr-1.5">
                                <strong className="text-foreground">{br.branch_name}</strong>
                                <Badge variant={br.role === 'ADMIN' ? 'primary' : 'default'} className="text-xs">{br.role}</Badge>
                              </span>
                            ))}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setAssignForUser({ id: user.id, first_name: user.first_name, last_name: user.last_name, email: user.email });
                      setSelectedBranchId(null);
                      setAssignForm({ email: user.email, role: 'WORKER' });
                      setAssignUserOpen(true);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Przypisz do oddziału
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Collapsible>

      {/* Branches */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">Oddziały</h2>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">{branches.length}</span>
        </div>
        {branches.map((branch) => {
          const branchEmployees = companyEmployees
            .filter((e) => e.branchRoles.some((br) => br.branch_id === branch.id))
            .map((e) => ({ user: e.user, branchRole: e.branchRoles.find((br) => br.branch_id === branch.id)! }));
          return (
            <Collapsible
              key={branch.id}
              trigger={
                <div className="flex items-center gap-3 w-full">
                  <div className="w-9 h-9 rounded-xl bg-muted/70 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground text-sm leading-tight">{branch.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{branch.branch_number} · {branch.city}</p>
                  </div>
                  <div className="ml-auto mr-4 flex items-center gap-2">
                    <Badge variant="gray">{branchEmployees.length} os.</Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBranchId(branch.id);
                        setAssignUserOpen(true);
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Dodaj
                    </Button>
                  </div>
                </div>
              }
            >
              <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
                {[
                  { label: 'Nr oddziału', value: branch.branch_number },
                  { label: 'Ulica', value: branch.street },
                  { label: 'Miasto', value: branch.city },
                  { label: 'E-mail', value: branch.email, icon: <Mail className="w-3 h-3" /> },
                  { label: 'Telefon', value: branch.phone, icon: <Phone className="w-3 h-3" /> },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-sm font-medium text-foreground mt-0.5">{value}</p>
                  </div>
                ))}
              </div>

              {/* Branch type selector */}
              <div className="border border-border rounded-xl p-3 bg-muted/30">
                <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  Typ oddziału (steruje widocznym menu)
                </p>
                <select
                  value={(branch as any).branch_type ?? 'FIRMA'}
                  onChange={async (e) => {
                    const newType = e.target.value as BranchType;
                    try {
                      await updateBranchTypeAction(branch.id, newType);
                      toast.success('Typ oddziału zaktualizowany');
                      window.location.reload();


                    } catch (err) {
                      toast.error((err as Error).message);
                    }
                  }}
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
                >
                  <option value="FIRMA">🏢 Firma (menu pogrzebów)</option>
                  <option value="KREMATORIUM">🔥 Krematorium (menu kremacji)</option>
                  <option value="FIRMA_KREMATORIUM">🏢🔥 Firma + Krematorium (oba menu)</option>
                </select>
              </div>

              {branchEmployees.length > 0 && (
                <div className="border-t border-border pt-4">
                  <p className="text-xs font-medium text-muted-foreground mb-3 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Przypisani pracownicy oddziału ({branchEmployees.length})
                  </p>
                  <div className="flex flex-col gap-2">
                    {branchEmployees.map(({ user, branchRole }) => (
                      <div key={branchRole.roleRowId} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-muted/50 flex-wrap">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center overflow-hidden text-xs font-semibold text-primary-foreground shrink-0">
                            {user.photo_url ? <img src={user.photo_url} alt="" className="w-full h-full object-cover" /> : `${user.first_name[0]}${user.last_name[0]}`}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">{user.first_name} {user.last_name}</p>
                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Rola w oddziale: <strong className="text-foreground">{branchRole.role}</strong>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground hidden sm:inline">Zmień rolę:</span>
                          <select
                            value={branchRole.role}
                            onChange={(e) => handleChangeRoleInBranch(branch.id, branchRole.roleRowId, e.target.value as CompanyRole)}
                            disabled={changingRoleId === branchRole.roleRowId}
                            className="rounded-lg border border-border bg-input px-2 py-1 text-sm text-foreground"
                          >
                            <option value="WORKER">Pracownik</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemoveFromBranch(branch.id, branchRole.roleRowId)}
                            disabled={removingRoleId === branchRole.roleRowId}
                            title="Usuń z oddziału"
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Collapsible>
          );
        })}
      </div>

      <CompanySubscriptionWidget companyId={company.id} />

        </div>
        {/* Right column: invitations */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-border bg-card p-5" style={{ boxShadow: 'var(--shadow-card)' }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <MailQuestion className="w-4 h-4 text-muted-foreground" />
                Wysłane zaproszenia
              </h3>
              <Button onClick={() => setInviteOpen(true)} size="sm" variant="outline">
                <UserPlus className="w-3.5 h-3.5" />
                Zaproś
              </Button>
            </div>
            {invitations.length === 0 ? (
              <p className="text-sm text-muted-foreground">Brak wysłanych zaproszeń.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {invitations.filter((inv) => inv.status === 'PENDING').length === 0 && invitations.length > 0 && (
                  <p className="text-sm text-muted-foreground">Brak oczekujących zaproszeń.</p>
                )}
                {invitations.filter((inv) => inv.status === 'PENDING').map((inv) => {
                  const invUser = inv.invited_user;
                  const name = invUser ? `${invUser.first_name} ${invUser.last_name}` : '—';
                  const email = invUser?.email ?? '—';
                  return (
                    <div key={inv.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/50">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{name}</p>
                        <p className="text-xs text-muted-foreground truncate">{email}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Rola: {inv.company_role === 'ADMIN' ? 'Admin' : 'Pracownik'} ·{' '}
                          <span className="text-amber-600">Oczekuje</span>
                        </p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => deleteInvitation(inv.id)} title="Anuluj zaproszenie">
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  );
                })}
                {showInvitationHistory && invitations.filter((inv) => inv.status !== 'PENDING').length > 0 && (
                  <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-border opacity-70">
                    {invitations.filter((inv) => inv.status !== 'PENDING').map((inv) => {
                      const invUser = inv.invited_user;
                      const name = invUser ? `${invUser.first_name} ${invUser.last_name}` : '—';
                      const email = invUser?.email ?? '—';
                      return (
                        <div key={inv.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/50">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{name}</p>
                            <p className="text-xs text-muted-foreground truncate">{email}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Rola: {inv.company_role === 'ADMIN' ? 'Admin' : 'Pracownik'} ·{' '}
                              <span className={inv.status === 'ACCEPTED' ? 'text-primary' : 'text-muted-foreground'}>
                                {inv.status === 'ACCEPTED' ? 'Zaakceptowano' : 'Odrzucono'}
                              </span>
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 w-full text-muted-foreground"
                  onClick={() => setShowInvitationHistory((v) => !v)}
                >
                  {showInvitationHistory ? 'Ukryj historię' : 'Pokaż historię'}
                </Button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card p-5" style={{ boxShadow: 'var(--shadow-card)' }}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Wand2 className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">Kreator konfiguracji</h3>
                <p className="text-xs text-muted-foreground mt-1 mb-4 leading-relaxed">
                  Możesz w dowolnym momencie powrócić do kreatora konfiguracji (Setup Wizard), 
                  aby dodać kolejne schematy, przypisać checklisty lub uzupełnić dane i asortyment.
                </p>
                <Button variant="outline" size="sm" className="w-full" onClick={() => window.location.href = '/company/wizard'}>
                  Uruchom Wizard ponownie
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Branch Modal */}
      <Modal open={addBranchOpen} onClose={() => setAddBranchOpen(false)} title="Nowy oddział">
        <form onSubmit={handleAddBranch} className="flex flex-col gap-4">
          {formError && <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm">{formError}</div>}
          <Input label="Nazwa oddziału" value={branchForm.name} onChange={(e) => setBranchForm((f) => ({ ...f, name: e.target.value }))} required />
          <Input label="Ulica" value={branchForm.street} onChange={(e) => setBranchForm((f) => ({ ...f, street: e.target.value }))} required />
          <Input label="Miasto" value={branchForm.city} onChange={(e) => setBranchForm((f) => ({ ...f, city: e.target.value }))} required />
          <Input label="E-mail" type="email" value={branchForm.email} onChange={(e) => setBranchForm((f) => ({ ...f, email: e.target.value }))} required />
          <Input label="Telefon" type="tel" value={branchForm.phone} onChange={(e) => setBranchForm((f) => ({ ...f, phone: e.target.value }))} required />
          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={saving} fullWidth>Utwórz oddział</Button>
            <Button type="button" variant="ghost" onClick={() => setAddBranchOpen(false)}>Anuluj</Button>
          </div>
        </form>
      </Modal>

      {/* Invite to company modal */}
      <Modal open={inviteOpen} onClose={() => { setInviteOpen(false); setFormError(''); setInviteBranchSchemes([]); }} title="Zaproś do firmy">
        <form onSubmit={handleInviteToCompany} className="flex flex-col gap-4">
          {formError && <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm">{formError}</div>}

          {/* Basic */}
          <Input label="E-mail użytkownika" type="email" placeholder="jan@example.com" value={inviteForm.email} onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))} required />
          <Select label="Rola w firmie" value={inviteForm.role} onChange={(e) => setInviteForm((f) => ({ ...f, role: e.target.value as CompanyRole }))} options={[{ value: 'WORKER', label: 'Pracownik' }, { value: 'ADMIN', label: 'Admin' }]} />

          {/* Optional: Branch */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Oddział (opcjonalnie)</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Oddział</label>
                <select value={inviteForm.branchId} onChange={(e) => handleInviteBranchChange(e.target.value)} className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground">
                  <option value="">Brak</option>
                  {branches.map((b) => (<option key={b.id} value={b.id}>{b.name}</option>))}
                </select>
              </div>
              <Select label="Rola w oddziale" value={inviteForm.branchRole} onChange={(e) => setInviteForm((f) => ({ ...f, branchRole: e.target.value as CompanyRole }))} options={[{ value: 'WORKER', label: 'Pracownik' }, { value: 'ADMIN', label: 'Admin' }]} />
            </div>
          </div>

          {/* Optional: Contract (visible only when branch selected) */}
          {inviteForm.branchId && (
            <div className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Umowa (opcjonalnie)</p>
              <div className="grid grid-cols-2 gap-2">
                <Input label="Data rozpoczęcia" type="date" value={inviteForm.contractStart} onChange={(e) => setInviteForm((f) => ({ ...f, contractStart: e.target.value }))} />
                <Input label="Data zakończenia" type="date" value={inviteForm.contractEnd} onChange={(e) => setInviteForm((f) => ({ ...f, contractEnd: e.target.value }))} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Input label="Stawka (zł/h)" type="number" min="0" step="0.01" placeholder="0.00" value={inviteForm.hourlyRate} onChange={(e) => setInviteForm((f) => ({ ...f, hourlyRate: e.target.value }))} />
                <Input label="Urlop (razem)" type="number" min="0" placeholder="26" value={inviteForm.vacationDaysTotal} onChange={(e) => setInviteForm((f) => ({ ...f, vacationDaysTotal: e.target.value }))} />
                <Input label="Urlop (wykor.)" type="number" min="0" placeholder="0" value={inviteForm.vacationDaysUsed} onChange={(e) => setInviteForm((f) => ({ ...f, vacationDaysUsed: e.target.value }))} />
              </div>

              {/* Optional: Shift scheme */}
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide pt-1">Schemat zmian (opcjonalnie)</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Schemat</label>
                  <select value={inviteForm.shiftSchemeId} onChange={(e) => setInviteForm((f) => ({ ...f, shiftSchemeId: e.target.value }))} className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground">
                    <option value="">Brak</option>
                    {inviteBranchSchemes.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
                  </select>
                </div>
                {inviteForm.shiftSchemeId && (
                  <Input label="Data kotwicy" type="date" value={inviteForm.shiftAnchorDate} onChange={(e) => setInviteForm((f) => ({ ...f, shiftAnchorDate: e.target.value }))} />
                )}
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground">Użytkownik otrzyma powiadomienie i będzie mógł zaakceptować lub odrzucić zaproszenie.</p>
          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={saving} fullWidth>Wyślij zaproszenie</Button>
            <Button type="button" variant="ghost" onClick={() => { setInviteOpen(false); setInviteBranchSchemes([]); }}>Anuluj</Button>
          </div>
        </form>
      </Modal>

      {/* Assign User to branch Modal */}
      <Modal open={assignUserOpen} onClose={() => { setAssignUserOpen(false); setSearchResult(null); setAssignForUser(null); setFormError(''); }} title="Przypisz pracownika do oddziału">
        <form onSubmit={handleAssignUser} className="flex flex-col gap-4">
          {formError && <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm">{formError}</div>}
          {!assignForUser && (
          <div className="flex gap-2">
            <Input
              label="E-mail użytkownika"
              type="email"
              placeholder="jan@example.com"
              value={assignForm.email}
              onChange={(e) => setAssignForm((f) => ({ ...f, email: e.target.value }))}
              className="flex-1"
            />
            <div className="flex items-end">
              <Button type="button" variant="ghost" onClick={searchUser}>
                <Search className="w-4 h-4" />
              </Button>
            </div>
          </div>
          )}

          {assignForUser && (
            <>
              <div className="p-3 rounded-xl bg-muted/50 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-semibold shrink-0">
                  {assignForUser.first_name[0]}{assignForUser.last_name[0]}
                </div>
                <div>
                  <p className="text-sm font-medium">{assignForUser.first_name} {assignForUser.last_name}</p>
                  <p className="text-xs text-muted-foreground">{assignForUser.email}</p>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Oddział</label>
                <select
                  value={selectedBranchId ?? ''}
                  onChange={(e) => setSelectedBranchId(e.target.value || null)}
                  className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground"
                  required
                >
                  <option value="">Wybierz oddział</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <Select
                label="Rola w oddziale"
                value={assignForm.role}
                onChange={(e) => setAssignForm((f) => ({ ...f, role: e.target.value as CompanyRole }))}
                options={[
                  { value: 'WORKER', label: 'Pracownik' },
                  { value: 'ADMIN', label: 'Admin' },
                ]}
              />
              <div className="flex gap-3 pt-2">
                <Button type="submit" loading={saving} fullWidth>Przypisz do oddziału</Button>
                <Button type="button" variant="ghost" onClick={() => { setAssignUserOpen(false); setAssignForUser(null); }}>Anuluj</Button>
              </div>
            </>
          )}

          {searchResult && !searchResultInCompany && !assignForUser && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-muted/50 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-semibold">
                  {searchResult.first_name[0]}{searchResult.last_name[0]}
                </div>
                <div>
                  <p className="text-sm font-medium">{searchResult.first_name} {searchResult.last_name}</p>
                  <p className="text-xs text-muted-foreground">{searchResult.email}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">Użytkownik nie jest w firmie. Wyślij zaproszenie do firmy — po zaakceptowaniu będzie można przypisać go do oddziału.</p>
              <Select
                label="Rola w firmie (po zaakceptowaniu)"
                value={assignForm.role}
                onChange={(e) => setAssignForm((f) => ({ ...f, role: e.target.value as CompanyRole }))}
                options={[
                  { value: 'WORKER', label: 'Pracownik' },
                  { value: 'ADMIN', label: 'Admin' },
                ]}
              />
              <div className="flex gap-3">
                <Button type="button" loading={saving} onClick={sendInviteFromAssignModal} fullWidth>Wyślij zaproszenie do firmy</Button>
                <Button type="button" variant="ghost" onClick={() => setAssignUserOpen(false)}>Anuluj</Button>
              </div>
            </div>
          )}

          {searchResult && searchResultInCompany && !assignForUser && (
            <>
              <div className="p-3 rounded-xl bg-muted/50 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-semibold">
                  {searchResult.first_name[0]}{searchResult.last_name[0]}
                </div>
                <div>
                  <p className="text-sm font-medium">{searchResult.first_name} {searchResult.last_name}</p>
                  <p className="text-xs text-muted-foreground">{searchResult.email}</p>
                </div>
              </div>
              {selectedBranchId && (
                <p className="text-xs text-muted-foreground">Oddział: <strong>{branches.find((b) => b.id === selectedBranchId)?.name ?? selectedBranchId}</strong></p>
              )}
              <Select
                label="Rola w oddziale"
                value={assignForm.role}
                onChange={(e) => setAssignForm((f) => ({ ...f, role: e.target.value as CompanyRole }))}
                options={[
                  { value: 'WORKER', label: 'Pracownik' },
                  { value: 'ADMIN', label: 'Admin' },
                ]}
              />
              <div className="flex gap-3 pt-2">
                <Button type="submit" loading={saving} fullWidth>Przypisz do oddziału</Button>
                <Button type="button" variant="ghost" onClick={() => setAssignUserOpen(false)}>Anuluj</Button>
              </div>
            </>
          )}

          {!searchResult && !assignForUser && (
            <p className="text-sm text-muted-foreground">Wpisz e-mail i wyszukaj użytkownika, aby przypisać go do oddziału, lub użyj przycisku „Przypisz do oddziału” przy pracowniku w karcie firmy.</p>
          )}
        </form>
      </Modal>
    </div>
  );
}
