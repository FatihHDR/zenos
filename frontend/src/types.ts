export interface HealthResponse {
  status: string;
  collection: string;
  points: number;
}

export interface InfoResponse {
  provider: string;
  model: string;
  reranker: string;
  candidates: number;
  top_n: number;
  collection: string;
}

export interface SearchHit {
  chunk_id: string;
  score: number;
  original_score?: number | null;
  source_name?: string | null;
  page_number?: number | null;
  text: string;
}

export interface SearchResponse {
  query: string;
  results: SearchHit[];
}

export interface Citation {
  source_name: string;
  page_number: number;
  chunk_id: string;
}

/** A reranked context passage, sent in the SSE `done` event. */
export interface Source {
  chunk_id: string;
  source_name?: string | null;
  page_number?: number | null;
  score: number;
  original_score?: number | null;
  text: string;
}

export interface StreamDone {
  type: "done";
  ttft_ms: number;
  grounded: boolean;
  refused: boolean;
  citations: Citation[];
  context_chunk_ids: string[];
  sources?: Source[];
}

export interface StreamDelta {
  type: "delta";
  text: string;
}

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  streaming?: boolean;
  error?: boolean;
  ttftMs?: number;
  grounded?: boolean;
  refused?: boolean;
  citations?: Citation[];
  sources?: Source[];
  createdAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}
