import { CORPUS_DOCS, CORPUS_TOTALS, type CorpusDoc } from "@/data/content";
import { formatNumber } from "@/lib/format";
import { Icon, type IconName } from "@/components/Icon";

const ACCENTS: Record<CorpusDoc["accent"], { ring: string; text: string; chip: string }> = {
  legal: { ring: "text-warn", text: "text-warn", chip: "border-warn/30 bg-warn/10 text-warn" },
  technical: { ring: "text-accent", text: "text-accent", chip: "border-accent/30 bg-accent/10 text-accentSoft" },
  pdf: { ring: "text-success", text: "text-success", chip: "border-success/30 bg-success/10 text-success" },
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-shell/60 px-2.5 py-2">
      <p className="font-mono text-[14px] font-medium text-ink">{value}</p>
      <p className="text-[10px] uppercase tracking-[0.1em] text-faint">{label}</p>
    </div>
  );
}

function DocCard({ doc }: { doc: CorpusDoc }) {
  const accent = ACCENTS[doc.accent];
  const icon: IconName = doc.kind === "pdf" ? "file" : "library";
  return (
    <article className="group flex flex-col rounded-xl2 border border-line bg-panel/50 p-4 transition-colors hover:border-lineSoft">
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-xl border border-line bg-shell ${accent.ring}`}>
          <Icon name={icon} size={19} />
        </span>
        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${accent.chip}`}>
          {doc.language}
        </span>
      </div>

      <h3 className="mt-3 font-display text-[15px] font-semibold leading-snug text-ink">
        {doc.title}
      </h3>
      <p className="mt-0.5 font-mono text-[10.5px] text-faint">{doc.name}</p>
      <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-muted">{doc.description}</p>

      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <Stat label="Halaman" value={formatNumber(doc.pages)} />
        <Stat label="Chunk" value={formatNumber(doc.chunks)} />
        <Stat label="Token" value={`${(doc.tokens / 1000).toFixed(1)}k`} />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {doc.tags.map((t) => (
          <span
            key={t}
            className="rounded-md border border-line bg-shell px-1.5 py-0.5 text-[10px] text-muted"
          >
            {t.trim()}
          </span>
        ))}
      </div>

      <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-2.5 text-[10.5px] text-faint">
        <Icon name="shield" size={11} />
        {doc.license}
      </p>
    </article>
  );
}

export function LibraryPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
        Korpus terindeks
      </span>
      <h2 className="mt-1.5 font-display text-[24px] font-semibold tracking-tight text-ink">
        Tiga dokumen sumber
      </h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
        Semua jawaban hanya boleh berasal dari koleksi ini. Korpus sengaja campur bahasa —
        satu dokumen hukum Indonesia dan satu korpus teknis bahasa Inggris.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "Dokumen", value: formatNumber(CORPUS_TOTALS.docs), icon: "library" as const },
          { label: "Halaman", value: formatNumber(CORPUS_TOTALS.pages), icon: "file" as const },
          { label: "Chunk", value: formatNumber(CORPUS_TOTALS.chunks), icon: "layers" as const },
          { label: "Token", value: `${(CORPUS_TOTALS.tokens / 1000).toFixed(0)}k`, icon: "database" as const },
        ].map((s) => (
          <div key={s.label} className="rounded-xl2 border border-line bg-panel/50 p-3.5">
            <Icon name={s.icon} size={15} className="text-accent" />
            <p className="mt-2 font-display text-[22px] font-semibold tracking-tight text-ink">
              {s.value}
            </p>
            <p className="text-[10.5px] uppercase tracking-[0.1em] text-faint">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {CORPUS_DOCS.map((doc) => (
          <DocCard key={doc.id} doc={doc} />
        ))}
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl2 border border-line bg-panel/40 p-3.5">
        <Icon name="globe" size={15} className="mt-0.5 shrink-0 text-faint" />
        <p className="text-[11.5px] leading-relaxed text-muted">
          <span className="font-medium text-soft">Atribusi.</span> UU No. 27/2022 adalah
          peraturan perundang-undangan yang tidak dilindungi hak cipta (UU No. 28/2014 Pasal
          42). Artikel Wikipedia berlisensi CC BY-SA 4.0 dengan daftar URL tertanam di header
          file korpus. Qdrant (Apache-2.0), BGE-M3 &amp; bge-reranker (MIT), FastAPI (MIT).
        </p>
      </div>
    </div>
  );
}
