'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Trash2, ChevronUp, ChevronDown, Type, Image as ImageIcon, Save, Code, Copy, FileUp, ZoomIn, ZoomOut, Palette } from 'lucide-react';
import type { DocumentTemplateContent, DocumentTemplateLayer } from '@/modules/documents/documents.actions';
import { toast } from 'sonner';
import { Star } from 'lucide-react';
import { getBranchDocumentEditorSettingsAction, updateBranchDocumentEditorSettingsAction } from '@/modules/branches/branches.actions';

const PLACEHOLDERS = [
  { group: 'Dane Firmy', items: [
    { label: 'Nazwa firmy', key: '{{firma.nazwa}}' },
    { label: 'NIP', key: '{{firma.nip}}' },
    { label: 'Adres (Ulica)', key: '{{firma.ulica}}' },
    { label: 'Adres (Miasto)', key: '{{firma.miasto}}' },
    { label: 'Telefon', key: '{{firma.telefon}}' },
    { label: 'E-mail', key: '{{firma.email}}' },
    { label: 'Logo', key: '{{firma.logo}}', type: 'image' },
  ]},
  { group: 'Dane Oddziału', items: [
    { label: 'Nazwa oddziału', key: '{{oddzial.nazwa}}' },
    { label: 'Adres', key: '{{oddzial.adres}}' },
    { label: 'Telefon', key: '{{oddzial.telefon}}' },
  ]},
  { group: 'Zmarły', items: [
    { label: 'Imię i nazwisko', key: '{{zmarly.imie_nazwisko}}' },
    { label: 'PESEL', key: '{{zmarly.pesel}}' },
    { label: 'Urząd Stanu Cyw.', key: '{{zmarly.usc_nazwa}}' },
    { label: 'Numer aktu zgonu', key: '{{zmarly.numer_aktu_zgonu}}' },
    { label: 'Miejsce urodzenia', key: '{{zmarly.miejsce_urodzenia}}' },
    { label: 'Data urodzenia', key: '{{zmarly.data_urodzenia}}' },
    { label: 'Data śmierci', key: '{{zmarly.data_smierci}}' },
    { label: 'Miejsce zgonu', key: '{{zmarly.miejsce_zgonu}}' },
  ]},
  { group: 'Zleceniodawca (Rodzina)', items: [
    { label: 'Imię i nazwisko', key: '{{klient.imie_nazwisko}}' },
    { label: 'PESEL', key: '{{klient.pesel}}' },
    { label: 'Dowód osobisty', key: '{{klient.dowod_osobisty}}' },
    { label: 'Adres zam.', key: '{{klient.adres}}' },
    { label: 'Telefon', key: '{{klient.telefon}}' },
  ]},
  { group: 'Pogrzeb', items: [
    { label: 'Numer pogrzebu', key: '{{pogrzeb.numer}}' },
    { label: 'Data i godz. mszy', key: '{{pogrzeb.data_godzina_mszy}}' },
    { label: 'Data i godz. pożegnania', key: '{{pogrzeb.data_godzina_pozegnania}}' },
    { label: 'Data i godz. wyjazdu', key: '{{pogrzeb.data_godzina_wyjazdu}}' },
    { label: 'Zasiłek ZUS (Kwota)', key: '{{pogrzeb.kwota_zus}}' },
    { label: 'Zasiłek ZUS (Status)', key: '{{pogrzeb.status_zus}}' },
  ]},
  { group: 'Kremacja', items: [
    { label: 'Numer kremacji', key: '{{kremacja.numer}}' },
    { label: 'Planowana data', key: '{{kremacja.data_godzina}}' },
    { label: 'Czas trwania', key: '{{kremacja.czas_trwania}}' },
    { label: 'Piec kremacyjny', key: '{{kremacja.piec}}' },
    { label: 'Uwagi', key: '{{kremacja.uwagi}}' },
    { label: 'Obecność rodziny', key: '{{kremacja.rodzina_obecna}}' },
  ]},
  { group: 'Ogólne i Zamówienia', items: [
    { label: 'Data dzisiejsza', key: '{{data_dzisiejsza}}' },
    { label: 'Miejscowość', key: '{{miejscowosc_podpisania}}' },
    { label: 'Numer zamówienia', key: '{{zamowienie.numer}}' },
    { label: 'Data ceremonii', key: '{{zamowienie.data_ceremonii}}' },
    { label: 'Zamówienie brutto', key: '{{zamowienie.suma_brutto}}' },
    { label: 'Zamówienie netto', key: '{{zamowienie.suma_netto}}' },
    { label: 'Metoda płatności', key: '{{zamowienie.metoda_platnosci}}' },
    { label: 'Status płatności', key: '{{zamowienie.status_platnosci}}' },
  ]}
];

const SNAP_THRESHOLD = 8;
const ZOOM_STEP = 0.25;
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2;
const A4_W = 595;
const A4_H = 842;

const FONT_FAMILIES = [
  'Inter',
  'System',
  'Segoe UI',
  'Roboto',
  'Open Sans',
  'Montserrat',
  'Georgia',
  'Times New Roman',
  'Arial',
  'Helvetica',
];
const FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32];
const PRESET_COLORS = ['#000000', '#ffffff', '#ef4444', '#2563eb', '#16a34a', '#6b7280', '#7c3aed', '#ea580c'];

interface Props {
  branchId?: string | null;
  initialName: string;
  initialOrientation: 'portrait' | 'landscape';
  initialContent: DocumentTemplateContent;
  onClose: () => void;
  onSave: (name: string, orientation: 'portrait' | 'landscape', content: DocumentTemplateContent) => Promise<void>;
}

function generateId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function DocumentEditorModal({
  branchId,
  initialName,
  initialOrientation,
  initialContent,
  onClose,
  onSave,
}: Props) {
  const [name, setName] = useState(initialName);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(initialOrientation);
  const [content, setContent] = useState<DocumentTemplateContent>(() => ({
    layers: initialContent.layers?.length ? initialContent.layers : [],
    width: A4_W,
    height: A4_H,
  }));
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [namePromptValue, setNamePromptValue] = useState('');
  const [guideLines, setGuideLines] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const [colorDropdownOpen, setColorDropdownOpen] = useState(false);
  const [containerSize, setContainerSize] = useState({ w: 800, h: 600 });
  const [isDragActive, setIsDragActive] = useState(false);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const textEditRef = useRef<HTMLDivElement | null>(null);
  const colorDropdownRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef(content);
  const dragStateRef = useRef<{ phase: 'pending' | 'dragging'; layerId: string; offsetX: number; offsetY: number; startX: number; startY: number } | null>(null);

  const [starredPlaceholders, setStarredPlaceholders] = useState<string[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  // Loading from Supabase
  useEffect(() => {
    if (!branchId) return;
    let mounted = true;
    getBranchDocumentEditorSettingsAction(branchId)
      .then(settings => {
        if (mounted && settings && Array.isArray(settings.starred_placeholders)) {
          setStarredPlaceholders(settings.starred_placeholders);
        }
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, [branchId]);

  const toggleStar = useCallback((key: string) => {
    const isStarred = starredPlaceholders.includes(key);
    const next = isStarred ? starredPlaceholders.filter(k => k !== key) : [...starredPlaceholders, key];
    
    setStarredPlaceholders(next);
    
    if (branchId) {
      updateBranchDocumentEditorSettingsAction(branchId, { starred_placeholders: next })
        .catch(() => toast.error('Nie udało się zapisać ulubionych w bazie.'));
    }
  }, [branchId, starredPlaceholders]);

  const toggleGroup = (groupName: string) => {
    setExpandedGroups(prev => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  const handlePlaceholderClick = (key: string) => {
    if (document.activeElement?.hasAttribute('contenteditable')) {
      document.execCommand('insertText', false, key);
      // Nie wywołujemy toastu, bo kursor jest aktywny i na żywo zobaczą zmianę
    } else {
      navigator.clipboard.writeText(key).then(() => {
        toast.success(`Skopiowano ${key} do schowka`);
      }).catch(() => toast.error('Nie udało się skopiować'));
    }
  };

  contentRef.current = content;

  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      setContainerSize({ w: width, h: height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    function closeColorDropdown(e: MouseEvent) {
      if (colorDropdownRef.current && !colorDropdownRef.current.contains(e.target as Node)) setColorDropdownOpen(false);
    }
    if (colorDropdownOpen) {
      document.addEventListener('mousedown', closeColorDropdown);
      return () => document.removeEventListener('mousedown', closeColorDropdown);
    }
  }, [colorDropdownOpen]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const pageWidth = orientation === 'landscape' ? A4_H : A4_W;
  const pageHeight = orientation === 'landscape' ? A4_W : A4_H;

  const getSnapAndGuides = useCallback(
    (
      layers: DocumentTemplateLayer[],
      layerId: string,
      x: number,
      y: number,
      width: number,
      height: number
    ): { x: number; y: number; v: number[]; h: number[] } => {
      const vGuides: number[] = [0, pageWidth / 2, pageWidth];
      const hGuides: number[] = [0, pageHeight / 2, pageHeight];
      layers.forEach((l) => {
        if (l.id === layerId) return;
        vGuides.push(l.x, l.x + l.width / 2, l.x + l.width);
        hGuides.push(l.y, l.y + l.height / 2, l.y + l.height);
      });
      let snappedX = x;
      let snappedY = y;
      const activeV: number[] = [];
      const activeH: number[] = [];
      const l = x;
      const r = x + width;
      const cx = x + width / 2;
      const t = y;
      const b = y + height;
      const cy = y + height / 2;
      vGuides.forEach((g) => {
        if (Math.abs(l - g) <= SNAP_THRESHOLD) {
          snappedX = g;
          activeV.push(g);
        } else if (Math.abs(r - g) <= SNAP_THRESHOLD) {
          snappedX = g - width;
          activeV.push(g);
        } else if (Math.abs(cx - g) <= SNAP_THRESHOLD) {
          snappedX = g - width / 2;
          activeV.push(g);
        }
      });
      hGuides.forEach((g) => {
        if (Math.abs(t - g) <= SNAP_THRESHOLD) {
          snappedY = g;
          activeH.push(g);
        } else if (Math.abs(b - g) <= SNAP_THRESHOLD) {
          snappedY = g - height;
          activeH.push(g);
        } else if (Math.abs(cy - g) <= SNAP_THRESHOLD) {
          snappedY = g - height / 2;
          activeH.push(g);
        }
      });
      return { x: snappedX, y: snappedY, v: activeV, h: activeH };
    },
    [pageWidth, pageHeight]
  );

  const updateLayer = useCallback((id: string, patch: Partial<DocumentTemplateLayer>) => {
    setContent((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }, []);

  useEffect(() => {
    if (!isDragActive) return;
    const DRAG_THRESHOLD = 6;
    const onMove = (e: MouseEvent) => {
      const state = dragStateRef.current;
      if (!state || !pageRef.current) return;
      const rect = pageRef.current.getBoundingClientRect();
      const scale = rect.width / pageWidth;
      const pageX = (e.clientX - rect.left) / scale - state.offsetX;
      const pageY = (e.clientY - rect.top) / scale - state.offsetY;
      if (state.phase === 'pending') {
        const dist = Math.hypot(e.clientX - state.startX, e.clientY - state.startY);
        if (dist < DRAG_THRESHOLD) return;
        state.phase = 'dragging';
        setDraggingId(state.layerId);
      }
      if (state.phase === 'dragging') {
        const layers = contentRef.current.layers;
        const layer = layers.find((l) => l.id === state.layerId);
        if (layer) {
          const { x: sx, y: sy, v, h } = getSnapAndGuides(layers, state.layerId, pageX, pageY, layer.width, layer.height);
          setGuideLines({ v, h });
          updateLayer(state.layerId, { x: sx, y: sy });
        }
      }
    };
    const onUp = () => {
      dragStateRef.current = null;
      setDraggingId(null);
      setGuideLines({ v: [], h: [] });
      setIsDragActive(false);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDragActive, pageWidth, updateLayer, getSnapAndGuides]);

  const selectedLayer = content.layers.find((l) => l.id === selectedLayerId);
  const isTextLayer = selectedLayer?.type === 'text';

  const scaleToFit = Math.min(containerSize.w / pageWidth, containerSize.h / pageHeight, 1);
  const displayScale = scaleToFit * zoom;

  const addLayer = useCallback((type: 'text' | 'image') => {
    const id = generateId();
    setContent((prev) => {
      const newLayer: DocumentTemplateLayer = {
        id,
        type,
        content: type === 'text' ? 'Tekst' : '',
        x: 50,
        y: 50,
        width: type === 'text' ? 200 : 150,
        height: type === 'text' ? 32 : 150,
        zIndex: prev.layers.length,
        opacity: 1,
      };
      return {
        ...prev,
        layers: [...prev.layers, newLayer].map((l, i) => ({ ...l, zIndex: i })),
      };
    });
    setSelectedLayerId(id);
  }, []);

  const removeLayer = useCallback((id: string) => {
    setContent((prev) => ({ ...prev, layers: prev.layers.filter((l) => l.id !== id) }));
    if (selectedLayerId === id) setSelectedLayerId(null);
  }, [selectedLayerId]);

  const moveLayer = useCallback((id: string, dir: 'up' | 'down') => {
    setContent((prev) => {
      const idx = prev.layers.findIndex((l) => l.id === id);
      if (idx < 0) return prev;
      const next = [...prev.layers];
      const swap = dir === 'up' ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return { ...prev, layers: next.map((l, i) => ({ ...l, zIndex: i })) };
    });
  }, []);

  const handleDragLayerDrop = useCallback((targetId: string) => {
    if (!draggedLayerId || draggedLayerId === targetId) return;
    setContent((prev) => {
      const next = [...prev.layers];
      const dragIdx = next.findIndex((l) => l.id === draggedLayerId);
      const targetIdx = next.findIndex((l) => l.id === targetId);
      if (dragIdx < 0 || targetIdx < 0) return prev;
      
      const [draggedItem] = next.splice(dragIdx, 1);
      next.splice(targetIdx, 0, draggedItem);
      return { ...prev, layers: next.map((l, i) => ({ ...l, zIndex: i })) };
    });
    setDraggedLayerId(null);
  }, [draggedLayerId]);

  const handleImport = useCallback(() => {
    try {
      const parsed = JSON.parse(importCode) as DocumentTemplateContent;
      if (!parsed.layers || !Array.isArray(parsed.layers)) throw new Error('Nieprawidłowy format');
      setContent({
        layers: parsed.layers.map((l) => ({ ...l, id: l.id || generateId() })),
        width: parsed.width ?? 595,
        height: parsed.height ?? 842,
      });
      setImportOpen(false);
      setImportCode('');
      toast.success('Wzór zaimportowany');
    } catch {
      toast.error('Nieprawidłowy kod JSON');
    }
  }, [importCode]);

  const handleExport = useCallback(() => {
    const json = JSON.stringify(content, null, 2);
    navigator.clipboard.writeText(json).then(() => toast.success('Kod skopiowany do schowka')).catch(() => toast.error('Nie skopiowano'));
  }, [content]);

  const handleExportPdf = useCallback(async () => {
    const { jsPDF } = await import('jspdf');
    const w = pageWidth;
    const h = pageHeight;
    const doc = new jsPDF({
      orientation: orientation === 'landscape' ? 'landscape' : 'portrait',
      unit: 'pt',
      format: [w, h],
    });
    const sortedLayers = [...content.layers].sort((a, b) => a.zIndex - b.zIndex);
    const fontMap: Record<string, string> = { 'Times New Roman': 'times', Georgia: 'times', Arial: 'helvetica', Helvetica: 'helvetica', Inter: 'helvetica' };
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
        doc.text(layer.content ?? '', layer.x, layer.y + (layer.fontSize ?? 14), { maxWidth: layer.width });
      } else if (layer.type === 'image' && layer.src) {
        try {
          doc.addImage(layer.src, 'JPEG', layer.x, layer.y, layer.width, layer.height);
        } catch {
          try {
            doc.addImage(layer.src, 'PNG', layer.x, layer.y, layer.width, layer.height);
          } catch {
            // Skip invalid image
          }
        }
      }
    }
    doc.save(`${name || 'wzor'}.pdf`);
    toast.success('PDF zapisany');
  }, [content, orientation, pageWidth, pageHeight, name]);

  async function handleSaveClick() {
    if (!name.trim()) {
      setNamePromptValue('');
      setShowNamePrompt(true);
      return;
    }
    await doSave(name);
  }

  async function doSave(nameToUse: string) {
    if (!nameToUse.trim()) return;
    setSaving(true);
    try {
      await onSave(nameToUse.trim(), orientation, { ...content, width: pageWidth, height: pageHeight });
      setShowNamePrompt(false);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  function handleNamePromptSubmit(e: React.FormEvent) {
    e.preventDefault();
    const v = namePromptValue.trim();
    if (!v) {
      toast.error('Podaj nazwę wzoru');
      return;
    }
    setName(v);
    setShowNamePrompt(false);
    setNamePromptValue('');
    doSave(v);
  }

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col bg-background h-screen w-screen overflow-hidden animate-in fade-in duration-200">
      <div
        className="relative w-full h-full flex-1 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0 bg-card border-b border-border">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-foreground tracking-tight">Edytor wzoru dokumentu</h2>
            <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-muted/50">
              <button
                type="button"
                onClick={() => setOrientation('portrait')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                  orientation === 'portrait'
                    ? 'bg-primary text-foreground shadow-lg shadow-primary/25'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Pion
              </button>
              <button
                type="button"
                onClick={() => setOrientation('landscape')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                  orientation === 'landscape'
                    ? 'bg-primary text-foreground shadow-lg shadow-primary/25'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Poziom
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setImportOpen(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm border border-border bg-card hover:bg-muted text-foreground transition-colors" title="Importuj kod">
              <Code className="w-4 h-4" /> Import
            </button>
            <button type="button" onClick={handleExport} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm border border-border bg-card hover:bg-muted text-foreground transition-colors" title="Kopiuj kod">
              <Copy className="w-4 h-4" /> Eksport
            </button>
            <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Toolbar – na górze */}
        {selectedLayer && (
          <div className="flex items-center gap-3 px-5 py-2.5 border-b border-border shrink-0 bg-muted/30">
            {isTextLayer && (
              <>
                <select
                  value={selectedLayer.fontFamily ?? 'Inter'}
                  onChange={(e) => updateLayer(selectedLayer.id, { fontFamily: e.target.value })}
                  className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/50 focus:border-primary/50 outline-none"
                >
                  {FONT_FAMILIES.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
                <select
                  value={selectedLayer.fontSize ?? 14}
                  onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) })}
                  className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground w-20 focus:ring-2 focus:ring-primary/50 outline-none"
                >
                  {FONT_SIZES.map((s) => (
                    <option key={s} value={s}>{s} px</option>
                  ))}
                </select>
                <div className="relative" ref={colorDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setColorDropdownOpen((o) => !o)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-colors"
                    title="Kolor"
                  >
                    <Palette className="w-4 h-4" />
                    <span className="w-4 h-4 rounded border border-border/60" style={{ backgroundColor: selectedLayer.color ?? '#fff' }} />
                  </button>
                  {colorDropdownOpen && (
                    <div className="absolute left-0 top-full mt-1.5 py-2 px-2 rounded-xl border border-border bg-card shadow-xl z-30 flex flex-col gap-1 min-w-[140px]">
                      <div className="grid grid-cols-4 gap-1">
                        {PRESET_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => { updateLayer(selectedLayer.id, { color: c }); setColorDropdownOpen(false); }}
                            className="w-7 h-7 rounded-lg border-2 border-border/60 hover:scale-110 transition-transform"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      <div className="border-t border-border pt-2 mt-1">
                        <input
                          type="color"
                          value={selectedLayer.color ?? '#000000'}
                          onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value })}
                          className="w-full h-8 rounded cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex gap-0.5">
                  <button type="button" onClick={() => updateLayer(selectedLayer.id, { bold: !selectedLayer.bold })} className={`p-2 rounded-xl text-xs font-bold transition-colors ${selectedLayer.bold ? 'bg-primary/30 text-primary' : 'bg-muted/50 text-muted-foreground hover:text-foreground'}`}>B</button>
                  <button type="button" onClick={() => updateLayer(selectedLayer.id, { italic: !selectedLayer.italic })} className={`p-2 rounded-xl text-xs italic transition-colors ${selectedLayer.italic ? 'bg-primary/30 text-primary' : 'bg-muted/50 text-muted-foreground hover:text-foreground'}`}>I</button>
                  <button type="button" onClick={() => updateLayer(selectedLayer.id, { underline: !selectedLayer.underline })} className={`p-2 rounded-xl text-xs underline transition-colors ${selectedLayer.underline ? 'bg-primary/30 text-primary' : 'bg-muted/50 text-muted-foreground hover:text-foreground'}`}>U</button>
                </div>
              </>
            )}
            <div className="flex items-center gap-2 pl-3 border-l border-border">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Przezroczystość</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round((selectedLayer.opacity ?? 1) * 100)}
                onChange={(e) => updateLayer(selectedLayer.id, { opacity: Number(e.target.value) / 100 })}
                className="w-24 accent-cyan-500"
              />
            </div>
          </div>
        )}

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Lewy panel: warstwy */}
          <div className="w-56 border-r border-border flex flex-col bg-muted/10 shrink-0">
            <div className="p-3 border-b border-border">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Warstwy</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => addLayer('text')} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-border bg-card hover:bg-primary/20 hover:border-primary/50 text-foreground text-sm font-medium transition-colors">
                  <Type className="w-4 h-4" /> Tekst
                </button>
                <button type="button" onClick={() => addLayer('image')} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-border bg-card hover:bg-primary/20 hover:border-primary/50 text-foreground text-sm font-medium transition-colors">
                  <ImageIcon className="w-4 h-4" /> Obraz
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {content.layers.length === 0 && (
                <p className="text-xs text-muted-foreground py-4 text-center">Brak warstw</p>
              )}
              {[...content.layers].reverse().map((layer) => (
                <div
                  key={layer.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move';
                    setDraggedLayerId(layer.id);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDragLayerDrop(layer.id);
                  }}
                  onDragEnd={() => setDraggedLayerId(null)}
                  className={`
                    group flex items-center gap-2 py-2 px-3 rounded-xl transition-all cursor-grab active:cursor-grabbing border
                    ${draggedLayerId === layer.id ? 'opacity-30 scale-95' : 'opacity-100'}
                    ${selectedLayerId === layer.id 
                      ? 'bg-primary/15 border-primary/40 shadow-sm' 
                      : 'bg-card/50 border-transparent hover:border-border hover:bg-muted/50'}
                  `}
                >
                  <button 
                    type="button" 
                    onClick={() => setSelectedLayerId(layer.id)} 
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                  >
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${selectedLayerId === layer.id ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}>
                      {layer.type === 'text' ? <Type className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                    </div>
                    <span className={`text-xs truncate font-medium ${selectedLayerId === layer.id ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {layer.type === 'text' ? (layer.content?.slice(0, 15) || 'Warstwa tekstowa') : 'Obraz'}
                    </span>
                  </button>
                  <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <button type="button" onClick={() => moveLayer(layer.id, 'down')} className="p-1 px-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors" title="Na wierzch"><ChevronUp className="w-3" /></button>
                    <button type="button" onClick={() => removeLayer(layer.id)} className="p-1 px-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/ transition-colors"><Trash2 className="w-3" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Środek: canvas + podgląd */}
          <div className="flex-1 flex flex-col min-w-0 p-4 overflow-hidden">
            <div className="flex gap-4 flex-1 min-h-0">
              <div className="flex-1 flex flex-col min-w-0 flex overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Podgląd A4</p>
                  <div className="flex items-center gap-0.5 p-1 rounded-xl bg-card border border-border">
                    <button type="button" onClick={() => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP))} className="p-1.5 rounded-lg hover:bg-muted text-foreground/80 transition-colors" title="Oddal"><ZoomOut className="w-4 h-4" /></button>
                    <span className="px-2 text-xs font-medium tabular-nums min-w-[3rem] text-center text-foreground/80">{Math.round(zoom * 100)}%</span>
                    <button type="button" onClick={() => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP))} className="p-1.5 rounded-lg hover:bg-muted text-foreground/80 transition-colors" title="Przybliż"><ZoomIn className="w-4 h-4" /></button>
                  </div>
                </div>
                <div ref={canvasWrapRef} className="flex-1 overflow-auto rounded-xl border border-border bg-muted/30 flex items-center justify-center min-h-0">
                  <div
                    ref={pageRef}
                    className="bg-white shadow-2xl relative origin-center flex-shrink-0"
                    style={{
                      width: pageWidth,
                      height: pageHeight,
                      transform: `scale(${displayScale})`,
                    }}
                    onDragOver={(e) => {
                      // Jeśli to placeholder, pozwólmy na domyślny D&D drop
                      if (e.dataTransfer.types.includes('urneo-placeholder')) {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'copy';
                      }
                    }}
                    onDrop={(e) => {
                      const data = e.dataTransfer.getData('urneo-placeholder');
                      if (!data) return;
                      e.preventDefault();
                      try {
                        const { key, type } = JSON.parse(data);
                        const rect = pageRef.current?.getBoundingClientRect();
                        if (!rect) return;
                        
                        // Omijamy zoom ze skali
                        const scale = rect.width / pageWidth;
                        const x = (e.clientX - rect.left) / scale;
                        const y = (e.clientY - rect.top) / scale;
                        
                        const id = generateId();
                        setContent((prev) => {
                          const newLayer: DocumentTemplateLayer = {
                            id,
                            type: type as 'text' | 'image',
                            content: type === 'text' ? key : '',
                            src: type === 'image' ? key : undefined,
                            x: x,
                            y: y,
                            width: type === 'text' ? Math.max(150, key.length * 8) : 200,
                            height: type === 'text' ? 24 : 100,
                            zIndex: prev.layers.length,
                            opacity: 1,
                          };
                          return {
                            ...prev,
                            layers: [...prev.layers, newLayer].map((l, i) => ({ ...l, zIndex: i })),
                          };
                        });
                        setSelectedLayerId(id);
                      } catch {}
                    }}
                  >
                    {Array.from(new Set(guideLines.v)).map((g, idx) => (
                      <div key={`v-${g}-${idx}`} className="absolute top-0 bottom-0 w-0.5 bg-destructive/ pointer-events-none z-[9999]" style={{ left: g }} />
                    ))}
                    {Array.from(new Set(guideLines.h)).map((g, idx) => (
                      <div key={`h-${g}-${idx}`} className="absolute left-0 right-0 h-0.5 bg-destructive/ pointer-events-none z-[9999]" style={{ top: g }} />
                    ))}
                    {[...content.layers].sort((a, b) => a.zIndex - b.zIndex).map((layer) => (
                      <div
                        key={layer.id}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          setSelectedLayerId(layer.id);
                          if (!pageRef.current) return;
                          const rect = pageRef.current.getBoundingClientRect();
                          const scale = rect.width / pageWidth;
                          const offsetX = (e.clientX - rect.left) / scale - layer.x;
                          const offsetY = (e.clientY - rect.top) / scale - layer.y;
                          dragStateRef.current = { phase: 'pending', layerId: layer.id, offsetX, offsetY, startX: e.clientX, startY: e.clientY };
                          setIsDragActive(true);
                        }}
                        className={`absolute cursor-move select-none ${selectedLayerId === layer.id ? 'ring-2 ring-primary ring-offset-1' : ''}`}
                        style={{
                          left: layer.x,
                          top: layer.y,
                          width: layer.width,
                          height: layer.height,
                          zIndex: layer.zIndex,
                          opacity: layer.opacity ?? 1,
                          fontFamily: layer.fontFamily ?? 'Inter',
                          fontSize: layer.fontSize ?? 14,
                          color: layer.color ?? '#000',
                          fontWeight: layer.bold ? 'bold' : 'normal',
                          fontStyle: layer.italic ? 'italic' : 'normal',
                          textDecoration: layer.underline ? 'underline' : 'none',
                        }}
                      >
                        {layer.type === 'text' ? (
                          <div
                            ref={selectedLayerId === layer.id ? (el) => { textEditRef.current = el; } : undefined}
                            contentEditable={selectedLayerId === layer.id}
                            suppressContentEditableWarning
                            className="w-full h-full overflow-hidden break-words outline-none cursor-text px-0.5 min-h-[1em]"
                            onBlur={(e) => updateLayer(layer.id, { content: (e.currentTarget as HTMLDivElement).innerText?.trim() || '' })}
                            onInput={(e) => updateLayer(layer.id, { content: (e.currentTarget as HTMLDivElement).innerText || '' })}
                          >
                            {layer.content || 'Tekst'}
                          </div>
                        ) : (
                          layer.src ? (
                            layer.src.startsWith('{{') ? (
                              <div className="w-full h-full border border-dashed border-primary/50 bg-primary/5 flex flex-col items-center justify-center text-xs text-muted-foreground p-2 break-all text-center">
                                <ImageIcon className="w-6 h-6 mb-1.5 opacity-40 text-primary" />
                                <span>{layer.src}</span>
                              </div>
                            ) : (
                              <img src={layer.src} alt="" className="w-full h-full object-contain pointer-events-none" draggable={false} />
                            )
                          ) : (
                            <div className="w-full h-full bg-zinc-200 flex items-center justify-center text-xs text-muted-foreground cursor-move">Obraz</div>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="w-64 shrink-0 flex flex-col">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Edycja warstwy</p>
                {selectedLayer ? (
                  <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-4">
                    {selectedLayer.type === 'text' && (
                      <p className="text-xs text-muted-foreground">Treść — edytuj na kartce.</p>
                    )}
                    {selectedLayer.type === 'image' && (
                      <div>
                        <label className="block text-xs font-medium text-muted-foreground mb-1.5">URL obrazu</label>
                        <input
                          type="url"
                          value={selectedLayer.src ?? ''}
                          onChange={(e) => updateLayer(selectedLayer.id, { src: e.target.value })}
                          placeholder="https://..."
                          className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/50 outline-none"
                        />
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-medium text-muted-foreground mb-1">X</label>
                        <input type="number" value={Math.round(selectedLayer.x)} onChange={(e) => updateLayer(selectedLayer.id, { x: Number(e.target.value) })} className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground focus:ring-2 focus:ring-primary/50 outline-none" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-muted-foreground mb-1">Y</label>
                        <input type="number" value={Math.round(selectedLayer.y)} onChange={(e) => updateLayer(selectedLayer.id, { y: Number(e.target.value) })} className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground focus:ring-2 focus:ring-primary/50 outline-none" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-muted-foreground mb-1">Szer.</label>
                        <input type="number" value={Math.round(selectedLayer.width)} onChange={(e) => updateLayer(selectedLayer.id, { width: Number(e.target.value) })} className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground focus:ring-2 focus:ring-primary/50 outline-none" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-muted-foreground mb-1">Wys.</label>
                        <input type="number" value={Math.round(selectedLayer.height)} onChange={(e) => updateLayer(selectedLayer.id, { height: Number(e.target.value) })} className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground focus:ring-2 focus:ring-primary/50 outline-none" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="shrink-0 rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground bg-muted/10">
                    Wybierz warstwę, aby edytować jej parametry.
                  </div>
                )}

                <div className="mt-6 flex-1 flex flex-col min-h-0 bg-muted/10 rounded-xl overflow-hidden border border-border">
                  <div className="bg-muted p-2.5 border-b border-border flex items-center justify-between">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Placeholdery (Zmienne)</p>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2 space-y-3">
                    {/* Ulubione */}
                    {starredPlaceholders.length > 0 && (
                      <div>
                        <button type="button" onClick={() => toggleGroup('ulubione')} className="flex items-center justify-between w-full p-1.5 rounded-lg hover:bg-muted text-left">
                          <span className="text-xs font-semibold text-foreground flex items-center gap-1.5"><Star className="w-3.5 h-3.5 fill-yellow-500 text-yellow-500" /> Ulubione</span>
                          {expandedGroups['ulubione'] !== false ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                        {expandedGroups['ulubione'] !== false && (
                          <div className="mt-1 flex flex-col gap-0.5 px-2">
                            {starredPlaceholders.map(k => {
                              const item = PLACEHOLDERS.flatMap(g => g.items).find(i => i.key === k);
                              return (
                                <div 
                                  key={`fav-${k}`} 
                                  className="group flex items-center justify-between py-1 px-2 rounded-md hover:bg-muted/50 cursor-grab active:cursor-grabbing"
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.setData('urneo-placeholder', JSON.stringify({ key: k, type: item?.type || 'text' }));
                                    e.dataTransfer.effectAllowed = 'copy';
                                  }}
                                >
                                  <button type="button" onClick={() => handlePlaceholderClick(k)} className="flex-1 text-left min-w-0" title="Kliknij by wstawić lub Przeciągnij">
                                    <div className="text-[11px] font-medium text-foreground truncate">{item?.label || k}</div>
                                    <div className="text-[9px] text-muted-foreground font-mono truncate">{k}</div>
                                  </button>
                                  <button type="button" onClick={() => toggleStar(k)} className="p-1 opacity-0 group-hover:opacity-100"><Star className="w-3 h-3 fill-yellow-500 text-yellow-500" /></button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Zwykłe grupy */}
                    {PLACEHOLDERS.map((group) => (
                      <div key={group.group}>
                        <button type="button" onClick={() => toggleGroup(group.group)} className="flex items-center justify-between w-full p-1.5 rounded-lg hover:bg-muted/50 text-left">
                          <span className="text-[11px] font-medium text-foreground">{group.group}</span>
                          {expandedGroups[group.group] ? <ChevronUp className="w-3 h-3 text-muted-foreground" /> : <ChevronDown className="w-3 h-3 text-muted-foreground" />}
                        </button>
                        {expandedGroups[group.group] && (
                          <div className="flex flex-col gap-0.5 pb-2 pt-1">
                            {group.items.map(item => {
                              const isStarred = starredPlaceholders.includes(item.key);
                              return (
                                <div 
                                  key={item.key} 
                                  className="group flex items-center justify-between py-1 pl-3 pr-1.5 rounded-md hover:bg-muted/30 cursor-grab active:cursor-grabbing"
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.setData('urneo-placeholder', JSON.stringify({ key: item.key, type: item.type || 'text' }));
                                    e.dataTransfer.effectAllowed = 'copy';
                                  }}
                                >
                                  <button type="button" onClick={() => handlePlaceholderClick(item.key)} className="flex-1 text-left min-w-0" title="Kliknij by wstawić">
                                    <div className="text-[10px] font-medium text-foreground truncate">{item.label}</div>
                                    <div className="text-[9px] text-muted-foreground font-mono truncate">{item.key}</div>
                                  </button>
                                  <button type="button" onClick={() => toggleStar(item.key)} className="p-1 opacity-0 group-hover:opacity-100 focus:opacity-100">
                                    <Star className={`w-3 h-3 transition-colors ${isStarred ? 'fill-yellow-500 text-yellow-500 opacity-100' : 'text-muted-foreground hover:text-foreground'}`} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-t border-border shrink-0 bg-muted/30">
          <button type="button" onClick={handleExportPdf} className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-sm font-medium transition-colors">
            <FileUp className="w-4 h-4" /> Eksportuj PDF
          </button>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-sm font-medium transition-colors">
              Anuluj
            </button>
            <button type="button" onClick={handleSaveClick} disabled={saving} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-foreground text-sm font-medium shadow-lg shadow-primary/25 transition-colors">
              <Save className="w-4 h-4" /> {saving ? 'Zapisywanie…' : 'Zapisz'}
            </button>
          </div>
        </div>
      </div>

      {showNamePrompt && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-20 rounded-2xl" onClick={() => setShowNamePrompt(false)}>
          <form onSubmit={handleNamePromptSubmit} className="bg-background rounded-2xl border border-border p-6 shadow-2xl w-full max-w-sm mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-foreground mb-2">Nazwa wzoru</h3>
            <p className="text-sm text-muted-foreground mb-4">Podaj nazwę zapisywanego wzoru.</p>
            <input type="text" value={namePromptValue} onChange={(e) => setNamePromptValue(e.target.value)} placeholder="np. Umowa najmu" className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground mb-4 focus:ring-2 focus:ring-primary/50 outline-none" autoFocus />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setShowNamePrompt(false)} className="px-4 py-2 rounded-xl border border-border hover:bg-muted text-foreground text-sm">Anuluj</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-foreground text-sm font-medium">Zapisz wzór</button>
            </div>
          </form>
        </div>
      )}

      {importOpen && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-10 rounded-2xl" onClick={() => setImportOpen(false)}>
          <div className="bg-background rounded-2xl border border-border p-5 max-w-lg w-full mx-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold text-foreground mb-2">Importuj wzór (wklej kod JSON)</h3>
            <textarea value={importCode} onChange={(e) => setImportCode(e.target.value)} placeholder='{"layers":[...],"width":595,"height":842}' rows={6} className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs font-mono text-foreground placeholder:text-muted-foreground resize-none focus:ring-2 focus:ring-primary/50 outline-none" />
            <div className="flex gap-2 mt-3">
              <button type="button" onClick={handleImport} className="px-3 py-2 rounded-xl bg-primary hover:bg-primary/90 text-foreground text-sm">Importuj</button>
              <button type="button" onClick={() => { setImportOpen(false); setImportCode(''); }} className="px-3 py-2 rounded-xl border border-border hover:bg-muted text-foreground text-sm">Anuluj</button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
