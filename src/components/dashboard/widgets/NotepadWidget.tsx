'use client';

import { useState, useEffect } from 'react';
import { StickyNote, Plus, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import { getBranchNotesAction, addBranchNoteAction, deleteBranchNoteAction } from '@/modules/widgets/widgets.actions';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';

interface Props {
  branchId: string;
}

export function NotepadWidget({ branchId }: Props) {
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newNote, setNewNote] = useState('');
  const [isImportant, setIsImportant] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadNotes();
    
    // Supabase Realtime Subscription
    const channel = supabase
      .channel(`public:branch_notes:${branchId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_notes', filter: `branch_id=eq.${branchId}` },
        () => {
          loadNotes(); // Refetch notes on any change
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  async function loadNotes() {
    try {
      const data = await getBranchNotesAction(branchId);
      setNotes(data);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!newNote.trim()) return;
    setSaving(true);
    try {
      await addBranchNoteAction(branchId, newNote, isImportant);
      setNewNote('');
      setIsImportant(false);
      await loadNotes();
      toast.success('Notatka dodana');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteBranchNoteAction(id);
      setNotes(prev => prev.filter(n => n.id !== id));
      toast.success('Notatka usunięta');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <div className="h-full flex flex-col bg-card rounded-2xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StickyNote className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold">Notatnik Oddziału</h3>
        </div>
        <span className="text-[10px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full uppercase tracking-wider">
          {notes.length} wpisów
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
        ) : notes.length === 0 ? (
          <p className="text-xs text-center text-muted-foreground py-8 italic">Brak notatek. Dodaj pierwszą!</p>
        ) : (
          notes.map(note => (
            <div 
              key={note.id} 
              className={`group p-3 rounded-xl border transition-all ${note.is_important ? 'bg-orange-500/5 border-orange-200' : 'bg-muted/30 border-border'}`}
            >
              <div className="flex justify-between gap-2">
                <p className="text-sm text-foreground flex-1 break-words leading-relaxed">
                  {note.is_important && <AlertCircle className="w-3.5 h-3.5 inline mr-1.5 text-orange-600 -mt-0.5" />}
                  {note.content}
                </p>
                <button 
                  onClick={() => handleDelete(note.id)}
                  className="p-1 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground mt-2">
                {new Date(note.created_at).toLocaleString('pl-PL', { 
                  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' 
                })}
              </p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleAddNote} className="p-4 border-t border-border bg-muted/10 space-y-3">
        <textarea
          value={newNote}
          onChange={e => setNewNote(e.target.value)}
          placeholder="Treść notatki..."
          className="w-full h-20 bg-background border border-border rounded-xl p-3 text-sm focus:ring-2 focus:ring-primary/40 resize-none outline-none transition-all"
        />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input 
              type="checkbox" 
              checked={isImportant} 
              onChange={e => setIsImportant(e.target.checked)}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary/40"
            />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider group-hover:text-foreground">Ważne</span>
          </label>
          <Button type="submit" size="sm" disabled={saving || !newNote.trim()}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Dodaj
          </Button>
        </div>
      </form>
    </div>
  );
}
