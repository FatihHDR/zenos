export interface CorpusDoc {
  id: string;
  name: string;
  title: string;
  kind: "markdown" | "pdf";
  pages: number;
  chunks: number;
  tokens: number;
  language: "Indonesia" | "Inggris";
  license: string;
  description: string;
  tags: string[];
  accent: "legal" | "technical" | "pdf";
}

export const CORPUS_DOCS: CorpusDoc[] = [
  {
    id: "legal_uu_pdp_2022",
    name: "legal_uu_pdp_2022.md",
    title: "UU No. 27/2022 · Pelindungan Data Pribadi",
    kind: "markdown",
    pages: 38,
    chunks: 60,
    tokens: 22165,
    language: "Indonesia",
    license: "Tidak berhak cipta (UU No. 28/2014 Pasal 42)",
    description:
      "Teks lengkap undang-undang Pelindungan Data Pribadi — asas, dasar pemrosesan, hak subjek data, hingga sanksi.",
    tags: ["hukum", "regulasi", " Indonesia"],
    accent: "legal",
  },
  {
    id: "os_virtual_memory",
    name: "os_virtual_memory.md",
    title: "Virtual Memory & Paging",
    kind: "markdown",
    pages: 18,
    chunks: 161,
    tokens: 78780,
    language: "Inggris",
    license: "17 artikel Wikipedia · CC BY-SA 4.0",
    description:
      "Kumpulan artikel sistem operasi: virtual memory, paging, TLB, MMU, page fault, page replacement, thrashing, dan swap.",
    tags: ["sistem operasi", "teknis", "Wikipedia"],
    accent: "technical",
  },
  {
    id: "os_paging_overview",
    name: "os_paging_overview.pdf",
    title: "Paging Overview (PDF)",
    kind: "pdf",
    pages: 2,
    chunks: 2,
    tokens: 130,
    language: "Inggris",
    license: "Materi internal · uji sitasi per halaman",
    description:
      "PDF multi-halaman yang sengaja dipakai untuk menguji sitasi tingkat halaman (Pg 1 vs Pg 2).",
    tags: ["PDF", "multi-halaman", "uji sitasi"],
    accent: "pdf",
  },
];

export const CORPUS_TOTALS = {
  docs: CORPUS_DOCS.length,
  pages: CORPUS_DOCS.reduce((a, d) => a + d.pages, 0),
  chunks: CORPUS_DOCS.reduce((a, d) => a + d.chunks, 0),
  tokens: CORPUS_DOCS.reduce((a, d) => a + d.tokens, 0),
};

export interface ExampleQuestion {
  label: string;
  query: string;
  docId: string;
}

export const EXAMPLE_QUESTIONS: ExampleQuestion[] = [
  {
    label: "Asas Pelindungan Data Pribadi",
    query: "Apa saja asas Pelindungan Data Pribadi menurut UU PDP?",
    docId: "legal_uu_pdp_2022",
  },
  {
    label: "Dasar pemrosesan data pribadi",
    query: "Apa dasar pemrosesan Data Pribadi menurut UU No. 27 Tahun 2022?",
    docId: "legal_uu_pdp_2022",
  },
  {
    label: "Apa itu TLB?",
    query: "Apa itu Translation Lookaside Buffer dan apa fungsinya?",
    docId: "os_virtual_memory",
  },
  {
    label: "Urutan page fault",
    query: "Bagaimana urutan penanganan page fault?",
    docId: "os_virtual_memory",
  },
  {
    label: "TLB hit vs TLB miss",
    query: "Apa perbedaan antara TLB hit dan TLB miss?",
    docId: "os_virtual_memory",
  },
  {
    label: "Multi-halaman (PDF)",
    query: "Ringkas isi dokumen paging overview per halaman.",
    docId: "os_paging_overview",
  },
];

export interface PipelineStep {
  key: string;
  index: string;
  title: string;
  summary: string;
  detail: string;
}

export const PIPELINE_STEPS: PipelineStep[] = [
  {
    key: "ingest",
    index: "01",
    title: "Ingestion & dual embedding",
    summary: "PDF/Markdown → chunk 512 token → BGE-M3.",
    detail:
      "Dokumen dipecah menjadi chunk 512 token dengan overlap 100. Satu model BAAI/bge-m3 menghasilkan dense vector (1024 dim) dan sparse vector sekaligus. Metadata (doc_id, source_name, page) disuntikkan untuk kebutuhan sitasi.",
  },
  {
    key: "hybrid",
    index: "02",
    title: "Hybrid retrieval · RRF",
    summary: "Dense + sparse dicari paralel, digabung di Qdrant.",
    detail:
      "Pencarian semantik (dense) dan kata kunci (sparse) berjalan paralel lewat prefetch, lalu digabung dengan Reciprocal Rank Fusion (k=60) di level database. Kandidat diperluas agar kualitas peringkat lebih baik.",
  },
  {
    key: "rerank",
    index: "03",
    title: "Cross-encoder reranking",
    summary: "25 kandidat → 5 chunk paling relevan.",
    detail:
      "Cross-encoder bge-reranker-v2-m3 menilai pasangan (query, chunk) satu per satu dan menyisakan lima potongan konteks terbaik. Tahap ini terbukti menaikkan Recall@5 sebesar +0.124.",
  },
  {
    key: "generate",
    index: "04",
    title: "Grounded generation",
    summary: "LLM menjawab hanya dari konteks, dengan tag sitasi.",
    detail:
      "Prompt ketat mewajibkan setiap kalimat deklaratif membawa tag [Source: <dokumen>, Pg <halaman>] dan menolak menjawab bila bukti tidak ada di konteks. Streaming token dikirim lewat SSE beserta TTFT.",
  },
  {
    key: "verify",
    index: "05",
    title: "Citation validation",
    summary: "Tag dicocokkan ke metadata chunk yang benar-benar dikirim.",
    detail:
      "Setiap tag sitasi diverifikasi terhadap chunk yang dikirim ke model. Tag yang menunjuk sumber di luar konteks dibuang. Hasilnya citation precision 100% — nol sitasi dikarang.",
  },
];

export interface MetricRow {
  metric: string;
  target: string;
  achieved: string;
  status: "pass" | "fail" | "partial";
  note: string;
}

export const METRICS: MetricRow[] = [
  {
    metric: "Citation precision",
    target: "—",
    achieved: "100% (68/68)",
    status: "pass",
    note: "Nol sitasi dikarang; semua tag menunjuk chunk yang dikirim.",
  },
  {
    metric: "Recall@5",
    target: "> 90%",
    achieved: "81,3%",
    status: "partial",
    note: "Reranker menaikkan Recall@5 +0.124, target belum tercapai.",
  },
  {
    metric: "Groundedness",
    target: "> 95%",
    achieved: "65,3–72,7%",
    status: "fail",
    note: "Penyebabnya tag yang hilang, bukan sitasi palsu.",
  },
  {
    metric: "TTFT",
    target: "< 2,5 s",
    achieved: "5,7–67,3 s",
    status: "fail",
    note: "Reranker lokal ~40 s; perlu LLM lebih cepat + GPU/Cohere.",
  },
];

export interface StackItem {
  label: string;
  value: string;
}

export const STACK: StackItem[] = [
  { label: "Orkestrasi RAG", value: "LlamaIndex" },
  { label: "Vector DB", value: "Qdrant 1.13" },
  { label: "Embedding", value: "BAAI/bge-m3" },
  { label: "Reranker", value: "bge-reranker-v2-m3" },
  { label: "Generator", value: "OpenAI-compatible LLM" },
  { label: "Serving", value: "FastAPI + SSE" },
];

export const TEAM = [
  { name: "Fatahillah Al-Fatih", nim: "202310370311132" },
  { name: "Muhammad Zam Zam Baihaqi", nim: "202310370311009" },
];
