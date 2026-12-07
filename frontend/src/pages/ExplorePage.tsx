import { useMemo, useState } from "react";
import type { SearchHit } from "@/types";
import { search } from "@/lib/api";
import { docKind, docLabel } from "@/lib/citations";
import { formatScore } from "@/lib/format";
import { EXAMPLE_QUESTIONS } from "@/data/content";
import { Icon } from "@/components/Icon";
import { ScoreBar } from "@/components/ScoreBar";

function ResultCard({
  hit,
  rank,
  maxScore,
  maxOrig,
}: {
  hit: SearchHit;
  rank: number;
  maxScore: number;
  maxOrig: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hit.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  return (
    <article className="animate-fade-up rounded-xl2 border border-line bg-panel/50 p-4 transition-colors hover:border-lineSoft">
      <div className="flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-shell font-mono text-[12px] text-accent">
          {rank}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
              <Icon name={docKind(hit.source_name) === "pdf" ? "file" : "library"} size={13} className="text-faint" />
              {docLabel(hit.source_name)}
            </span>
            <span className="rounded-md border border-line bg-shell px-1.5 py-0.5 text-[10px] text-muted">
              Pg {hit.page_number ?? 1}
            </span>
            <span className="font-mono text-[10px] text-faint">{hit.chunk_id}</span>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-faint">
                <span>Rerank</span>
                <span className="font-mono text-accentSoft">{formatScore(hit.score)}</span>
              </div>
              <ScoreBar value={hit.score} max={maxScore} />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-faint">
                <span>RRF asal</span>
                <span className="font-mono text-muted">{formatScore(hit.original_score)}</span>
              </div>
              <ScoreBar value={hit.original_score ?? 0} max={maxOrig} tone="muted" />
            </div>
          </div>

          <p
            className={`mt-3 whitespace-pre-wrap text-[13px] leading-relaxed text-soft ${
              expanded ? "" : "line-clamp-3"
            }`}
          >
            {hit.text}
          </p>

          <div className="mt-2.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-[11px] font-medium text-accent hover:text-accentSoft"
            >
              {expanded ? "Sembunyikan" : "Tampilkan penuh"}
            </button>
            <button
              type="button"
              onClick={copy}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-ink"
            >
              <Icon name={copied ? "check" : "copy"} size={11} className={copied ? "text-success" : ""} />
              {copied ? "Tersalin" : "Salin"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ExplorePage({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [topK, setTopK] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchHit[] | null>(null);
  const [searchedQuery, setSearchedQuery] = useState("");

  const maxScore = useMemo(
    () => Math.max(...(results ?? []).map((r) => r.score), 0),
    [results],
  );
  const maxOrig = useMemo(
    () => Math.max(...(results ?? []).map((r) => r.original_score ?? 0), 0),
    [results],
  );

  const run = async (q: string) => {
    const value = q.trim();
    if (!value || loading) return;
    setLoading(true);
    setError(null);
    setSearchedQuery(value);
    try {
      const res = await search(value, topK);
      setResults(res.results);
    } catch (err) {
      setError((err as Error).message);
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
            Eksplorasi retrieval
          </span>
          <h2 className="mt-1.5 font-display text-[24px] font-semibold tracking-tight text-ink">
            Telusuri 25 kandidat RRF
          </h2>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted">
            Lihat langsung chunk mana yang lolos hybrid search dan bagaimana reranker
            menyusun ulang peringkatnya.
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-xl2 border border-line bg-panel/60 p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-shell px-3">
            <Icon name="search" size={16} className="text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void run(query);
              }}
              placeholder="Kata kunci atau pertanyaan…"
              className="w-full bg-transparent py-2.5 text-[14px] text-ink outline-none placeholder:text-faint"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-line bg-shell px-2 py-1.5">
              <span className="text-[10px] uppercase tracking-[0.12em] text-faint">top</span>
              <button
                type="button"
                onClick={() => setTopK((k) => Math.max(1, k - 1))}
                className="grid h-6 w-6 place-items-center rounded-md text-muted hover:bg-panel hover:text-ink"
                aria-label="Kurangi"
              >
                –
              </button>
              <span className="w-6 text-center font-mono text-[13px] text-ink">{topK}</span>
              <button
                type="button"
                onClick={() => setTopK((k) => Math.min(20, k + 1))}
                className="grid h-6 w-6 place-items-center rounded-md text-muted hover:bg-panel hover:text-ink"
                aria-label="Tambah"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={() => void run(query)}
              disabled={!query.trim() || loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent to-accentSoft px-4 py-2.5 text-[13px] font-semibold text-void transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Icon name="search" size={14} />
              Cari
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[13px] text-danger">
          <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-5">
        {loading && (
          <div className="space-y-3">
            <p className="flex items-center gap-2 text-[12px] text-muted">
              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-accent" />
              Menjalankan hybrid search + reranking… (reranker lokal bisa memakan puluhan detik)
            </p>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl2 border border-line bg-panel/40"
                style={{ animationDelay: `${i * 120}ms` }}
              />
            ))}
          </div>
        )}

        {!loading && results === null && (
          <div className="rounded-xl2 border border-dashed border-line bg-panel/30 px-5 py-10 text-center">
            <Icon name="search" size={22} className="mx-auto text-faint" />
            <p className="mt-3 text-[13.5px] text-soft">Belum ada pencarian.</p>
            <p className="mt-1 text-[12px] text-faint">
              Coba salah satu contoh di bawah untuk melihat hasil retrieval.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {EXAMPLE_QUESTIONS.slice(0, 4).map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => {
                    setQuery(q.query);
                    void run(q.query);
                  }}
                  className="rounded-lg border border-line bg-panel/60 px-2.5 py-1.5 text-[11.5px] text-muted transition-colors hover:border-accent/40 hover:text-ink"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {!loading && results !== null && (
          <>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[12px] text-muted">
                <span className="font-mono text-accentSoft">{results.length}</span> hasil untuk{" "}
                <span className="text-soft">“{searchedQuery}”</span>
              </p>
              <span className="font-mono text-[10px] text-faint">top-{topK}</span>
            </div>
            {results.length === 0 ? (
              <div className="rounded-xl2 border border-line bg-panel/30 px-5 py-10 text-center text-[13px] text-muted">
                Tidak ada chunk yang cocok. Coba kata kunci lain.
              </div>
            ) : (
              <div className="space-y-3">
                {results.map((hit, i) => (
                  <ResultCard
                    key={hit.chunk_id}
                    hit={hit}
                    rank={i + 1}
                    maxScore={maxScore}
                    maxOrig={maxOrig}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
