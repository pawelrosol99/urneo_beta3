/** Lightweight placeholder while a tab panel chunk loads (next/dynamic). */
export function TabPanelLoading() {
  return (
    <div className="flex items-center justify-center min-h-[40vh]" aria-busy>
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
