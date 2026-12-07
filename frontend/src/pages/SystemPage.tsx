import type { ReactNode } from "react";
import { useHealth, useInfo } from "@/hooks/useApi";
import { formatNumber } from "@/lib/format";
import { Icon, type IconName } from "@/components/Icon";
import { StatusPill, type Status } from "@/components/StatusPill";

function Card({
  icon,
  label,
  value,
  sub,
  tone = "accent",
}: {
  icon: IconName;
  label: string;
  value: string;
  sub?: string;
  tone?: "accent" | "success" | "warn";
}) {
  const toneClass =
    tone === "success" ? "text-white" : tone === "warn" ? "text-white/50" : "text-white/75";
  return (
    <div className="bg-black p-4">
      <div className="flex items-center gap-2">
        <Icon name={icon} size={14} className={toneClass} />
        <span className="text-[8.5px] uppercase tracking-[0.24em] text-white/40">{label}</span>
      </div>
      <p className="mt-3 break-words font-display text-[19px] uppercase leading-[1.05] tracking-[0.01em] text-white">
        {value}
      </p>
      {sub && (
        <p className="mt-1.5 break-all font-mono text-[9px] uppercase tracking-[0.08em] text-white/35">
          {sub}
        </p>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 py-2 last:border-0">
      <span className="text-[9px] uppercase tracking-[0.16em] text-white/40">{k}</span>
      <span className="truncate font-mono text-[11px] text-white/75">{v}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border border-white/10 p-4">
      <div className="mb-2 flex items-center gap-2 border-b border-white/10 pb-2.5">
        <span className="h-1 w-1 rotate-45 bg-white" />
        <h3 className="text-[9px] uppercase tracking-[0.24em] text-white/70">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export function SystemPage() {
  const { health, error: healthError, loading: healthLoading, refresh: refreshHealth } = useHealth(15000);
  const { info, error: infoError, loading: infoLoading, refresh: refreshInfo } = useInfo();

  const status: Status = healthLoading && !health
    ? "loading"
    : healthError || !health
      ? "offline"
      : "online";

  const refresh = () => {
    void refreshHealth();
    void refreshInfo();
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-[9px] uppercase tracking-[0.3em] text-white/35">Status sistem</span>
          <h2 className="mt-3 font-display text-[clamp(30px,6vw,56px)] uppercase leading-[0.92] tracking-[-0.005em] text-white">
            Konfigurasi &amp; kesehatan
          </h2>
          <p className="mt-3 max-w-xl text-[12px] leading-[1.85] text-white/50">
            Nilai live langsung dari endpoint{" "}
            <span className="font-mono text-white/75">/info</span> dan{" "}
            <span className="font-mono text-white/75">/health</span>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={status} />
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1.5 border border-white/20 px-3 py-2 text-[9px] font-medium uppercase tracking-[0.2em] text-white/60 transition-colors hover:bg-white hover:text-black"
          >
            <Icon
              name="refresh"
              size={12}
              className={healthLoading || infoLoading ? "animate-spin" : ""}
            />
            Segarkan
          </button>
        </div>
      </div>

      {status === "offline" && (
        <div className="mt-5 flex items-start gap-3 border border-white/30 p-4">
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center bg-white text-black">
            <Icon name="alert" size={13} />
          </span>
          <div className="text-[12px] leading-relaxed text-white/60">
            <p className="font-display text-[14px] uppercase tracking-[0.02em] text-white">
              Backend belum terjangkau
            </p>
            <p className="mt-1.5 text-white/50">
              Jalankan API lalu muat ulang:{" "}
              <code className="bg-white/10 px-1.5 py-0.5 font-mono text-[10.5px] text-white">
                python scripts/serve.py --port 8000
              </code>
            </p>
            {healthError && (
              <p className="mt-1.5 break-all text-[10px] text-white/30">{healthError}</p>
            )}
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          icon="database"
          label="Korpus"
          value={health ? `${formatNumber(health.points)}` : "—"}
          sub={health ? "chunk terindeks" : "tidak tersedia"}
          tone="success"
        />
        <Card
          icon="system"
          label="Generator"
          value={info?.model ?? "—"}
          sub={info ? info.provider : infoError ? "offline" : "memuat…"}
        />
        <Card
          icon="layers"
          label="Reranker"
          value={info?.reranker ?? "—"}
          sub={info ? `${info.candidates} → ${info.top_n} chunk` : "—"}
        />
        <Card
          icon="target"
          label="Collection"
          value={info?.collection ?? health?.collection ?? "—"}
          sub={health?.status ? `status: ${health.status}` : "—"}
          tone="warn"
        />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Section title="Konfigurasi aktif">
          <Row k="LLM provider" v={info?.provider ?? "—"} />
          <Row k="LLM model" v={info?.model ?? "—"} />
          <Row k="Reranker" v={info?.reranker ?? "—"} />
          <Row k="Kandidat hybrid" v={info ? String(info.candidates) : "—"} />
          <Row k="Chunk konteks" v={info ? String(info.top_n) : "—"} />
          <Row k="Collection" v={info?.collection ?? "—"} />
        </Section>

        <Section title="Kesehatan & jalur">
          <Row k="Status" v={health?.status ?? "—"} />
          <Row k="Points" v={health ? formatNumber(health.points) : "—"} />
          <Row k="Collection" v={health?.collection ?? "—"} />
          <Row k="API base" v={import.meta.env.VITE_API_BASE_URL || "/api (proxy)"} />
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {["GET /health", "GET /info", "POST /search", "POST /answer/stream"].map((e) => (
              <span
                key={e}
                className="border border-white/15 px-2 py-1 font-mono text-[9px] text-white/50"
              >
                {e}
              </span>
            ))}
          </div>
        </Section>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-[8.5px] uppercase tracking-[0.18em] text-white/30">
        <Icon name="refresh" size={10} />
        Status disegarkan otomatis tiap 15 detik
      </p>
    </div>
  );
}
