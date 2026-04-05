'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { getSettingsAction, updateSettingsAction } from '@/modules/settings/settings.actions';
import { Loader2, Save, Gift } from 'lucide-react';
import { toast } from 'sonner';

export function SettingsForm() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rewardMonths, setRewardMonths] = useState('1');

  useEffect(() => {
    async function load() {
      try {
        const data = await getSettingsAction();
        if (data.referral_reward_months) {
          setRewardMonths(data.referral_reward_months);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await updateSettingsAction({
        referral_reward_months: rewardMonths
      });
      toast.success('Ustawienia zapisane!');
    } catch (err: any) {
      toast.error('Błąd zapisu: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-6">
      <Card padding="none">
        <CardHeader 
          title="System poleceń (Referrals)" 
          subtitle="Konfiguruj nagrody i czas trwania za użycie kodu polecającego."
        />
        <div className="p-6 pt-0 space-y-4">
          <div>
            <label className="text-sm font-medium mb-1.5 flex items-center gap-2">
              <Gift className="w-4 h-4 text-primary" />
              Bonus za polecenie nowej firmy (w miesiącach)
            </label>
            <div className="flex items-center gap-4">
              <Input 
                type="number" 
                min="0"
                step="1"
                className="max-w-[120px]"
                value={rewardMonths} 
                onChange={e => setRewardMonths(e.target.value)} 
              />
              <span className="text-sm text-muted-foreground">
                Tyle pełnych miesięcy zostanie automatycznie dodane do ważności subskrypcji dla obydwu stron po opłaceniu pierwszego abonamentu przez poleconego.
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Domyślna wartość w wypadku braku to 1 miesiąc.</p>
          </div>
        </div>
        <div className="bg-muted/30 p-4 border-t border-border flex justify-end rounded-b-2xl">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Zapisz zmiany
          </Button>
        </div>
      </Card>
    </div>
  );
}
