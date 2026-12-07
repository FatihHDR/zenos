export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <span className="relative grid h-9 w-9 place-items-center rounded-[11px] border border-line bg-panel2">
        <span className="absolute inset-0 rounded-[11px] bg-[radial-gradient(circle_at_30%_20%,rgba(139,157,255,0.35),transparent_70%)]" />
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="relative">
          <path
            d="M7 7.5h10l-7.5 9H17"
            stroke="url(#zg)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="zg" x1="7" y1="7" x2="17" y2="17" gradientUnits="userSpaceOnUse">
              <stop stopColor="#aeb9ff" />
              <stop offset="1" stopColor="#5eead4" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      {!collapsed && (
        <span className="leading-none">
          <span className="block font-display text-[15px] font-semibold tracking-[0.16em] text-ink">
            ZENOS
          </span>
          <span className="mt-1 block text-[10px] font-medium tracking-[0.14em] text-faint">
            HYBRID RAG
          </span>
        </span>
      )}
    </div>
  );
}
