'use client';

import { useState, useCallback, useEffect } from 'react';
import { WizardStepProps } from '../types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Users, Loader2, Send, Trash2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { createInvitationAction, getCompanyInvitationsAction, deleteInvitationAction } from '@/modules/notifications/notifications.actions';

export default function Step2Employees({ company, initialBranch, onNext, onPrev, onFinish, isLast }: WizardStepProps) {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'WORKER' | 'ADMIN'>('WORKER');
  
  const [invitations, setInvitations] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);

  const fetchInvitations = useCallback(async () => {
    try {
      setFetching(true);
      const data = await getCompanyInvitationsAction(company.id);
      setInvitations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  }, [company.id]);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  const handleInvite = async () => {
    if (!email.trim()) {
      toast.error('Podaj poprawny adres e-mail');
      return;
    }
    setLoading(true);
    try {
      await createInvitationAction(email, company.id, role === 'ADMIN' ? 'ADMIN' : 'WORKER', {
        branchId: role === 'WORKER' ? initialBranch?.id : undefined,
        branchRole: role === 'WORKER' ? 'WORKER' : undefined,
      });
      toast.success('Zaproszenie wysłane!');
      setEmail('');
      fetchInvitations();
    } catch (error: any) {
      toast.error(error.message || 'Wystąpił błąd podczas wysyłania zaproszenia.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteInvitationAction(id);
      toast.success('Zaproszenie usunięte');
      fetchInvitations();
    } catch (error: any) {
      toast.error('Wystąpił błąd podczas usuwania');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Załoga</h2>
        <p className="text-muted-foreground mt-2">Zaproś do systemu swoich wspólników i pracowników oddziału podając ich e-mail.</p>
      </div>

      <div className="space-y-6">
        <div className="p-6 border rounded-2xl bg-card shadow-sm space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-5 h-5 text-blue-500" />
            <h3 className="font-semibold text-lg text-foreground">Zaproś pracownika</h3>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="E-mail zarejestrowanego pracownika"
                type="email"
              />
            </div>
            <select 
              value={role} 
              onChange={(e) => setRole(e.target.value as 'WORKER' | 'ADMIN')}
              className="h-11 px-4 rounded-xl border border-input bg-background text-sm"
            >
              <option value="WORKER">Pracownik</option>
              <option value="ADMIN">Admin</option>
            </select>
            <Button variant="primary" size="lg" onClick={handleInvite} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span className="ml-2">Zaproś</span>
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Pracownik Wykonawczy otrzyma na start przypisanie do Twojego Głównego Oddziału. Admin uzyska wgląd w finanse całej Spółki.</p>
        </div>

        {/* Lista zaproszonych */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-foreground">Twoje wysłane zaproszenia</h4>
          {fetching ? (
            <div className="py-4 text-center text-muted-foreground text-sm flex justify-center items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Pobieram listę...
            </div>
          ) : invitations.length === 0 ? (
            <div className="p-8 border border-dashed rounded-xl bg-muted/30 text-center text-muted-foreground text-sm flex flex-col items-center gap-2">
              <Mail className="w-8 h-8 text-muted-foreground/40" />
              Brak wysłanych zaproszeń
            </div>
          ) : (
            <div className="space-y-2">
              {invitations.map((inv) => (
                <div key={inv.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 border rounded-xl bg-card shadow-sm gap-2">
                  <div>
                    <p className="font-medium text-sm text-foreground">{inv.invited_user?.email || 'Niezarejestrowany adre e-mail'}</p>
                    <p className="text-xs text-muted-foreground">
                      {inv.company_role === 'ADMIN' ? 'Administrator' : 'Pracownik Oddziału'} • Status: {inv.status}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleDelete(inv.id)} className="text-destructive border-destructive/20 hover:bg-destructive/10">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="pt-6 flex gap-3 border-t border-border mt-8">
        {onPrev && <Button variant="outline" onClick={onPrev} size="lg">Wstecz</Button>}
        <Button variant="secondary" onClick={onNext} size="lg" className="px-8">
          Pomiń
        </Button>
        <Button variant="primary" onClick={isLast ? onFinish : onNext} className="flex-1" size="lg">
          {isLast ? 'Zakończ i przejdź do systemu' : 'Idź dalej'}
        </Button>
      </div>
    </div>
  );
}
