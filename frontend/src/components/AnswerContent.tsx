import { Fragment, type ReactNode } from "react";
import type { Source } from "@/types";
import { docLabel, splitCitations } from "@/lib/citations";
import { Icon } from "./Icon";

function renderBold(value: string): ReactNode {
  const parts = value.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function AnswerContent({
  text,
  sources,
  onOpenSource,
}: {
  text: string;
  sources?: Source[];
  onOpenSource?: (source: Source) => void;
}) {
  const clean = text.replace(/\[Source:[^\]]*$/, "");
  const segments = splitCitations(clean);

  const findSource = (sourceName: string, page: number): Source | undefined =>
    sources?.find(
      (s) => s.source_name === sourceName && (s.page_number ?? 0) === page,
    ) ?? sources?.find((s) => s.source_name === sourceName);

  return (
    <div className="text-[15px] leading-relaxed text-soft [overflow-wrap:anywhere]">
      {segments.map((seg, i) => {
        if (seg.type === "text") {
          return (
            <span key={i} className="whitespace-pre-wrap">
              {renderBold(seg.value)}
            </span>
          );
        }
        const match = findSource(seg.source, seg.page);
        const base =
          "mx-0.5 inline-flex translate-y-[-1px] items-center gap-1 rounded-md border px-1.5 py-0.5 align-baseline text-[11px] font-medium leading-none transition-colors";
        if (match && onOpenSource) {
          return (
            <button
              key={i}
              type="button"
              onClick={() => onOpenSource(match)}
              title={`${seg.source} · halaman ${seg.page} — klik untuk lihat sumber`}
              className={`${base} border-accent/30 bg-accent/10 text-accentSoft hover:border-accent/60 hover:bg-accent/20`}
            >
              <Icon name="quote" size={10} />
              {docLabel(seg.source)}
              <span className="text-accent/80">· Pg {seg.page}</span>
            </button>
          );
        }
        return (
          <span
            key={i}
            className={`${base} border-line bg-panel2 text-muted`}
            title={seg.raw}
          >
            <Icon name="quote" size={10} />
            {docLabel(seg.source)}
            <span className="text-faint">· Pg {seg.page}</span>
          </span>
        );
      })}
    </div>
  );
}
