import { useEffect, useRef, useState } from "react";
import type { ChatMessage, Source } from "@/types";
import { streamAnswer } from "@/lib/api";
import { useChat } from "@/lib/chatStore";
import { uid } from "@/lib/format";
import { EXAMPLE_QUESTIONS } from "@/data/content";
import { AnswerContent } from "@/components/AnswerContent";
import { Icon } from "@/components/Icon";
import { SourceDrawer } from "@/components/SourceDrawer";

function Thinking() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent/80"
            style={{ animationDelay: `${i * 140}ms` }}
          />
        ))}
      </span>
      <span className="text-[13px] text-muted">
        Menelusuri korpus & memeringkat sumber
        <span className="text-faint"> · {seconds}s</span>
      </span>
    </div>
  );
}

function SourceCardRow({
  sources,
  onOpen,
}: {
  sources: Source[];
  onOpen: (chunkId: string) => void;
}) {
  if (sources.length === 0) return null;
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {sources.slice(0, 5).map((s, i) => (
        <button
          key={s.chunk_id}
          type="button"
          onClick={() => onOpen(s.chunk_id)}
          className="group flex items-start gap-2.5 rounded-xl border border-line bg-panel/50 p-2.5 text-left transition-colors hover:border-accent/40 hover:bg-panel2"
        >
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-line bg-shell font-mono text-[10px] text-accent">
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-[12px] font-medium text-soft">
                {s.source_name?.replace(/\.(md|markdown|pdf|txt)$/i, "")}
              </span>
              <span className="shrink-0 text-[10px] text-faint">· Pg {s.page_number ?? 1}</span>
            </span>
            <span className="mt-0.5 line-clamp-1 block text-[11px] text-faint">{s.text}</span>
          </span>
          <Icon
            name="chevron-right"
            size={13}
            className="mt-1 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
          />
        </button>
      ))}
    </div>
  );
}

function AssistantMeta({ message }: { message: ChatMessage }) {
  const status = message.refused
    ? { tone: "text-warn border-warn/30 bg-warn/10", icon: "shield" as const, text: "Menolak menjawab" }
    : message.grounded
      ? { tone: "text-success border-success/30 bg-success/10", icon: "check" as const, text: "Terverifikasi" }
      : { tone: "text-muted border-line bg-panel", icon: "alert" as const, text: "Grounding lemah" };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px] font-medium ${status.tone}`}
      >
        <Icon name={status.icon} size={11} />
        {status.text}
      </span>
      {typeof message.ttftMs === "number" && (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2 py-1 font-mono text-[10.5px] text-muted">
          <Icon name="clock" size={11} />
          TTFT {message.ttftMs < 1000 ? `${Math.round(message.ttftMs)} ms` : `${(message.ttftMs / 1000).toFixed(1)} s`}
        </span>
      )}
      {message.citations && message.citations.length > 0 && (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2 py-1 font-mono text-[10.5px] text-muted">
          <Icon name="quote" size={11} />
          {message.citations.length} sitasi tervalidasi
        </span>
      )}
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="mx-auto max-w-2xl px-1 py-8 sm:py-14">
      <div className="animate-fade-up">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/60 px-3 py-1.5 text-[11px] font-medium text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Hybrid RAG · dense + sparse RRF
        </span>
        <h1 className="mt-5 font-display text-[30px] font-semibold leading-[1.08] tracking-tight text-ink sm:text-[40px]">
          Tanya dokumenmu.
          <br />
          <span className="bg-gradient-to-r from-accentSoft via-ink to-success bg-clip-text text-transparent">
            Dapatkan jawaban bersitasi.
          </span>
        </h1>
        <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
          Zenos mencari di 223 chunk dari UU Pelindungan Data Pribadi dan artikel sistem
          operasi, memeringkat bukti terbaik, lalu menjawab <em className="not-italic text-soft">hanya</em> dari
          konteks itu — setiap kalimat membawa sumber yang terverifikasi.
        </p>
      </div>

      <div className="mt-7">
        <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
          <Icon name="sparkles" size={13} className="text-accent" />
          Coba pertanyaan ini
        </p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => onPick(q.query)}
              className="group inline-flex items-center gap-2 rounded-xl border border-line bg-panel/50 px-3.5 py-2 text-[12.5px] text-soft transition-colors hover:border-accent/40 hover:bg-panel2 hover:text-ink"
            >
              {q.label}
              <Icon
                name="arrow-right"
                size={13}
                className="text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
              />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-2 sm:grid-cols-3">
        {[
          { icon: "database" as const, t: "223 chunk", d: "3 dokumen terindeks" },
          { icon: "layers" as const, t: "25 → 5", d: "kandidat → konteks" },
          { icon: "shield" as const, t: "100%", d: "presisi sitasi" },
        ].map((s) => (
          <div key={s.t} className="rounded-xl border border-line bg-panel/40 px-3.5 py-3">
            <Icon name={s.icon} size={16} className="text-accent" />
            <p className="mt-2 font-display text-[15px] font-semibold text-ink">{s.t}</p>
            <p className="text-[11px] text-faint">{s.d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AskPage() {
  const { active, activeId, newChat, setMessages } = useChat();
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [drawerSources, setDrawerSources] = useState<Source[]>([]);
  const [drawerChunk, setDrawerChunk] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const messages = active?.messages ?? [];

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, messages[messages.length - 1]?.content]);

  const patch = (convId: string, msgId: string, fn: (m: ChatMessage) => ChatMessage) => {
    setMessages(convId, (msgs) => msgs.map((m) => (m.id === msgId ? fn(m) : m)));
  };

  const submit = async (raw: string) => {
    const query = raw.trim();
    if (!query || isStreaming) return;

    setInput("");
    const convId = activeId ?? newChat();
    const userId = uid();
    const asstId = uid();
    const now = Date.now();

    setMessages(convId, (msgs) => [
      ...msgs,
      { id: userId, role: "user", content: query, createdAt: now },
      { id: asstId, role: "assistant", content: "", streaming: true, createdAt: now },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    try {
      await streamAnswer(
        query,
        {
          onDelta: (text) =>
            patch(convId, asstId, (m) => ({ ...m, content: m.content + text })),
          onDone: (done) =>
            patch(convId, asstId, (m) => ({
              ...m,
              streaming: false,
              ttftMs: done.ttft_ms,
              grounded: done.grounded,
              refused: done.refused,
              citations: done.citations,
              sources: done.sources ?? [],
            })),
        },
        controller.signal,
      );
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        patch(convId, asstId, (m) => ({
          ...m,
          streaming: false,
          content: m.content || "_Dihentikan._",
        }));
      } else {
        patch(convId, asstId, (m) => ({
          ...m,
          streaming: false,
          error: true,
          content: m.content || (err as Error).message,
        }));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const stop = () => abortRef.current?.abort();

  const openSources = (sources: Source[], chunkId?: string) => {
    setDrawerSources(sources);
    setDrawerChunk(chunkId ?? sources[0]?.chunk_id ?? null);
    setDrawerOpen(true);
  };

  const openFromCitation = (message: ChatMessage, source: Source) => {
    openSources(message.sources ?? [], source.chunk_id);
  };

  return (
    <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 sm:px-6">
      <div className="flex-1">
        {messages.length === 0 ? (
          <EmptyState onPick={(q) => void submit(q)} />
        ) : (
          <div className="space-y-7 py-7">
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md border border-line bg-panel2 px-4 py-2.5 text-[14.5px] leading-relaxed text-ink">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="animate-fade-up">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-7 w-7 place-items-center rounded-lg border border-line bg-panel2 font-display text-[12px] font-bold text-accent">
                      Z
                    </span>
                    <span className="font-display text-[12.5px] font-semibold text-soft">Zenos</span>
                    {m.streaming && <span className="text-[11px] text-faint">menjawab…</span>}
                  </div>

                  <div className="mt-3 pl-9">
                    {m.streaming && m.content === "" ? (
                      <Thinking />
                    ) : (
                      <>
                        {m.error ? (
                          <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[13px] text-danger">
                            <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
                            <span>{m.content}</span>
                          </div>
                        ) : (
                          <AnswerContent
                            text={m.content}
                            sources={m.sources}
                            onOpenSource={(s) => openFromCitation(m, s)}
                          />
                        )}

                        {!m.streaming && !m.error && (
                          <>
                            <AssistantMeta message={m} />
                            {m.sources && m.sources.length > 0 && (
                              <SourceCardRow
                                sources={m.sources}
                                onOpen={(chunkId) => openSources(m.sources ?? [], chunkId)}
                              />
                            )}
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ),
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-2 bg-gradient-to-t from-void via-void/95 to-transparent px-4 pb-5 pt-6 sm:-mx-6 sm:px-6">
        <div className="rounded-2xl border border-line bg-panel/90 p-2 shadow-card backdrop-blur-xl focus-within:border-accent/40">
          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void submit(input);
                }
              }}
              rows={1}
              placeholder="Tanyakan apa saja tentang korpus…"
              className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2.5 text-[14.5px] text-ink outline-none placeholder:text-faint"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={stop}
                className="mb-0.5 inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-panel2 px-3 text-[12.5px] font-medium text-soft transition-colors hover:text-ink"
              >
                <Icon name="stop" size={14} />
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void submit(input)}
                disabled={!input.trim()}
                className="mb-0.5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent to-accentSoft px-4 text-[13px] font-semibold text-void transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="send" size={15} />
                Kirim
              </button>
            )}
          </div>
        </div>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[10.5px] text-faint">
          <Icon name="shield" size={11} />
          Jawaban dibatasi pada konteks terverifikasi · Enter kirim · Shift+Enter baris baru
        </p>
      </div>

      <SourceDrawer
        open={drawerOpen}
        sources={drawerSources}
        activeChunkId={drawerChunk}
        onSelect={setDrawerChunk}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
