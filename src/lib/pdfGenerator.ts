import { DocumentTemplateLayer } from '@/modules/documents/documents.actions';

export interface DocumentTemplateContent {
  width: number;
  height: number;
  layers: DocumentTemplateLayer[];
}

export interface DocumentTemplatePayload {
  name: string;
  orientation: 'portrait' | 'landscape';
  content: DocumentTemplateContent;
}

export interface PdfDataPayload {
  pogrzeb?: Record<string, any>;
  kremacja?: Record<string, any>;
  zmarly?: Record<string, any>;
  zamowienie?: Record<string, any>;
  firma?: Record<string, any>;
  klient?: Record<string, any>;
  zus?: Record<string, any>;
  usc?: Record<string, any>;
  cmentarz?: Record<string, any>;
  [key: string]: any;
}

function getPlaceholderValue(path: string, data: any): string {
  const parts = path.split('.');
  let current = data;
  for (const part of parts) {
    if (current == null) return '';
    current = current[part];
  }
  return current != null ? String(current) : '';
}

function replacePlaceholders(text: string, data: PdfDataPayload): string {
  return text.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
    const val = getPlaceholderValue(path, data);
    return val !== '' ? val : match;
  });
}

export async function generatePdfFromTemplate(template: DocumentTemplatePayload, data: PdfDataPayload, filename: string = 'dokument.pdf') {
  const { jsPDF } = await import('jspdf');

  const w = template.content.width || 595;
  const h = template.content.height || 842;
  const doc = new jsPDF({
    orientation: template.orientation === 'landscape' ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [w, h],
  });

  const sortedLayers = [...template.content.layers].sort((a, b) => a.zIndex - b.zIndex);
  const fontMap: Record<string, string> = { 
    'Times New Roman': 'times', 
    'Georgia': 'times', 
    'Arial': 'helvetica', 
    'Helvetica': 'helvetica', 
    'Inter': 'helvetica' 
  };

  for (const layer of sortedLayers) {
    if (layer.type === 'text') {
      const pdfFont = fontMap[layer.fontFamily ?? ''] ?? 'helvetica';
      doc.setFont(pdfFont, layer.bold ? 'bold' : 'normal');
      doc.setFontSize(layer.fontSize ?? 14);
      
      const col = layer.color ?? '#000000';
      const r = parseInt(col.slice(1, 3), 16) / 255;
      const g = parseInt(col.slice(3, 5), 16) / 255;
      const b = parseInt(col.slice(5, 7), 16) / 255;
      doc.setTextColor(r, g, b);
      
      // Inject Data here
      let content = layer.content ?? '';
      content = replacePlaceholders(content, data);
      
      doc.text(content, layer.x, layer.y + (layer.fontSize ?? 14), { maxWidth: layer.width });
    } else if (layer.type === 'image' && (layer.src || layer.placeholderKey)) {
        // Image logic
        let src = layer.src || '';
        
        // Jeśli posiadamy podpięty var placeholder (np. {{firma.logo}})
        if (layer.placeholderKey) {
           const dynamicSrc = getPlaceholderValue(layer.placeholderKey, data);
           if (dynamicSrc) src = dynamicSrc;
        }

        if (!src) continue;

        try {
          doc.addImage(src, 'JPEG', layer.x, layer.y, layer.width, layer.height);
        } catch {
          try {
            doc.addImage(src, 'PNG', layer.x, layer.y, layer.width, layer.height);
          } catch {
            // Ignorowanie błędnego formatu zdjęcia na warstwie podczas eksportu
          }
        }
    }
  }

  doc.save(filename);
}
