import type { IconName } from "./Icon";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { StatusCard, type Status } from "./StatusPill";
import { useChat } from "@/lib/chatStore";
import { navigate, type Route } from "@/lib/router";
import { cn, timeAgo, truncate } from "@/lib/format";

const NAV: Array<{ route: Route; label: string; icon: IconName; hint: string }> = [
  { route: "ask", label: "Tanya Jawab", icon: "chat", hint: "Chat" },
  { route: "search", label: "Eksplorasi", icon: "search", hint: "Retrieval" },
  { route: "library", label: "Korpus", icon: "library", hint: "3 dokumen" },
  { route: "system", label: "Sistem", icon: "system", hint: "Status" },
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
        "fixed inset-y-0 left-0 z-40 flex w-[272px] flex-col border-r border-white/10 bg-black transition-transform duration-300 ease-out lg:static lg:z-0 lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <button type="button" onClick={() => go("ask")} aria-label="Zenos">
          <Logo />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="grid h-8 w-8 place-items-center border border-white/15 text-white/60 lg:hidden"
          aria-label="Tutup menu"
        >
          <Icon name="close" size={14} />
        </button>
      </div>

      <div className="px-4 pt-4">
        <button
          type="button"
          onClick={startChat}
          className="group flex w-full items-center justify-between border border-white/20 px-3 py-2.5 text-left text-white/80 transition-colors hover:bg-white hover:text-black"
        >
          <span className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em]">
            <Icon name="plus" size={13} />
            Obrolan baru
          </span>
          <span className="font-mono text-[10px] text-white/40 group-hover:text-black/50">[+]</span>
        </button>
      </div>

      <nav className="mt-6 px-2">
        <p className="px-3 pb-2 text-[9px] uppercase tracking-[0.3em] text-white/30">Menu</p>
        <ul>
          {NAV.map((item, idx) => {
            const active = route === item.route;
            return (
              <li key={item.route}>
                <button
                  type="button"
                  onClick={() => go(item.route)}
                  className={cn(
                    "group flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors",
                    active ? "bg-white text-black" : "text-white/55 hover:bg-white/5 hover:text-white",
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-[9px]",
                      active ? "text-black/50" : "text-white/25",
                    )}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <Icon
                    name={item.icon}
                    size={15}
                    className={active ? "text-black" : "text-white/40 group-hover:text-white"}
                  />
                  <span className="flex-1 text-[10.5px] font-medium uppercase tracking-[0.16em]">
                    {item.label}
                  </span>
                  <span
                    className={cn(
                      "text-[8.5px] uppercase tracking-[0.12em]",
                      active
                        ? "text-black/40"
                        : "text-white/20 opacity-0 transition-opacity group-hover:opacity-100",
                    )}
                  >
                    {item.hint}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6 flex min-h-0 flex-1 flex-col px-2">
        <p className="px-3 pb-2 text-[9px] uppercase tracking-[0.3em] text-white/30">Riwayat</p>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="px-3 py-3 text-[11px] leading-relaxed text-white/30">
              Belum ada riwayat. Ajukan pertanyaan pertamamu.
            </p>
          ) : (
            conversations.slice(0, 14).map((c) => {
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
                      "flex w-full items-start gap-2.5 border-l px-3 py-2.5 pr-8 text-left transition-colors",
                      active
                        ? "border-white bg-white/5"
                        : "border-transparent hover:border-white/20 hover:bg-white/5",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1 h-1 w-1 shrink-0 rotate-45",
                        active ? "bg-white" : "bg-white/25",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-[11.5px] font-medium",
                          active ? "text-white" : "text-white/60",
                        )}
                      >
                        {truncate(c.title, 30)}
                      </span>
                      <span className="mt-0.5 block font-mono text-[8.5px] uppercase tracking-[0.1em] text-white/30">
                        {timeAgo(c.updatedAt)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteChat(c.id)}
                    className="absolute right-2 top-2.5 grid h-6 w-6 place-items-center text-white/30 opacity-0 transition-opacity hover:text-white group-hover/item:opacity-100"
                    aria-label="Hapus obrolan"
                  >
                    <Icon name="trash" size={11} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="border-t border-white/10 p-4">
        <StatusCard status={status} points={points} collection={collection} />
        <p className="mt-3 text-center text-[8px] uppercase tracking-[0.3em] text-white/25">
          Zenos · Hybrid RAG · v0.1
        </p>
      </div>
    </aside>
  );
}
