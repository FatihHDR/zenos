import { useEffect, useMemo, useState } from "react";
import type { Source } from "@/types";
import { docKind, docLabel } from "@/lib/citations";
import { cn, formatScore } from "@/lib/format";
import { Icon } from "./Icon";
import { ScoreBar } from "./ScoreBar";

export function SourceDrawer({
  open,
  sources,
  activeChunkId,
  onSelect,
  onClose,
}: {
  open: boolean;
  sources: Source[];
  activeChunkId: string | null;
  onSelect: (chunkId: string) => void;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const active = useMemo(
    () => sources.find((s) => s.chunk_id === activeChunkId) ?? sources[0] ?? null,
    [sources, activeChunkId],
  );

  const maxScore = useMemo(() => Math.max(...sources.map((s) => s.score), 0), [sources]);
  const maxOrig = useMemo(
    () => Math.max(...sources.map((s) => s.original_score ?? 0), 0),
    [sources],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(active.text);
      setCopied(true);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 transition-opacity duration-300",
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
      )}
      aria-hidden={!open}
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        role="presentation"
      />
      <aside
        className={cn(
          "absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line bg-shell shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
        role="dialog"
        aria-label="Detail sumber"
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <Icon name="layers" size={16} className="text-accent" />
            <h2 className="font-display text-sm font-semibold tracking-wide text-ink">
              Sumber konteks
            </h2>
            <span className="rounded-full border border-line bg-panel px-2 py-0.5 font-mono text-[10px] text-muted">
              {sources.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition-colors hover:border-lineSoft hover:bg-panel hover:text-ink"
            aria-label="Tutup"
          >
            <Icon name="close" size={15} />
          </button>
        </header>

        {sources.length === 0 ? (
          <div className="grid flex-1 place-items-center px-6 text-center text-sm text-muted">
            Belum ada sumber untuk ditampilkan.
          </div>
        ) : (
          <>
            <div className="flex gap-1.5 overflow-x-auto border-b border-line px-4 py-3 [scrollbar-width:thin]">
              {sources.map((s, i) => {
                const isActive = active?.chunk_id === s.chunk_id;
                return (
                  <button
                    key={s.chunk_id}
                    type="button"
                    onClick={() => onSelect(s.chunk_id)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                      isActive
                        ? "border-accent/50 bg-accent/15 text-accentSoft"
                        : "border-line bg-panel/60 text-muted hover:border-lineSoft hover:text-soft",
                    )}
                  >
                    <span className="font-mono text-[10px] opacity-70">{i + 1}</span>
                    {docLabel(s.source_name)}
                    <span className="text-faint">· {s.page_number ?? 1}</span>
                  </button>
                );
              })}
            </div>

            {active && (
              <div className="flex-1 overflow-y-auto px-5 py-4 [scrollbar-width:thin]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-panel text-accent">
                      <Icon name={docKind(active.source_name) === "pdf" ? "file" : "library"} size={17} />
                    </span>
                    <div>
                      <p className="font-display text-[13px] font-semibold text-ink">
                        {docLabel(active.source_name)}
                      </p>
                      <p className="text-[11px] text-muted">
                        Halaman {active.page_number ?? 1}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={copy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-[11px] font-medium text-muted transition-colors hover:text-ink"
                  >
                    <Icon name={copied ? "check" : "copy"} size={12} className={copied ? "text-success" : ""} />
                    {copied ? "Tersalin" : "Salin"}
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-line bg-panel/50 p-3">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-faint">Skor rerank</p>
                    <p className="mt-1 font-mono text-lg text-ink">{formatScore(active.score)}</p>
                    <div className="mt-2">
                      <ScoreBar value={active.score} max={maxScore} />
                    </div>
                  </div>
                  <div className="rounded-xl border border-line bg-panel/50 p-3">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-faint">Skor RRF asal</p>
                    <p className="mt-1 font-mono text-lg text-soft">
                      {formatScore(active.original_score)}
                    </p>
                    <div className="mt-2">
                      <ScoreBar value={active.original_score ?? 0} max={maxOrig} tone="muted" />
                    </div>
                  </div>
                </div>

                <p className="mt-4 break-all font-mono text-[10px] text-faint">
                  {active.chunk_id}
                </p>

                <div className="mt-4 rounded-xl border border-line bg-panel/40 p-4">
                  <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-soft">
                    {active.text}
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
