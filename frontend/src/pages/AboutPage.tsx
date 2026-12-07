import { METRICS, PIPELINE_STEPS, STACK, TEAM } from "@/data/content";
import { Icon } from "@/components/Icon";

const STATUS_STYLES = {
  pass: { chip: "border-success/30 bg-success/10 text-success", label: "Tercapai" },
  partial: { chip: "border-warn/30 bg-warn/10 text-warn", label: "Sebagian" },
  fail: { chip: "border-danger/30 bg-danger/10 text-danger", label: "Belum" },
} as const;

export function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <section className="relative overflow-hidden rounded-xl2 border border-line bg-panel/40 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-success/10 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-shell/60 px-3 py-1.5 text-[11px] font-medium text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Grounding yang bisa dibuktikan
          </span>
          <h2 className="mt-4 max-w-2xl font-display text-[27px] font-semibold leading-[1.12] tracking-tight text-ink sm:text-[34px]">
            Bukan LLM yang pintar —{" "}
            <span className="bg-gradient-to-r from-accentSoft to-success bg-clip-text text-transparent">
              jawaban yang bisa diverifikasi.
            </span>
          </h2>
          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">
            Zenos menjawab <span className="text-soft">hanya</span> dari korpus yang diberikan.
            Setiap kalimat deklaratif membawa sitasi{" "}
            <code className="rounded bg-void/60 px-1.5 py-0.5 font-mono text-[11.5px] text-accentSoft">
              [Source: dokumen, Pg N]
            </code>{" "}
            yang divalidasi terhadap metadata chunk yang benar-benar dikirim ke model. Kalau
            buktinya tidak ada di konteks, sistem menolak menjawab.
          </p>
        </div>
      </section>

      <section className="mt-6">
        <div className="flex items-center gap-2">
          <Icon name="layers" size={15} className="text-accent" />
          <h3 className="font-display text-[15px] font-semibold text-ink">Alur satu permintaan</h3>
        </div>
        <div className="mt-3 space-y-2">
          {PIPELINE_STEPS.map((step) => (
            <div
              key={step.key}
              className="flex gap-4 rounded-xl2 border border-line bg-panel/40 p-4 transition-colors hover:border-lineSoft"
            >
              <div className="flex flex-col items-center">
                <span className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-shell font-mono text-[11px] text-accent">
                  {step.index}
                </span>
                <span className="mt-1 w-px flex-1 bg-line" />
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h4 className="font-display text-[14px] font-semibold text-ink">{step.title}</h4>
                  <span className="text-[11.5px] text-muted">{step.summary}</span>
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <div className="flex items-center gap-2">
          <Icon name="target" size={15} className="text-accent" />
          <h3 className="font-display text-[15px] font-semibold text-ink">Target vs capaian</h3>
          <span className="rounded-md border border-line bg-panel px-1.5 py-0.5 text-[10px] text-faint">
            terukur, bukan perkiraan
          </span>
        </div>
        <div className="mt-3 overflow-hidden rounded-xl2 border border-line">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-panel/70 text-[10px] uppercase tracking-[0.12em] text-faint">
                <th className="px-3.5 py-2.5 font-semibold">Metrik</th>
                <th className="px-3.5 py-2.5 font-semibold">Target</th>
                <th className="px-3.5 py-2.5 font-semibold">Hasil</th>
                <th className="px-3.5 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {METRICS.map((m) => {
                const s = STATUS_STYLES[m.status];
                return (
                  <tr key={m.metric} className="border-t border-line bg-panel/30">
                    <td className="px-3.5 py-3 align-top">
                      <p className="text-[12.5px] font-medium text-ink">{m.metric}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-faint">{m.note}</p>
                    </td>
                    <td className="px-3.5 py-3 align-top font-mono text-[12px] text-muted">{m.target}</td>
                    <td className="px-3.5 py-3 align-top font-mono text-[12px] text-soft">{m.achieved}</td>
                    <td className="px-3.5 py-3 align-top">
                      <span className={`inline-flex rounded-md border px-2 py-0.5 text-[10.5px] font-medium ${s.chip}`}>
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

      <section className="mt-6 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl2 border border-line bg-panel/40 p-4">
          <div className="flex items-center gap-2">
            <Icon name="system" size={15} className="text-accent" />
            <h3 className="font-display text-[14px] font-semibold text-ink">Stack</h3>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {STACK.map((s) => (
              <div key={s.label} className="rounded-lg border border-line bg-shell/60 px-2.5 py-2">
                <p className="text-[10px] uppercase tracking-[0.1em] text-faint">{s.label}</p>
                <p className="mt-0.5 text-[12px] font-medium text-soft">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl2 border border-line bg-panel/40 p-4">
          <div className="flex items-center gap-2">
            <Icon name="about" size={15} className="text-accent" />
            <h3 className="font-display text-[14px] font-semibold text-ink">Tim</h3>
          </div>
          <ul className="mt-3 space-y-2">
            {TEAM.map((t) => (
              <li key={t.nim} className="flex items-center justify-between rounded-lg border border-line bg-shell/60 px-3 py-2">
                <span className="text-[12.5px] font-medium text-soft">{t.name}</span>
                <span className="font-mono text-[11px] text-faint">{t.nim}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-faint">
            Final project — Hybrid RAG menggunakan BGE-M3 dan Qdrant untuk tanya jawab dokumen
            berbahasa Indonesia dengan grounded citation.
          </p>
        </div>
      </section>
    </div>
  );
}
