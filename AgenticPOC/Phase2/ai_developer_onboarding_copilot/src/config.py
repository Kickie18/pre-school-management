# Configuration values are loaded here and kept separate from implementation.
# Phase 2 is a stdlib-only baseline: no secrets, no LLM keys are required.
"""Central configuration for the AI Developer Onboarding Copilot.

All values are read from environment variables so that configuration stays
separate from implementation. A local ``.env`` file is loaded automatically if
``python-dotenv`` is installed; otherwise real environment variables are used.
Phase 2 can run without an LLM. Phase 3 reads LLM connection settings from
environment variables and never stores secrets in source control.
"""

from __future__ import annotations

import os
from dataclasses import dataclass

# Optional .env loading. python-dotenv is not required for the baseline to run.
try:  # pragma: no cover - trivial import guard
    from dotenv import load_dotenv

    load_dotenv()
except Exception:  # noqa: BLE001 - dotenv is optional in Phase 2
    pass


def _get_float(name: str, default: float) -> float:
    """Read a float env var, falling back to ``default`` on missing/invalid input."""
    try:
        return float(os.getenv(name, str(default)))
    except (TypeError, ValueError):
        return default


@dataclass(frozen=True)
class Config:
    """Immutable application configuration snapshot."""

    app_name: str = os.getenv("APP_NAME", "ai_developer_onboarding_copilot")
    phase: str = os.getenv("APP_PHASE", "phase_3_llm")

    # Deployment environment + config separation (Phase 8). "production" enables
    # stricter defaults (JSON logs, higher log level) via the environment/Dockerfile.
    app_env: str = os.getenv("APP_ENV", "development")

    # Logging
    log_level: str = os.getenv("LOG_LEVEL", "INFO")
    log_dir: str = os.getenv("LOG_DIR", "./logs")
    interactions_log: str = "interactions.log"
    error_log: str = "error.log"
    # Structured logging format (Phase 8): "text" for humans, "json" for prod.
    log_format: str = os.getenv("LOG_FORMAT", "text")

    # Request-level timeout budget used by the service facade (Phase 8).
    request_timeout_seconds: float = _get_float("REQUEST_TIMEOUT_SECONDS", 30.0)

    # Baseline routing threshold. Below this the baseline routes to escalation.
    confidence_threshold: float = _get_float("CONFIDENCE_THRESHOLD", 0.4)

    # Phase 3 LLM settings. The default endpoint is OpenAI-compatible, so the
    # adapter also works with local or self-hosted compatible endpoints.
    llm_provider: str = os.getenv("LLM_PROVIDER", "openai_compatible")
    llm_model: str = os.getenv("LLM_MODEL", "gpt-4o-mini")
    llm_endpoint: str = os.getenv(
        "LLM_ENDPOINT", "https://api.openai.com/v1/chat/completions"
    )
    llm_api_key: str = os.getenv("LLM_API_KEY", "")
    llm_timeout_seconds: float = _get_float("LLM_TIMEOUT_SECONDS", 30.0)

    # Phase 4 knowledge base + retrieval settings.
    knowledge_dir: str = os.getenv("KNOWLEDGE_DIR", "./knowledge/raw")
    chunk_size: int = int(_get_float("CHUNK_SIZE", 512))
    chunk_overlap: int = int(_get_float("CHUNK_OVERLAP", 50))
    retrieval_top_k: int = int(_get_float("RETRIEVAL_TOP_K", 4))
    # Below this similarity the knowledge base is treated as having no answer.
    # Default calibrated for the offline hashing embedder; tune per embedding provider.
    retrieval_min_score: float = _get_float("RETRIEVAL_MIN_SCORE", 0.22)

    # Embeddings. "hashing" is a deterministic offline default so retrieval runs
    # without network or extra packages. "openai_compatible" uses a real endpoint.
    embedding_provider: str = os.getenv("EMBEDDING_PROVIDER", "hashing")
    embedding_model: str = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
    embedding_endpoint: str = os.getenv(
        "EMBEDDING_ENDPOINT", "https://api.openai.com/v1/embeddings"
    )
    embedding_dim: int = int(_get_float("EMBEDDING_DIM", 256))

    @property
    def is_production(self) -> bool:
        """True when running under a production environment profile."""
        return self.app_env.lower() == "production"


# Single shared config instance imported across the app.
config = Config()
