'use client';

import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { getBranchDocumentEditorSettingsAction } from '@/modules/branches/branches.actions';
import { generatePdfFromTemplate, PdfDataPayload } from '@/lib/pdfGenerator';
import { toast } from 'sonner';
import { FileText, Loader2, Download } from 'lucide-react';
import type { Order } from '@/types';

interface GenerateDocumentModalProps {
  order: Order;
  branchId: string;
  open: boolean;
  onClose: () => void;
}

export function GenerateDocumentModal({ order, branchId, open, onClose }: GenerateDocumentModalProps) {
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  useEffect(() => {
    if (open && branchId) {
      loadTemplates();
    }
  }, [open, branchId]);

  async function loadTemplates() {
    setLoading(true);
    try {
      const settings = await getBranchDocumentEditorSettingsAction(branchId);
      if (settings?.templates) {
        setTemplates(settings.templates);
      }
    } catch (err: any) {
      toast.error('Błąd pobierania szablonów dokumentów');
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate(template: any) {
    setGeneratingFor(template.name);
    try {
      // Mapowanie danych z zamówienia pod zmienne wstrzykiwane - np. {{zamowienie.nr}}
      const docData: PdfDataPayload = {
        zamowienie: {
          numer: order.order_number,
          id: order.id,
          status: order.status,
          suma_brutto: order.items?.reduce((s, i) => s + i.sale_price_snapshot * i.quantity, 0) || 0,
          metoda_platnosci: order.payment_method || 'Brak',
          status_platnosci: order.payment_status === 'PAID' ? 'Opłacone' : 'Nieopłacone',
          data_zlozenia: new Date(order.ordered_at).toLocaleDateString()
        },
        zamawiajacy: {
          imie: order.user?.first_name || '',
          nazwisko: order.user?.last_name || '',
          email: order.user?.email || '',
        },
        firma: {
          nazwa: order.branch?.name || '',
          adres: order.branch?.street || '',
          miasto: order.branch?.city || '',
          telefon: order.branch?.phone || ''
        }
      };

      await generatePdfFromTemplate(template, docData, `Druk-${order.order_number}-${template.name}.pdf`);
      toast.success('Pobrano wygenerowany dokument');
      onClose();
    } catch (error: any) {
      toast.error('Wystąpił błąd podczas renderowania PDF');
      console.error(error);
    } finally {
      setGeneratingFor(null);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Wygeneruj dokument" size="xl">
        <div className="py-2">
          <p className="text-sm text-muted-foreground mb-4">
            Wybierz przygotowany szablon. System automatycznie wstawi do niego dane zamówienia {order.order_number}.
          </p>

          {loading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : templates.length === 0 ? (
            <div className="text-center p-8 bg-muted/20 border border-border rounded-xl">
              <FileText className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-sm font-medium text-muted-foreground">Brak zdefiniowanych wzorów</p>
              <p className="text-xs text-muted-foreground/70 mt-1">Stwórz szablon w Ustawieniach Oddziału (Dokumenty).</p>
            </div>
          ) : (
            <div className="grid gap-2 max-h-[60vh] overflow-y-auto pr-1">
              {templates.map((tpl, i) => (
                <button
                  key={i}
                  disabled={!!generatingFor}
                  onClick={() => handleGenerate(tpl)}
                  className="flex items-center justify-between w-full p-4 rounded-xl border border-border bg-card hover:bg-primary/5 hover:border-primary/20 transition-all text-left group disabled:opacity-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0 group-hover:bg-primary/10 transition-colors">
                      <FileText className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">{tpl.name}</h4>
                      <p className="text-xs text-muted-foreground">{tpl.orientation === 'landscape' ? 'Poziomo' : 'Pionowo'}</p>
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center pr-2">
                     {generatingFor === tpl.name ? (
                       <Loader2 className="w-4 h-4 animate-spin text-primary" />
                     ) : (
                       <Download className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                     )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
    </Modal>
  );
}
