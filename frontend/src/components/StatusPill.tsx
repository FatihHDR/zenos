import { cn } from "@/lib/format";
import { Icon } from "./Icon";

export type Status = "online" | "offline" | "loading";

const STYLES: Record<Status, { dot: string; ring: string; text: string; label: string }> = {
  online: { dot: "bg-success", ring: "bg-success", text: "text-success", label: "API online" },
  offline: { dot: "bg-danger", ring: "bg-danger", text: "text-danger", label: "API offline" },
  loading: { dot: "bg-warn", ring: "bg-warn", text: "text-warn", label: "Menghubungkan…" },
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
  const s = STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-line bg-panel/70 px-3 py-1.5 text-[11px] font-medium",
        compact && "px-2.5 py-1",
      )}
    >
      <span className="relative flex h-2 w-2">
        {status === "online" && (
          <span className={cn("absolute inline-flex h-full w-full rounded-full opacity-60 animate-pulse-ring", s.ring)} />
        )}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", s.dot)} />
      </span>
      <span className={s.text}>{label ?? s.label}</span>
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
  const s = STYLES[status];
  return (
    <div className="rounded-xl2 border border-line bg-panel/60 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
          Status sistem
        </span>
        <span className="relative flex h-2 w-2">
          {status === "online" && (
            <span className={cn("absolute inline-flex h-full w-full rounded-full opacity-60 animate-pulse-ring", s.ring)} />
          )}
          <span className={cn("relative inline-flex h-2 w-2 rounded-full", s.dot)} />
        </span>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <Icon name={status === "online" ? "database" : "alert"} size={13} className={s.text} />
        <span className={cn("text-[13px] font-semibold", s.text)}>
          {status === "online"
            ? `${points?.toLocaleString("id-ID") ?? "—"} chunk terindeks`
            : status === "offline"
              ? "Backend tidak terjangkau"
              : "Menghubungkan…"}
        </span>
      </div>
      <p className="mt-1 truncate font-mono text-[10px] text-faint">{collection ?? "collection"}</p>
    </div>
  );
}
