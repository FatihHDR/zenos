import { useEffect, useRef, useState } from "react";
import type { ChatMessage, Source } from "@/types";
import { streamAnswer } from "@/lib/api";
import { useChat } from "@/lib/chatStore";
import { uid } from "@/lib/format";
import { EXAMPLE_QUESTIONS } from "@/data/content";
import { AnswerContent } from "@/components/AnswerContent";
import { Icon } from "@/components/Icon";
import { PulseLine } from "@/components/PulseLine";
import { SourceDrawer } from "@/components/SourceDrawer";

function Thinking() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="flex items-end gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-3 w-1 animate-blink bg-white"
            style={{ animationDelay: `${i * 180}ms` }}
          />
        ))}
      </span>
      <span className="text-[9.5px] uppercase tracking-[0.22em] text-white/50">
        Menelusuri korpus &amp; memeringkat sumber
        <span className="ml-1 font-mono text-white/30">· {seconds}s</span>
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
    <div className="mt-4 border-t border-white/10">
      {sources.slice(0, 5).map((s, i) => (
        <button
          key={s.chunk_id}
          type="button"
          onClick={() => onOpen(s.chunk_id)}
          className="group flex w-full items-start gap-3 border-b border-white/10 py-3 text-left transition-colors hover:bg-white"
        >
          <span className="font-display text-[20px] leading-none text-white/25 transition-colors group-hover:text-black/40">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-[10.5px] font-medium uppercase tracking-[0.12em] text-white/70 transition-colors group-hover:text-black">
                {s.source_name?.replace(/\.(md|markdown|pdf|txt)$/i, "")}
              </span>
              <span className="shrink-0 font-mono text-[9px] text-white/35 transition-colors group-hover:text-black/50">
                Pg {s.page_number ?? 1}
              </span>
            </span>
            <span className="mt-1 line-clamp-1 block text-[10.5px] text-white/40 transition-colors group-hover:text-black/60">
              {s.text}
            </span>
          </span>
          <Icon
            name="arrow-right"
            size={12}
            className="mt-1 shrink-0 text-white/30 transition-transform group-hover:translate-x-0.5 group-hover:text-black"
          />
        </button>
      ))}
    </div>
  );
}

function AssistantMeta({ message }: { message: ChatMessage }) {
  const status = message.refused
    ? { tone: "border-white/20 text-white/60", icon: "shield" as const, text: "Menolak menjawab" }
    : message.grounded
      ? { tone: "border-white bg-white text-black", icon: "check" as const, text: "Terverifikasi" }
      : { tone: "border-white/20 text-white/60", icon: "alert" as const, text: "Grounding lemah" };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[9px] uppercase tracking-[0.18em] ${status.tone}`}
      >
        <Icon name={status.icon} size={10} />
        {status.text}
      </span>
      {typeof message.ttftMs === "number" && (
        <span className="inline-flex items-center gap-1.5 border border-white/10 px-2 py-1 font-mono text-[9.5px] text-white/50">
          <Icon name="clock" size={10} />
          TTFT {message.ttftMs < 1000 ? `${Math.round(message.ttftMs)} ms` : `${(message.ttftMs / 1000).toFixed(1)} s`}
        </span>
      )}
      {message.citations && message.citations.length > 0 && (
        <span className="inline-flex items-center gap-1.5 border border-white/10 px-2 py-1 font-mono text-[9.5px] text-white/50">
          <Icon name="quote" size={10} />
          {message.citations.length} sitasi
        </span>
      )}
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="mx-auto max-w-3xl px-1 py-10 sm:py-16">
      <div className="animate-fade-up">
        <span className="inline-flex items-center gap-2 border border-white/15 px-3 py-1.5 text-[9px] uppercase tracking-[0.24em] text-white/50">
          <span className="h-1.5 w-1.5 bg-white" />
          Hybrid RAG · Dense + Sparse RRF
        </span>
        <h1 className="mt-6 font-display text-[clamp(38px,8vw,82px)] uppercase leading-[0.9] tracking-[-0.01em] text-white">
          Tanya dokumenmu.
          <br />
          <span className="block">
            Dapatkan <span className="bg-white px-2 text-black">jawaban bersitasi.</span>
          </span>
        </h1>
        <p className="mt-6 max-w-xl text-[12.5px] leading-[1.85] text-white/50">
          Zenos mencari di 223 chunk dari UU Pelindungan Data Pribadi dan artikel sistem
          operasi, memeringkat bukti terbaik, lalu menjawab <span className="text-white">hanya</span>{" "}
          dari konteks itu — setiap kalimat membawa sumber yang terverifikasi.
        </p>
        <PulseLine className="mt-7 h-8 w-full text-white/25" />
      </div>

      <div className="mt-8">
        <p className="flex items-center gap-2 text-[9px] uppercase tracking-[0.28em] text-white/35">
          <span className="h-1 w-1 rotate-45 bg-white/60" />
          Coba pertanyaan ini
        </p>
        <div className="mt-3 border-t border-white/10">
          {EXAMPLE_QUESTIONS.map((q, i) => (
            <button
              key={q.label}
              type="button"
              onClick={() => onPick(q.query)}
              className="group flex w-full items-center justify-between gap-3 border-b border-white/10 px-3 py-3 text-left transition-colors hover:bg-white"
            >
              <span className="flex items-baseline gap-3">
                <span className="font-mono text-[9px] text-white/30 group-hover:text-black/50">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-[11.5px] text-white/70 group-hover:text-black">{q.label}</span>
              </span>
              <Icon
                name="arrow-right"
                size={13}
                className="shrink-0 text-white/30 transition-transform group-hover:translate-x-0.5 group-hover:text-black"
              />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10">
        {[
          { n: "223", l: "chunk terindeks" },
          { n: "25 → 5", l: "kandidat → konteks" },
          { n: "100%", l: "presisi sitasi" },
        ].map((s) => (
          <div key={s.l} className="px-4 py-4">
            <p className="font-display text-[clamp(20px,4vw,32px)] uppercase leading-none text-white">
              {s.n}
            </p>
            <p className="mt-2 text-[8.5px] uppercase tracking-[0.2em] text-white/35">{s.l}</p>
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
          <div className="space-y-9 py-8">
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] bg-white px-4 py-3 text-[13px] leading-relaxed text-black">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="animate-fade-up">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2 w-2 rotate-45 bg-white" />
                    <span className="text-[9px] uppercase tracking-[0.3em] text-white/60">Zenos</span>
                    {m.streaming && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/30">
                        menjawab…
                      </span>
                    )}
                  </div>

                  <div className="mt-4 sm:pl-5">
                    {m.streaming && m.content === "" ? (
                      <Thinking />
                    ) : (
                      <>
                        {m.error ? (
                          <div className="flex items-start gap-2 border border-danger/40 px-3.5 py-3 text-[12.5px] text-danger">
                            <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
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

      <div className="sticky bottom-0 -mx-4 mt-2 bg-gradient-to-t from-black via-black/95 to-transparent px-4 pb-5 pt-6 sm:-mx-6 sm:px-6">
        <div className="border border-white/20 bg-black transition-colors focus-within:border-white">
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
              className="max-h-40 flex-1 resize-none bg-transparent px-3.5 py-3 text-[13px] text-white outline-none placeholder:text-white/25"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={stop}
                className="m-1 inline-flex h-9 items-center gap-2 border border-white/25 px-3 text-[9.5px] font-medium uppercase tracking-[0.2em] text-white/70 transition-colors hover:border-white hover:text-white"
              >
                <Icon name="stop" size={12} />
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void submit(input)}
                disabled={!input.trim()}
                className="m-1 inline-flex h-9 items-center gap-2 bg-white px-4 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
              >
                Kirim
                <Icon name="arrow-right" size={13} />
              </button>
            )}
          </div>
        </div>
        <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[8.5px] uppercase tracking-[0.18em] text-white/30">
          <Icon name="shield" size={10} />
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
