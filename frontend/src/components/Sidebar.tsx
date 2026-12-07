import type { IconName } from "./Icon";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { StatusCard, type Status } from "./StatusPill";
import { useChat } from "@/lib/chatStore";
import { navigate, type Route } from "@/lib/router";
import { cn, timeAgo, truncate } from "@/lib/format";

const NAV: Array<{ route: Route; label: string; icon: IconName; hint: string }> = [
  { route: "ask", label: "Tanya Jawab", icon: "chat", hint: "Chat bersitasi" },
  { route: "search", label: "Eksplorasi", icon: "search", hint: "Telusuri chunk" },
  { route: "library", label: "Korpus", icon: "library", hint: "3 dokumen" },
  { route: "system", label: "Sistem", icon: "system", hint: "Status & config" },
  { route: "about", label: "Tentang", icon: "about", hint: "Cara kerja" },
];

export function Sidebar({
  route,
  open,
  onClose,
  status,
  points,
  collection,
}: {
  route: Route;
  open: boolean;
  onClose: () => void;
  status: Status;
  points?: number;
  collection?: string;
}) {
  const { conversations, activeId, setActiveId, newChat, deleteChat } = useChat();

  const go = (target: Route) => {
    navigate(`/${target}`);
    onClose();
  };

  const startChat = () => {
    newChat();
    navigate("/ask");
    onClose();
  };

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-[276px] flex-col border-r border-line bg-shell transition-transform duration-300 ease-out lg:static lg:z-0 lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-line px-5">
        <button type="button" onClick={() => go("ask")} aria-label="Zenos">
          <Logo />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted lg:hidden"
          aria-label="Tutup menu"
        >
          <Icon name="close" size={15} />
        </button>
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={startChat}
          className="group flex w-full items-center justify-between rounded-xl border border-line bg-panel/70 px-3 py-2.5 text-left transition-colors hover:border-accent/40 hover:bg-panel2"
        >
          <span className="flex items-center gap-2 text-[12.5px] font-medium text-soft">
            <Icon name="plus" size={15} className="text-accent" />
            Obrolan baru
          </span>
          <span className="rounded-md border border-line bg-shell px-1.5 py-0.5 font-mono text-[10px] text-faint">
            +
          </span>
        </button>
      </div>

      <nav className="mt-3 px-3">
        <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
          Menu
        </p>
        <ul className="space-y-0.5">
          {NAV.map((item) => {
            const active = route === item.route;
            return (
              <li key={item.route}>
                <button
                  type="button"
                  onClick={() => go(item.route)}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors",
                    active
                      ? "bg-panel2 text-ink"
                      : "text-muted hover:bg-panel/60 hover:text-soft",
                  )}
                >
                  <Icon
                    name={item.icon}
                    size={16}
                    className={active ? "text-accent" : "text-faint group-hover:text-soft"}
                  />
                  <span className="flex-1 text-[13px] font-medium">{item.label}</span>
                  {active ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  ) : (
                    <span className="text-[10px] text-faint opacity-0 transition-opacity group-hover:opacity-100">
                      {item.hint}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-5 flex min-h-0 flex-1 flex-col px-3">
        <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
          Riwayat
        </p>
        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
          {conversations.length === 0 ? (
            <p className="px-2 py-3 text-[11.5px] leading-relaxed text-faint">
              Belum ada riwayat. Ajukan pertanyaan pertamamu.
            </p>
          ) : (
            conversations.slice(0, 12).map((c) => {
              const active = activeId === c.id && route === "ask";
              return (
                <div key={c.id} className="group/item relative">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(c.id);
                      navigate("/ask");
                      onClose();
                    }}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg px-2.5 py-2 pr-7 text-left transition-colors",
                      active ? "bg-panel2" : "hover:bg-panel/60",
                    )}
                  >
                    <Icon
                      name="chat"
                      size={13}
                      className={cn("mt-0.5 shrink-0", active ? "text-accent" : "text-faint")}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-[12px] font-medium",
                          active ? "text-ink" : "text-soft",
                        )}
                      >
                        {truncate(c.title, 30)}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-faint">
                        {timeAgo(c.updatedAt)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteChat(c.id)}
                    className="absolute right-1.5 top-2 grid h-6 w-6 place-items-center rounded-md text-faint opacity-0 transition-opacity hover:bg-panel hover:text-danger group-hover/item:opacity-100"
                    aria-label="Hapus obrolan"
                  >
                    <Icon name="trash" size={12} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="border-t border-line p-3">
        <StatusCard status={status} points={points} collection={collection} />
        <p className="mt-2.5 px-1 text-center text-[10px] text-faint">
          Zenos · Hybrid RAG · v0.1
        </p>
      </div>
    </aside>
  );
}
