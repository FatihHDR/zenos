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
    tone === "success" ? "text-success" : tone === "warn" ? "text-warn" : "text-accent";
  return (
    <div className="rounded-xl2 border border-line bg-panel/50 p-4">
      <div className="flex items-center gap-2">
        <Icon name={icon} size={15} className={toneClass} />
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
          {label}
        </span>
      </div>
      <p className="mt-2.5 font-display text-[18px] font-semibold tracking-tight text-ink">
        {value}
      </p>
      {sub && <p className="mt-0.5 font-mono text-[10.5px] text-faint">{sub}</p>}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-lineSoft py-2 last:border-0">
      <span className="text-[12px] text-muted">{k}</span>
      <span className="truncate font-mono text-[12px] text-soft">{v}</span>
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
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
            Status sistem
          </span>
          <h2 className="mt-1.5 font-display text-[24px] font-semibold tracking-tight text-ink">
            Konfigurasi &amp; kesehatan
          </h2>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted">
            Nilai live langsung dari endpoint <span className="font-mono text-soft">/info</span> dan{" "}
            <span className="font-mono text-soft">/health</span>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={status} />
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel/70 px-3 py-2 text-[12px] font-medium text-soft transition-colors hover:text-ink"
          >
            <Icon name="refresh" size={14} className={healthLoading || infoLoading ? "animate-spin" : ""} />
            Segarkan
          </button>
        </div>
      </div>

      {status === "offline" && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl2 border border-danger/30 bg-danger/10 p-3.5">
          <Icon name="alert" size={16} className="mt-0.5 shrink-0 text-danger" />
          <div className="text-[12.5px] leading-relaxed text-danger">
            <p className="font-semibold">Backend belum terjangkau.</p>
            <p className="mt-1 text-danger/80">
              Jalankan API lalu muat ulang:{" "}
              <code className="rounded bg-void/60 px-1.5 py-0.5 font-mono text-[11px]">
                python scripts/serve.py --port 8000
              </code>
            </p>
            {healthError && <p className="mt-1 break-all text-[11px] text-danger/70">{healthError}</p>}
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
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

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl2 border border-line bg-panel/50 p-4">
          <div className="mb-1 flex items-center gap-2">
            <Icon name="system" size={15} className="text-accent" />
            <h3 className="font-display text-[13px] font-semibold text-ink">Konfigurasi aktif</h3>
          </div>
          <div className="mt-1">
            <Row k="LLM provider" v={info?.provider ?? "—"} />
            <Row k="LLM model" v={info?.model ?? "—"} />
            <Row k="Reranker" v={info?.reranker ?? "—"} />
            <Row k="Kandidat hybrid" v={info ? String(info.candidates) : "—"} />
            <Row k="Chunk konteks" v={info ? String(info.top_n) : "—"} />
            <Row k="Collection" v={info?.collection ?? "—"} />
          </div>
        </div>

        <div className="rounded-xl2 border border-line bg-panel/50 p-4">
          <div className="mb-1 flex items-center gap-2">
            <Icon name="shield" size={15} className="text-success" />
            <h3 className="font-display text-[13px] font-semibold text-ink">Kesehatan &amp; jalur</h3>
          </div>
          <div className="mt-1">
            <Row k="Status" v={health?.status ?? "—"} />
            <Row k="Points" v={health ? formatNumber(health.points) : "—"} />
            <Row k="Collection" v={health?.collection ?? "—"} />
            <Row k="API base" v={import.meta.env.VITE_API_BASE_URL || "/api (proxy)"} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {["GET /health", "GET /info", "POST /search", "POST /answer/stream"].map((e) => (
              <span
                key={e}
                className="rounded-md border border-line bg-shell px-2 py-1 font-mono text-[10px] text-muted"
              >
                {e}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-faint">
        <Icon name="refresh" size={11} />
        Status disegarkan otomatis tiap 15 detik.
      </p>
    </div>
  );
}
