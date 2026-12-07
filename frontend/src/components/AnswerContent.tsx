import { Fragment, type ReactNode } from "react";
import type { Source } from "@/types";
import { docLabel, splitCitations } from "@/lib/citations";

function renderBold(value: string): ReactNode {
  const parts = value.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-white">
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
    <div className="text-[14px] leading-[1.8] text-white/75 [overflow-wrap:anywhere]">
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
          "mx-0.5 inline-flex translate-y-[-1px] items-center gap-1 border px-1.5 py-0.5 align-baseline text-[9px] uppercase tracking-[0.12em] leading-none transition-colors";
        if (match && onOpenSource) {
          return (
            <button
              key={i}
              type="button"
              onClick={() => onOpenSource(match)}
              title={`${seg.source} · halaman ${seg.page} — klik untuk lihat sumber`}
              className={`${base} border-white/40 text-white hover:bg-white hover:text-black`}
            >
              <span className="h-1 w-1 rotate-45 bg-current" />
              {docLabel(seg.source)}
              <span className="opacity-60">· Pg {seg.page}</span>
            </button>
          );
        }
        return (
          <span
            key={i}
            className={`${base} border-white/10 text-white/40`}
            title={seg.raw}
          >
            <span className="h-1 w-1 rotate-45 bg-current" />
            {docLabel(seg.source)}
            <span className="opacity-60">· Pg {seg.page}</span>
          </span>
        );
      })}
    </div>
  );
}
