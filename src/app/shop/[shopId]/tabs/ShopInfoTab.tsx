'use client';

import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Store, Mail, Phone, MapPin, Plus } from 'lucide-react';
import type { ShopRole } from '@/types';

interface ShopRoleEntry {
  id: string;
  user_id: string;
  role: ShopRole;
  user: { id: string; user_number: string; first_name: string; last_name: string; email: string; photo_url?: string };
}

export function ShopInfoTab({
  shop,
  roles,
  isAdmin,
  onOpenAssign,
}: {
  shop: { shop_number: string; nip: string; name: string; street: string; city: string; email: string; phone: string };
  roles: ShopRoleEntry[];
  isAdmin: boolean;
  onOpenAssign: () => void;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card>
        <CardHeader title="Dane sklepu" />
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Nr sklepu', value: shop.shop_number },
            { label: 'NIP', value: shop.nip },
            { label: 'Nazwa', value: shop.name },
            { label: 'Ulica', value: shop.street },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-sm font-medium mt-0.5">{value}</p>
            </div>
          ))}
          <div className="flex items-start gap-2">
            <MapPin className="w-3.5 h-3.5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground">Miasto</p>
              <p className="text-sm font-medium">{shop.city}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Mail className="w-3.5 h-3.5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground">E-mail</p>
              <p className="text-sm font-medium">{shop.email}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Phone className="w-3.5 h-3.5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground">Telefon</p>
              <p className="text-sm font-medium">{shop.phone}</p>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`Pracownicy (${roles.length})`}
          action={
            isAdmin ? (
              <Button size="sm" onClick={onOpenAssign}>
                <Plus className="w-3.5 h-3.5" />
                Dodaj
              </Button>
            ) : null
          }
        />
        <div className="flex flex-col gap-2">
          {roles.length === 0 && (
            <p className="text-sm text-muted-foreground py-4 text-center">Brak przypisanych pracowników</p>
          )}
          {roles.map((r) => (
            <div key={r.id} className="flex items-center justify-between p-2.5 rounded-xl bg-muted/50">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center overflow-hidden text-xs font-semibold text-primary-foreground">
                  {r.user.photo_url
                    ? <img src={r.user.photo_url} alt="" className="w-full h-full object-cover" />
                    : `${r.user.first_name[0]}${r.user.last_name[0]}`
                  }
                </div>
                <div>
                  <p className="text-sm font-medium">{r.user.first_name} {r.user.last_name}</p>
                  <p className="text-xs text-muted-foreground">{r.user.email}</p>
                </div>
              </div>
              <Badge variant={r.role === 'ADMIN' ? 'primary' : 'default'}>{r.role}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
