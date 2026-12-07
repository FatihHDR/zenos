import { useMemo, useState } from "react";
import type { SearchHit } from "@/types";
import { search } from "@/lib/api";
import { docKind, docLabel } from "@/lib/citations";
import { cn, formatScore } from "@/lib/format";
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
    <article className="group animate-fade-up border-b border-white/10 py-5">
      <div className="flex items-start gap-4">
        <span className="font-display text-[30px] leading-none text-white/25 transition-colors group-hover:text-white">
          {String(rank).padStart(2, "0")}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-white">
              <Icon
                name={docKind(hit.source_name) === "pdf" ? "file" : "library"}
                size={12}
                className="text-white/40"
              />
              {docLabel(hit.source_name)}
            </span>
            <span className="border border-white/15 px-1.5 py-0.5 font-mono text-[9px] uppercase text-white/50">
              Pg {hit.page_number ?? 1}
            </span>
            <span className="font-mono text-[9px] text-white/25">{hit.chunk_id}</span>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[9px] uppercase tracking-[0.18em] text-white/35">
                <span>Rerank</span>
                <span className="font-mono text-white/70">{formatScore(hit.score)}</span>
              </div>
              <ScoreBar value={hit.score} max={maxScore} />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[9px] uppercase tracking-[0.18em] text-white/35">
                <span>RRF asal</span>
                <span className="font-mono text-white/50">{formatScore(hit.original_score)}</span>
              </div>
              <ScoreBar value={hit.original_score ?? 0} max={maxOrig} tone="muted" />
            </div>
          </div>

          <p
            className={cn(
              "mt-3 whitespace-pre-wrap text-[12.5px] leading-[1.8] text-white/60",
              !expanded && "line-clamp-3",
            )}
          >
            {hit.text}
          </p>

          <div className="mt-3 flex items-center gap-5">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="u-link text-[9.5px] font-medium uppercase tracking-[0.18em] text-white/70 hover:text-white"
            >
              {expanded ? "Sembunyikan" : "Tampilkan penuh"}
            </button>
            <button
              type="button"
              onClick={copy}
              className="inline-flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.18em] text-white/40 transition-colors hover:text-white"
            >
              <Icon name={copied ? "check" : "copy"} size={11} />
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
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <span className="text-[9px] uppercase tracking-[0.3em] text-white/35">
          Eksplorasi retrieval
        </span>
        <h2 className="mt-3 font-display text-[clamp(30px,6vw,56px)] uppercase leading-[0.92] tracking-[-0.005em] text-white">
          Telusuri <span className="u-outline-text">25 kandidat</span>
        </h2>
        <p className="mt-3 max-w-xl text-[12px] leading-[1.85] text-white/50">
          Lihat langsung chunk mana yang lolos hybrid search dan bagaimana reranker
          menyusun ulang peringkatnya.
        </p>
      </div>

      <div className="mt-6 border-y border-white/10 py-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-3 border-b border-white/20 py-1 sm:border-0 sm:py-0">
            <Icon name="search" size={16} className="text-white/40" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void run(query);
              }}
              placeholder="Kata kunci atau pertanyaan…"
              className="w-full bg-transparent py-2 text-[15px] text-white outline-none placeholder:text-white/25"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center border border-white/15">
              <span className="px-2 text-[9px] uppercase tracking-[0.18em] text-white/35">Top</span>
              <button
                type="button"
                onClick={() => setTopK((k) => Math.max(1, k - 1))}
                className="grid h-8 w-8 place-items-center text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Kurangi"
              >
                –
              </button>
              <span className="w-8 text-center font-mono text-[13px] text-white">{topK}</span>
              <button
                type="button"
                onClick={() => setTopK((k) => Math.min(20, k + 1))}
                className="grid h-8 w-8 place-items-center text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Tambah"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={() => void run(query)}
              disabled={!query.trim() || loading}
              className="inline-flex items-center gap-2 bg-white px-4 py-2.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-black transition-opacity hover:opacity-90 disabled:opacity-30"
            >
              Cari
              <Icon name="arrow-right" size={13} />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 border border-danger/40 px-3.5 py-3 text-[12.5px] text-danger">
          <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-5">
        {loading && (
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-[9.5px] uppercase tracking-[0.2em] text-white/50">
              <span className="h-1.5 w-1.5 animate-blink bg-white" />
              Menjalankan hybrid search + reranking…
            </p>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse border-b border-white/10 bg-white/[0.02]"
                style={{ animationDelay: `${i * 120}ms` }}
              />
            ))}
          </div>
        )}

        {!loading && results === null && (
          <div className="border border-dashed border-white/15 px-5 py-12 text-center">
            <Icon name="search" size={20} className="mx-auto text-white/30" />
            <p className="mt-3 text-[10px] uppercase tracking-[0.22em] text-white/60">
              Belum ada pencarian
            </p>
            <p className="mt-1.5 text-[11px] text-white/35">
              Coba salah satu contoh di bawah untuk melihat hasil retrieval.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {EXAMPLE_QUESTIONS.slice(0, 4).map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => {
                    setQuery(q.query);
                    void run(q.query);
                  }}
                  className="border border-white/15 px-2.5 py-1.5 text-[9.5px] uppercase tracking-[0.12em] text-white/50 transition-colors hover:bg-white hover:text-black"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {!loading && results !== null && (
          <>
            <div className="mb-1 flex items-center justify-between border-b border-white/10 pb-2">
              <p className="text-[9.5px] uppercase tracking-[0.2em] text-white/40">
                <span className="font-mono text-white">{results.length}</span> hasil · “{searchedQuery}”
              </p>
              <span className="font-mono text-[9px] uppercase text-white/30">top-{topK}</span>
            </div>
            {results.length === 0 ? (
              <div className="border border-white/10 px-5 py-10 text-center text-[11px] uppercase tracking-[0.18em] text-white/40">
                Tidak ada chunk yang cocok. Coba kata kunci lain.
              </div>
            ) : (
              <div>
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
