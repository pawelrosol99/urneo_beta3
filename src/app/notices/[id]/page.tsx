'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MapPin, Calendar, Clock, User, Mail, Phone, Tag } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { getNoticeAction, type Notice } from '@/modules/notices/notices.actions';
import { formatDateTimePL } from '@/lib/format';

export default function NoticeDetailsPage() {
  const { id } = useParams() as { id: string };
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await getNoticeAction(id);
        setNotice(data);
      } catch (err) {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    if (id) load();
  }, [id]);

  if (loading) {
    return <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (error || !notice) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold mb-2">Nie znaleziono ogłoszenia</h1>
        <p className="text-muted-foreground mb-6">Ogłoszenie zostało usunięte lub nie istnieje.</p>
        <Link href="/notices" className="text-primary hover:underline">Wróć do tablicy ogłoszeń</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <Link href="/notices" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground w-fit transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Wróć do ogłoszeń
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_300px] gap-6 items-start">
        <div className="flex flex-col gap-6">
          <Card className="overflow-hidden">
            {notice.image_url ? (
              <div className="w-full h-64 sm:h-96 bg-muted relative">
                <img src={notice.image_url} alt={notice.title} className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="w-full h-48 bg-muted/50 flex flex-col items-center justify-center border-b border-border">
                <Tag className="w-12 h-12 text-muted-foreground/30 mb-2" />
                <span className="text-sm text-muted-foreground/50">Brak zdjęcia</span>
              </div>
            )}
            
            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <Badge variant="default">{notice.notice_categories?.name}</Badge>
                  <span className="text-muted-foreground text-sm">•</span>
                  <span className="text-sm text-muted-foreground">{notice.notice_subcategories?.name}</span>
                </div>
                <div className="text-sm font-mono text-muted-foreground">
                  {notice.notice_number}
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">{notice.title}</h1>
              
              {notice.price != null && (
                <div className="text-2xl font-bold text-primary mb-6">
                  {notice.price} zł
                </div>
              )}

              <div className="prose prose-sm sm:prose-base dark:prose-invert max-w-none text-foreground/90 whitespace-pre-wrap">
                {notice.description}
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="p-5 flex flex-col gap-4">
            <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Kontakt ze sprzedającym</h3>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-primary" />
              </div>
              <span className="font-medium text-foreground">{notice.users?.first_name}</span>
            </div>

            <div className="flex flex-col gap-3 mt-2">
              {notice.phone && (
                <a href={`tel:${notice.phone}`} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors border border-border">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium">{notice.phone}</span>
                </a>
              )}
              <a href={`mailto:${notice.email}`} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors border border-border">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium truncate">{notice.email}</span>
              </a>
              {notice.city && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium">{notice.city}</span>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-5 flex flex-col gap-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Dodano: {formatDateTimePL(notice.created_at)}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
