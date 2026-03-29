const fs = require('fs');
const file = 'c:/Users/Jogi/Desktop/urneo_betav2.2/src/components/documents/DocumentEditorModal.tsx';
let content = fs.readFileSync(file, 'utf8');

const replacements = [
  { p: /bg-zinc-900/g, r: 'bg-background' },
  { p: /bg-zinc-800\/80/g, r: 'bg-card border-b border-border' },
  { p: /bg-zinc-800\/50/g, r: 'bg-muted/30' },
  { p: /bg-zinc-800\/30/g, r: 'bg-muted/10' },
  { p: /bg-zinc-800/g, r: 'bg-card' },
  { p: /border-zinc-700\/80/g, r: 'border-border' },
  { p: /bg-zinc-700\/60/g, r: 'bg-muted/50' },
  { p: /bg-zinc-700\/50/g, r: 'bg-muted/50' },
  { p: /bg-zinc-700/g, r: 'bg-muted' },
  { p: /border-zinc-600/g, r: 'border-border' },
  { p: /text-zinc-500/g, r: 'text-muted-foreground' },
  { p: /border-zinc-500/g, r: 'border-border/60' },
  { p: /text-zinc-400/g, r: 'text-muted-foreground' },
  { p: /text-zinc-300/g, r: 'text-foreground/80' },
  { p: /text-zinc-200/g, r: 'text-foreground' },
  { p: /text-white/g, r: 'text-foreground' },
  { p: /bg-cyan-500\/30/g, r: 'bg-primary/30' },
  { p: /bg-cyan-500\/15/g, r: 'bg-primary/15' },
  { p: /bg-cyan-500\/20/g, r: 'bg-primary/20' },
  { p: /bg-cyan-500/g, r: 'bg-primary' },
  { p: /bg-cyan-400/g, r: 'bg-primary/90' },
  { p: /text-cyan-400\/80/g, r: 'text-primary/80' },
  { p: /text-cyan-400/g, r: 'text-primary' },
  { p: /ring-cyan-500\/50/g, r: 'ring-primary/50' },
  { p: /border-cyan-500\/50/g, r: 'border-primary/50' },
  { p: /border-cyan-500\/40/g, r: 'border-primary/40' },
  { p: /shadow-cyan-500\/25/g, r: 'shadow-primary/25' },
  { p: /ring-cyan-500/g, r: 'ring-primary' },
  { p: /w-full max-w-\[92vw\] xl:max-w-\[1600px\]/g, r: 'w-full h-full max-w-none' },
];

for (const { p, r } of replacements) {
  content = content.replace(p, r);
}

// Ensure the wrapper is full screen
content = content.replace(
  '<div className="fixed inset-0 z-50 flex flex-col bg-black/60 backdrop-blur-md" onClick={onClose}>',
  '<div className="fixed inset-0 z-50 flex flex-col bg-black/60 backdrop-blur-md p-2 sm:p-4" onClick={onClose}>'
);

// We still need to manually implement drag-and-drop. I will write a custom DND snippet below and inject it.

fs.writeFileSync(file, content);
console.log('Script completed.');
