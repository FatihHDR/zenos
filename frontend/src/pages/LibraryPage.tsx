import { CORPUS_DOCS, CORPUS_TOTALS, type CorpusDoc } from "@/data/content";
import { formatNumber } from "@/lib/format";
import { Icon, type IconName } from "@/components/Icon";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-2.5 py-2">
      <p className="font-display text-[17px] leading-none text-white">{value}</p>
      <p className="mt-1 text-[8px] uppercase tracking-[0.16em] text-white/35">{label}</p>
    </div>
  );
}

function DocCard({ doc, index }: { doc: CorpusDoc; index: number }) {
  const icon: IconName = doc.kind === "pdf" ? "file" : "library";
  return (
    <article className="group flex flex-col bg-black p-5 transition-colors hover:bg-white/[0.03]">
      <div className="flex items-start justify-between gap-3">
        <span className="font-display text-[34px] leading-none text-white/25 transition-colors group-hover:text-white">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="border border-white/20 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.16em] text-white/60">
          {doc.language}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2 text-white/50">
        <Icon name={icon} size={13} />
        <span className="text-[8px] uppercase tracking-[0.2em]">{doc.kind}</span>
      </div>

      <h3 className="mt-2 font-display text-[17px] uppercase leading-tight tracking-[0.01em] text-white">
        {doc.title}
      </h3>
      <p className="mt-1 break-all font-mono text-[9px] text-white/30">{doc.name}</p>
      <p className="mt-3 flex-1 text-[11px] leading-[1.8] text-white/50">{doc.description}</p>

      <div className="mt-4 grid grid-cols-3 divide-x divide-white/10 border-y border-white/10">
        <Stat label="Halaman" value={formatNumber(doc.pages)} />
        <Stat label="Chunk" value={formatNumber(doc.chunks)} />
        <Stat label="Token" value={`${(doc.tokens / 1000).toFixed(1)}k`} />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {doc.tags.map((t) => (
          <span
            key={t}
            className="border border-white/15 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.1em] text-white/45"
          >
            {t.trim()}
          </span>
        ))}
      </div>

      <p className="mt-4 flex items-center gap-1.5 border-t border-white/10 pt-3 text-[8.5px] uppercase tracking-[0.12em] text-white/30">
        <Icon name="shield" size={10} />
        {doc.license}
      </p>
    </article>
  );
}

export function LibraryPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <span className="text-[9px] uppercase tracking-[0.3em] text-white/35">Korpus terindeks</span>
      <h2 className="mt-3 font-display text-[clamp(30px,6vw,56px)] uppercase leading-[0.92] tracking-[-0.005em] text-white">
        Tiga dokumen sumber
      </h2>
      <p className="mt-3 max-w-2xl text-[12px] leading-[1.85] text-white/50">
        Semua jawaban hanya boleh berasal dari koleksi ini. Korpus sengaja campur bahasa —
        satu dokumen hukum Indonesia dan satu korpus teknis bahasa Inggris.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-px border border-white/10 bg-white/10 sm:grid-cols-4">
        {[
          { label: "Dokumen", value: formatNumber(CORPUS_TOTALS.docs) },
          { label: "Halaman", value: formatNumber(CORPUS_TOTALS.pages) },
          { label: "Chunk", value: formatNumber(CORPUS_TOTALS.chunks) },
          { label: "Token", value: `${(CORPUS_TOTALS.tokens / 1000).toFixed(0)}k` },
        ].map((s) => (
          <div key={s.label} className="bg-black p-4">
            <p className="font-display text-[clamp(22px,4vw,32px)] uppercase leading-none text-white">
              {s.value}
            </p>
            <p className="mt-2 text-[8.5px] uppercase tracking-[0.2em] text-white/35">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-px border border-white/10 bg-white/10 md:grid-cols-3">
        {CORPUS_DOCS.map((doc, i) => (
          <DocCard key={doc.id} doc={doc} index={i} />
        ))}
      </div>

      <div className="mt-6 flex items-start gap-3 border border-white/10 bg-white/[0.02] p-4">
        <Icon name="globe" size={14} className="mt-0.5 shrink-0 text-white/35" />
        <p className="text-[10.5px] leading-[1.85] text-white/45">
          <span className="font-medium text-white/70">Atribusi.</span> UU No. 27/2022 adalah
          peraturan perundang-undangan yang tidak dilindungi hak cipta (UU No. 28/2014 Pasal
          42). Artikel Wikipedia berlisensi CC BY-SA 4.0 dengan daftar URL tertanam di header
          file korpus. Qdrant (Apache-2.0), BGE-M3 &amp; bge-reranker (MIT), FastAPI (MIT).
        </p>
      </div>
    </div>
  );
}
