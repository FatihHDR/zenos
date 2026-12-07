import { Icon } from "./Icon";
import { StatusPill, type Status } from "./StatusPill";
import { useChat } from "@/lib/chatStore";
import { navigate } from "@/lib/router";

export function TopBar({
  title,
  subtitle,
  status,
  onMenu,
  showNewChat = false,
}: {
  title: string;
  subtitle?: string;
  status: Status;
  onMenu: () => void;
  showNewChat?: boolean;
}) {
  const { newChat } = useChat();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-black/80 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onMenu}
          className="grid h-9 w-9 place-items-center border border-white/15 text-white/60 transition-colors hover:border-white/40 hover:text-white lg:hidden"
          aria-label="Buka menu"
        >
          <Icon name="menu" size={16} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <span className="hidden text-[9px] uppercase tracking-[0.3em] text-white/30 sm:inline">
              Zenos
            </span>
            <span className="hidden text-white/20 sm:inline">/</span>
            <h1 className="truncate font-display text-[19px] uppercase leading-none tracking-[0.04em] text-white">
              {title}
            </h1>
          </div>
          {subtitle && (
            <p className="mt-1 truncate text-[10px] uppercase tracking-[0.16em] text-white/30">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <StatusPill status={status} compact />
          {showNewChat && (
            <button
              type="button"
              onClick={() => {
                newChat();
                navigate("/ask");
              }}
              className="hidden items-center gap-2 border border-white/20 px-3 py-2 text-[9.5px] font-medium uppercase tracking-[0.2em] text-white/70 transition-colors hover:bg-white hover:text-black sm:inline-flex"
            >
              <Icon name="plus" size={12} />
              Baru
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
