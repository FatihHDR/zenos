"""Configuration settings for Zenos."""

from pathlib import Path
from typing import Optional
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

from paths import DATA_DIR


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Qdrant Database Configuration
    qdrant_host: str = Field(default="localhost", alias="QDRANT_HOST")
    qdrant_port: int = Field(default=6333, alias="QDRANT_PORT")
    qdrant_grpc_port: int = Field(default=6334, alias="QDRANT_GRPC_PORT")
    qdrant_api_key: Optional[str] = Field(default=None, alias="QDRANT_API_KEY")
    qdrant_collection_name: str = Field(default="zenos_docs", alias="QDRANT_COLLECTION_NAME")
    qdrant_use_local_memory: bool = Field(default=False, alias="QDRANT_USE_LOCAL_MEMORY")
    qdrant_local_path: Optional[str] = Field(default=None, alias="QDRANT_LOCAL_PATH")

    # Embedding Model Configuration
    dense_model_name: str = Field(default="BAAI/bge-m3", alias="DENSE_MODEL_NAME")
    sparse_model_name: str = Field(default="BAAI/bge-m3", alias="SPARSE_MODEL_NAME")
    dense_vector_name: str = Field(default="dense", alias="DENSE_VECTOR_NAME")
    sparse_vector_name: str = Field(default="sparse", alias="SPARSE_VECTOR_NAME")
    embedding_dimension: int = Field(default=1024, alias="EMBEDDING_DIMENSION")

    # Chunking Configuration (PRD: 512 tokens with 100 token overlap)
    chunk_size: int = Field(default=512, alias="CHUNK_SIZE")
    chunk_overlap: int = Field(default=100, alias="CHUNK_OVERLAP")
    tokenizer_name: str = Field(default="cl100k_base", alias="TOKENIZER_NAME")

    # Reranking Configuration (Phase 3)
    cohere_api_key: Optional[str] = Field(default=None, alias="COHERE_API_KEY")
    cohere_rerank_model: str = Field(default="rerank-multilingual-v3.0", alias="COHERE_RERANK_MODEL")
    rerank_provider: str = Field(default="auto", alias="RERANK_PROVIDER")
    rerank_local_model: str = Field(default="BAAI/bge-reranker-v2-m3", alias="RERANK_LOCAL_MODEL")
    rerank_top_n: int = Field(default=5, alias="RERANK_TOP_N")
    rerank_enabled: bool = Field(default=True, alias="RERANK_ENABLED")
    retrieval_candidates: int = Field(default=25, alias="RETRIEVAL_CANDIDATES")
    retrieval_mode: str = Field(default="hybrid", alias="RETRIEVAL_MODE")

    # Generation Configuration (Phase 3)
    llm_provider: str = Field(default="anthropic", alias="LLM_PROVIDER")
    anthropic_api_key: Optional[str] = Field(default=None, alias="ANTHROPIC_API_KEY")
    anthropic_model: str = Field(default="claude-3-5-sonnet-latest", alias="ANTHROPIC_MODEL")
    openai_api_key: Optional[str] = Field(default=None, alias="OPENAI_API_KEY")
    openai_base_url: Optional[str] = Field(default=None, alias="OPENAI_BASE_URL")
    llm_model: Optional[str] = Field(default=None, alias="LLM_MODEL")
    answer_temperature: float = Field(default=0.0, alias="ANSWER_TEMPERATURE")
    answer_max_tokens: int = Field(default=1024, alias="ANSWER_MAX_TOKENS")

    # CORS (browser fetch dari origin lain, mis. frontend Vercel)
    cors_origins: str = Field(default="*", alias="CORS_ORIGINS")

    # Storage Paths
    data_dir: Path = Field(default=DATA_DIR, alias="DATA_DIR")
    cache_dir: Optional[Path] = Field(default=None, alias="CACHE_DIR")


# Global singleton settings instance
settings = Settings()
