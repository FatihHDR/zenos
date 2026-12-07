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
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
        role="presentation"
      />
      <aside
        className={cn(
          "absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-white/15 bg-black transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
        role="dialog"
        aria-label="Detail sumber"
      >
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="h-1.5 w-1.5 rotate-45 bg-white" />
            <h2 className="text-[10px] uppercase tracking-[0.26em] text-white/70">
              Sumber konteks
            </h2>
            <span className="border border-white/15 px-1.5 py-0.5 font-mono text-[9px] text-white/50">
              {sources.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center border border-white/15 text-white/50 transition-colors hover:bg-white hover:text-black"
            aria-label="Tutup"
          >
            <Icon name="close" size={14} />
          </button>
        </header>

        {sources.length === 0 ? (
          <div className="grid flex-1 place-items-center px-6 text-center text-[11px] uppercase tracking-[0.18em] text-white/35">
            Belum ada sumber untuk ditampilkan.
          </div>
        ) : (
          <>
            <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-3">
              {sources.map((s, i) => {
                const isActive = active?.chunk_id === s.chunk_id;
                return (
                  <button
                    key={s.chunk_id}
                    type="button"
                    onClick={() => onSelect(s.chunk_id)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 border px-2.5 py-1.5 text-[9px] uppercase tracking-[0.1em] transition-colors",
                      isActive
                        ? "border-white bg-white text-black"
                        : "border-white/15 text-white/50 hover:border-white/40 hover:text-white",
                    )}
                  >
                    <span className="font-mono opacity-60">{String(i + 1).padStart(2, "0")}</span>
                    {docLabel(s.source_name)}
                    <span className="opacity-60">· {s.page_number ?? 1}</span>
                  </button>
                );
              })}
            </div>

            {active && (
              <div className="flex-1 overflow-y-auto px-5 py-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center border border-white/15 text-white/70">
                      <Icon
                        name={docKind(active.source_name) === "pdf" ? "file" : "library"}
                        size={16}
                      />
                    </span>
                    <div>
                      <p className="font-display text-[15px] uppercase leading-none tracking-[0.02em] text-white">
                        {docLabel(active.source_name)}
                      </p>
                      <p className="mt-1.5 text-[9px] uppercase tracking-[0.18em] text-white/40">
                        Halaman {active.page_number ?? 1}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={copy}
                    className="inline-flex items-center gap-1.5 border border-white/20 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.16em] text-white/60 transition-colors hover:bg-white hover:text-black"
                  >
                    <Icon name={copied ? "check" : "copy"} size={11} />
                    {copied ? "Tersalin" : "Salin"}
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-2 border border-white/10">
                  <div className="border-r border-white/10 p-3">
                    <p className="text-[8.5px] uppercase tracking-[0.2em] text-white/35">Skor rerank</p>
                    <p className="mt-1.5 font-display text-[24px] leading-none text-white">
                      {formatScore(active.score)}
                    </p>
                    <div className="mt-2.5">
                      <ScoreBar value={active.score} max={maxScore} />
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-[8.5px] uppercase tracking-[0.2em] text-white/35">Skor RRF asal</p>
                    <p className="mt-1.5 font-display text-[24px] leading-none text-white/70">
                      {formatScore(active.original_score)}
                    </p>
                    <div className="mt-2.5">
                      <ScoreBar value={active.original_score ?? 0} max={maxOrig} tone="muted" />
                    </div>
                  </div>
                </div>

                <p className="mt-4 break-all font-mono text-[9px] text-white/25">{active.chunk_id}</p>

                <div className="mt-4 border border-white/10 bg-white/[0.03] p-4">
                  <p className="whitespace-pre-wrap text-[12.5px] leading-[1.8] text-white/75">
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
