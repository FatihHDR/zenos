export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex select-none items-center gap-3">
      <span className="relative grid h-8 w-8 place-items-center border border-white/25">
        <span className="h-2.5 w-2.5 rotate-45 bg-white" />
      </span>
      {!collapsed && (
        <span className="leading-none">
          <span className="block font-display text-[17px] uppercase leading-none tracking-[0.08em] text-white">
            Zenos
          </span>
          <span className="mt-1 block text-[8.5px] font-medium uppercase tracking-[0.34em] text-white/40">
            Hybrid RAG
          </span>
        </span>
      )}
    </div>
  );
}
