import { clamp } from "@/lib/format";

export function ScoreBar({
  value,
  max,
  tone = "accent",
  label,
}: {
  value: number;
  max: number;
  tone?: "accent" | "muted";
  label?: string;
}) {
  const ratio = max > 0 ? clamp(value / max, 0, 1) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-lineSoft">
        <div
          className={
            tone === "accent"
              ? "h-full rounded-full bg-gradient-to-r from-accent to-success"
              : "h-full rounded-full bg-faint"
          }
          style={{ width: `${Math.max(ratio * 100, 3)}%` }}
        />
      </div>
      {label && <span className="font-mono text-[10px] text-muted">{label}</span>}
    </div>
  );
}
