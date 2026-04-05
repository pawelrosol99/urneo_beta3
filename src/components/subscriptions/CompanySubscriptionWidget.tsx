'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Loader2, HelpCircle, ArrowRight, Gift, CheckCircle } from 'lucide-react';
import {
  getCompanySubscriptionAction,
  getCompanyReferralsAction,
  applyReferralCodeAction,
  getAllSubscriptionPlansAction,
  mockPurchaseSubscriptionAction
} from '@/modules/subscriptions/subscriptions.actions';
import type { CompanySubscriptionDetails, ReferralReward, SubscriptionPlan } from '@/modules/subscriptions/subscriptions.types';

export function CompanySubscriptionWidget({ companyId }: { companyId: string }) {
  const [subDetails, setSubDetails] = useState<CompanySubscriptionDetails | null>(null);
  const [referrals, setReferrals] = useState<ReferralReward[]>([]);
  const [availablePlans, setAvailablePlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [details, refs, plans] = await Promise.all([
        getCompanySubscriptionAction(companyId),
        getCompanyReferralsAction(companyId),
        getAllSubscriptionPlansAction()
      ]);
      setSubDetails(details);
      setReferrals(refs);
      setAvailablePlans(plans);
    } catch(err: any) {
      alert('Błąd ładowania abonamentu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [companyId]);

  if (loading) {
    return <Card className="p-10 flex justify-center"><Loader2 className="animate-spin text-muted-foreground" /></Card>;
  }

  if (!subDetails) {
    return <Card className="p-10 text-center text-muted-foreground">Nie można wczytać danych subskrypcji.</Card>;
  }

  const isDemo = subDetails.subscription_status === 'DEMO';
  const isPaid = subDetails.subscription_status === 'ACTIVE';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mt-6">
      <Card className="flex flex-col">
        <CardHeader 
          title="Twój Abonament Urneo" 
          subtitle="Zarządzaj swoją subskrypcją i przedłużaj dostęp"
          action={
            <Badge variant={isDemo ? 'secondary' : isPaid ? 'default' : 'destructive'} className={isPaid ? 'bg-green-600' : ''}>
              {subDetails.subscription_status}
            </Badge>
          }
        />
        <div className="p-6 pt-0 space-y-4">
          <div className="grid grid-cols-2 gap-y-4 text-sm">
            <div className="text-muted-foreground">Aktualny plan:</div>
            <div className="font-medium">{subDetails.plan?.name || 'Brak (nieprzypisany)'}</div>
            
            <div className="text-muted-foreground">Ważny do:</div>
            <div className="font-medium">
              {subDetails.subscription_valid_until 
                ? new Date(subDetails.subscription_valid_until).toLocaleDateString('pl-PL') 
                : 'Brak limitu czasu'}
            </div>
          </div>
          
          <div className="pt-4 border-t mt-4 border-border/40">
            <h4 className="font-medium mb-3">Zmień / Odnów subskrypcję</h4>
            <div className="flex gap-2 pb-4 flex-wrap">
              {availablePlans.map(plan => (
                <PurchasePlanDialog key={plan.id} plan={plan} companyId={companyId} onPurchased={loadData} />
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card className="flex flex-col">
        <CardHeader 
          title="Program Poleceń"
          subtitle="Odbieraj dodatkowe darmowe miesiące abonamentu"
        />
        <div className="p-6 pt-0 space-y-6">
          <div className="bg-secondary/30 p-4 rounded-lg flex items-center justify-between border border-border/40">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Twój KOD polecający dla innych:</p>
              <p className="text-xl font-bold tracking-widest">{isPaid ? subDetails.company_number : 'UKRYTY (Konto DEMO)'}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => {
              if(!isPaid) return alert('Uwaga: Tylko opłacone konta mają kod.');
              navigator.clipboard.writeText(subDetails.company_number || '');
              alert('Skopiowano!');
            }}>
              Kopiuj
            </Button>
          </div>

          {!subDetails.referred_by_company_id && (
            <ApplyReferralSection companyId={companyId} onSuccess={loadData} />
          )}
          {subDetails.referred_by_company_id && (
            <div className="flex items-center text-green-600 text-sm font-medium gap-2">
              <CheckCircle className="w-4 h-4" /> Wykorzystałeś kod startowy zaproszenia.
            </div>
          )}

          <div className="space-y-2 border-t border-border/40 pt-4">
            <h4 className="text-sm font-medium">Poleceni przez Ciebie ({referrals.length})</h4>
            {referrals.length === 0 ? (
              <p className="text-xs text-muted-foreground">Jeszcze nikogo nie zaprosiłeś. Przekaż swój kod znajomym firmom!</p>
            ) : (
              <div className="space-y-2 max-h-[150px] overflow-y-auto">
                {referrals.map(r => (
                  <div key={r.id} className="text-sm flex justify-between items-center py-2 px-3 bg-muted/50 rounded-md border border-border/40">
                    <span>{r.invited_company?.name || 'Nieznana'} <span className="opacity-50 text-xs">({r.invited_company?.company_number})</span></span>
                    <Badge variant="secondary" className="text-green-600 border-green-200">+{r.months_awarded} MSC</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

function ApplyReferralSection({ companyId, onSuccess }: { companyId: string, onSuccess: () => void }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleApply = async () => {
    if(!code.trim()) return;
    setLoading(true);
    try {
      await applyReferralCodeAction(companyId, code.trim());
      alert('Sukces! Kod polecający został zastosowany.');
      onSuccess();
    } catch(err: any) {
      alert('Błąd: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex gap-2">
      <Input 
        placeholder="Wpisz kod osoby zapraszającej" 
        value={code} 
        onChange={e => setCode(e.target.value)}
        className="w-full" 
      />
      <Button onClick={handleApply} disabled={loading || !code.trim()} variant="primary">
        Zastosuj
      </Button>
    </div>
  );
}

function PurchasePlanDialog({ plan, companyId, onPurchased }: { plan: SubscriptionPlan, companyId: string, onPurchased: () => void }) {
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const buy = async () => {
    setLoading(true);
    try {
      await mockPurchaseSubscriptionAction(companyId, plan.id);
      alert(`Gratulacje! Skutecznie zakupiono plan: ${plan.name}`);
      setIsOpen(false);
      onPurchased();
    } catch(err: any) {
      alert('Błąd zakupu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="outline" className="flex items-center gap-4 bg-background hover:bg-muted" onClick={() => setIsOpen(true)}>
        <span className="font-semibold">{plan.name}</span>
        <span className="text-xs opacity-70 bg-secondary px-2 py-1 rounded-md">{plan.price_per_year} PLN/ROK</span>
      </Button>
      
      <Modal open={isOpen} onClose={() => !loading && setIsOpen(false)} title={`Kup abonament: ${plan.name}`} size="md">
        <div className="space-y-6">
          <p className="text-muted-foreground text-sm">
            Zakup przedłuży Twoją subskrypcję o kolejny <strong>1 Rok</strong>. 
            Zyskujesz limit do <strong>{plan.max_branches}</strong> oddziałów {plan.includes_crematorium ? 'oraz dostęp do modułu krematorium' : ''}.
          </p>

          <div className="py-6 flex flex-col items-center justify-center space-y-4 bg-muted/50 rounded-xl border border-border/40">
            <div className="text-3xl font-bold flex items-end gap-2 text-foreground">
              {plan.price_per_year} PLN <span className="text-sm font-normal text-muted-foreground mb-1">/ rok netto</span>
            </div>
            <p className="text-xs text-center text-orange-600/80 max-w-sm px-4">
              * To środowisko jest trybem symulacji (MOCK). Kliknięcie opłać natychmiast uaktywnia funkcję bez autentycznej bramki Przelewy24 / Stripe.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border/40">
            <Button variant="ghost" onClick={() => setIsOpen(false)} disabled={loading}>Anuluj</Button>
            <Button variant="primary" onClick={buy} disabled={loading} className="gap-2">
              {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <ShieldCheckIcon className="w-4 h-4" />}
              Opłać symulacyjnie
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function ShieldCheckIcon(props: any) {
  return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>
}
