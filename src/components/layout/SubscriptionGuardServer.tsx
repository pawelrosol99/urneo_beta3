import { requireAuth } from '@/modules/auth/auth.service';
import { supabaseAdmin } from '@/lib/supabase';
import { SubscriptionGuardClient } from './SubscriptionGuardClient';

export async function SubscriptionGuardServer({ children }: { children: React.ReactNode }) {
  try {
    const user = await requireAuth();
    
    // Jeśli to SUPERADMIN, zostawiamy dostęp wolny
    if (user.global_role === 'SUPERADMIN' || !user.company_id) {
      return <>{children}</>;
    }

    // Pobranie subskrypcji firmy dla użytkownika
    const { data: subs, error } = await supabaseAdmin
      .from('company_subscriptions')
      .select('expires_at')
      .eq('company_id', user.company_id);

    if (error || !subs || subs.length === 0) {
      return <SubscriptionGuardClient isBlocked={true}>{children}</SubscriptionGuardClient>;
    }

    // Jeśli JAKIKOLWIEK plan jest ważny, uznajemy go za ważny
    const today = new Date().toISOString().split('T')[0];
    const isAnyValid = subs.some((s: any) => s.expires_at && s.expires_at >= today);

    return <SubscriptionGuardClient isBlocked={!isAnyValid}>{children}</SubscriptionGuardClient>;
  } catch (error) {
    // Brak sesji lub błąd pobierania – ostrożnie ograniczamy
    return <SubscriptionGuardClient isBlocked={true}>{children}</SubscriptionGuardClient>;
  }
}
