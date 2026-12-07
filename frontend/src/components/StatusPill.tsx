import { cn } from "@/lib/format";
import { Icon } from "./Icon";

export type Status = "online" | "offline" | "loading";

const LABEL: Record<Status, string> = {
  online: "Online",
  offline: "Offline",
  loading: "Menghubungkan",
};

export function StatusPill({
  status,
  label,
  compact = false,
}: {
  status: Status;
  label?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 border px-2.5 py-1.5 text-[9.5px] font-medium uppercase tracking-[0.22em] transition-colors",
        status === "online"
          ? "border-white/40 text-white"
          : "border-white/10 text-white/40",
        compact && "px-2 py-1",
      )}
    >
      <span className="relative flex h-1.5 w-1.5">
        {status === "online" && (
          <span className="absolute inline-flex h-full w-full animate-pulse-ring bg-white" />
        )}
        <span
          className={cn(
            "relative inline-flex h-1.5 w-1.5",
            status === "online"
              ? "bg-white"
              : status === "loading"
                ? "animate-blink bg-white/50"
                : "bg-white/25",
          )}
        />
      </span>
      <span>{label ?? LABEL[status]}</span>
    </span>
  );
}

export function StatusCard({
  status,
  points,
  collection,
}: {
  status: Status;
  points?: number;
  collection?: string;
}) {
  const online = status === "online";
  return (
    <div className="border border-white/10 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[9px] uppercase tracking-[0.24em] text-white/40">Status sistem</span>
        <span className="relative flex h-1.5 w-1.5">
          {online && <span className="absolute inline-flex h-full w-full animate-pulse-ring bg-white" />}
          <span
            className={cn(
              "relative inline-flex h-1.5 w-1.5",
              online ? "bg-white" : status === "loading" ? "animate-blink bg-white/50" : "bg-white/25",
            )}
          />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <Icon
          name={online ? "database" : "alert"}
          size={14}
          className={online ? "text-white" : "text-white/40"}
        />
        <span className="font-display text-[20px] uppercase leading-none tracking-wide text-white">
          {online ? (points?.toLocaleString("id-ID") ?? "—") : status === "offline" ? "Offline" : "…"}
        </span>
      </div>
      <p className="mt-1.5 text-[8.5px] uppercase tracking-[0.2em] text-white/35">
        {online ? "chunk terindeks" : status === "offline" ? "backend tidak terjangkau" : "menghubungkan"}
      </p>
      <p className="mt-1 truncate font-mono text-[9.5px] text-white/25">{collection ?? "collection"}</p>
    </div>
  );
}
