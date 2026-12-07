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
    <header className="sticky top-0 z-30 border-b border-line bg-void/80 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onMenu}
          className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-panel/60 text-soft transition-colors hover:text-ink lg:hidden"
          aria-label="Buka menu"
        >
          <Icon name="menu" size={17} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] font-medium uppercase tracking-[0.18em] text-faint sm:inline">
              Zenos
            </span>
            <Icon name="chevron-right" size={12} className="hidden text-faint sm:inline" />
            <h1 className="truncate font-display text-[15px] font-semibold tracking-tight text-ink">
              {title}
            </h1>
          </div>
          {subtitle && (
            <p className="mt-0.5 truncate text-[11.5px] text-muted">{subtitle}</p>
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
              className="hidden items-center gap-1.5 rounded-lg border border-line bg-panel/70 px-3 py-2 text-[12px] font-medium text-soft transition-colors hover:border-accent/40 hover:text-ink sm:inline-flex"
            >
              <Icon name="plus" size={14} className="text-accent" />
              Baru
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
