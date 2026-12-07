import { METRICS, PIPELINE_STEPS, STACK, TEAM } from "@/data/content";
import { Icon } from "@/components/Icon";
import { PulseLine } from "@/components/PulseLine";

const STATUS_STYLES = {
  pass: { chip: "border-white bg-white text-black", label: "Tercapai" },
  partial: { chip: "border-white/40 text-white", label: "Sebagian" },
  fail: { chip: "border-white/15 text-white/40", label: "Belum" },
} as const;

export function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <section className="relative overflow-hidden border border-white/15 p-6 sm:p-10">
        <div className="u-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 border border-white/20 px-3 py-1.5 text-[9px] uppercase tracking-[0.24em] text-white/50">
            <span className="h-1 w-1 rotate-45 bg-white" />
            Grounding yang bisa dibuktikan
          </span>
          <h2 className="mt-5 max-w-3xl font-display text-[clamp(30px,6vw,60px)] uppercase leading-[0.92] tracking-[-0.005em] text-white">
            Bukan LLM yang pintar —{" "}
            <span className="bg-white px-2 text-black">jawaban yang bisa diverifikasi.</span>
          </h2>
          <p className="mt-5 max-w-2xl text-[12px] leading-[1.85] text-white/55">
            Zenos menjawab <span className="text-white">hanya</span> dari korpus yang diberikan.
            Setiap kalimat deklaratif membawa sitasi{" "}
            <code className="bg-white/10 px-1.5 py-0.5 font-mono text-[10.5px] text-white">
              [Source: dokumen, Pg N]
            </code>{" "}
            yang divalidasi terhadap metadata chunk yang benar-benar dikirim ke model. Kalau
            buktinya tidak ada di konteks, sistem menolak menjawab.
          </p>
          <PulseLine className="mt-7 h-7 w-full text-white/20" />
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <span className="h-1 w-1 rotate-45 bg-white" />
          <h3 className="text-[9px] uppercase tracking-[0.26em] text-white/70">
            Alur satu permintaan
          </h3>
        </div>
        <div>
          {PIPELINE_STEPS.map((step) => (
            <div
              key={step.key}
              className="group grid grid-cols-[auto_1fr] gap-4 border-b border-white/10 py-4 sm:grid-cols-[80px_1fr] sm:gap-6"
            >
              <span className="font-display text-[26px] uppercase leading-none text-white/25 transition-colors group-hover:text-white sm:text-[32px]">
                {step.index}
              </span>
              <div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h4 className="font-display text-[16px] uppercase tracking-[0.02em] text-white">
                    {step.title}
                  </h4>
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-white/40">
                    {step.summary}
                  </span>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-[1.85] text-white/50">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <span className="h-1 w-1 rotate-45 bg-white" />
          <h3 className="text-[9px] uppercase tracking-[0.26em] text-white/70">
            Target vs capaian
          </h3>
          <span className="ml-auto text-[8px] uppercase tracking-[0.2em] text-white/25">
            terukur, bukan perkiraan
          </span>
        </div>
        <div className="mt-3 overflow-x-auto border border-white/10">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/10 text-[8.5px] uppercase tracking-[0.2em] text-white/40">
                <th className="px-3 py-2.5 font-medium">Metrik</th>
                <th className="px-3 py-2.5 font-medium">Target</th>
                <th className="px-3 py-2.5 font-medium">Hasil</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {METRICS.map((m) => {
                const s = STATUS_STYLES[m.status];
                return (
                  <tr key={m.metric} className="border-b border-white/10 align-top last:border-0">
                    <td className="px-3 py-3">
                      <p className="text-[11.5px] font-medium text-white">{m.metric}</p>
                      <p className="mt-1 text-[10px] leading-relaxed text-white/40">{m.note}</p>
                    </td>
                    <td className="px-3 py-3 font-mono text-[10.5px] text-white/50">{m.target}</td>
                    <td className="px-3 py-3 font-mono text-[10.5px] text-white/80">{m.achieved}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex border px-2 py-0.5 text-[8.5px] uppercase tracking-[0.14em] ${s.chip}`}
                      >
                        {s.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 grid gap-8 md:grid-cols-2">
        <div>
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <span className="h-1 w-1 rotate-45 bg-white" />
            <h3 className="text-[9px] uppercase tracking-[0.26em] text-white/70">Stack</h3>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-px bg-white/10">
            {STACK.map((s) => (
              <div key={s.label} className="bg-black px-3 py-2.5">
                <dt className="text-[8px] uppercase tracking-[0.18em] text-white/35">{s.label}</dt>
                <dd className="mt-1 text-[11px] text-white/75">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <span className="h-1 w-1 rotate-45 bg-white" />
            <h3 className="text-[9px] uppercase tracking-[0.26em] text-white/70">Tim</h3>
          </div>
          <ul className="mt-3 border-t border-white/10">
            {TEAM.map((t) => (
              <li
                key={t.nim}
                className="flex items-center justify-between border-b border-white/10 py-2.5"
              >
                <span className="flex items-center gap-2 text-[11px] text-white/75">
                  <Icon name="about" size={12} className="text-white/30" />
                  {t.name}
                </span>
                <span className="font-mono text-[9px] uppercase text-white/35">{t.nim}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[10px] leading-[1.8] text-white/35">
            Final project — Hybrid RAG menggunakan BGE-M3 dan Qdrant untuk tanya jawab dokumen
            berbahasa Indonesia dengan grounded citation.
          </p>
        </div>
      </section>
    </div>
  );
}
