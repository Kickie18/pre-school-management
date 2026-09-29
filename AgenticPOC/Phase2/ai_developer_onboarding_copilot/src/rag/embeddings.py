"""Embedding clients for Phase 4 retrieval.

Two providers are supported:

* ``hashing`` (default): a deterministic, dependency-free bag-of-words hashing
  embedder so retrieval runs offline and tests are reproducible.
* ``openai_compatible``: a real embeddings endpoint called with the standard
  library, matching the Phase 3 LLM adapter style.
"""

from __future__ import annotations

import json
import math
import hashlib
import re
import urllib.error
import urllib.request
from typing import List, Protocol

from src.config import config

_TOKEN_RE = re.compile(r"[a-z0-9]+")

# Common words are removed so the offline hashing embedder discriminates on
# meaningful terms instead of shared filler words.
_STOPWORDS = frozenset(
    {
        "a", "an", "and", "are", "as", "at", "be", "by", "do", "for", "from",
        "how", "i", "in", "is", "it", "me", "my", "of", "on", "or", "our",
        "the", "to", "up", "what", "when", "where", "which", "who", "with",
        "you", "your", "this", "that", "will", "can", "get", "does",
    }
)


def _tokenize(text: str) -> List[str]:
    return [
        token
        for token in _TOKEN_RE.findall(text.lower())
        if token not in _STOPWORDS
    ]


def _normalize(vector: List[float]) -> List[float]:
    norm = math.sqrt(sum(value * value for value in vector))
    if norm == 0.0:
        return vector
    return [value / norm for value in vector]


class EmbeddingClient(Protocol):
    """Turns text into a fixed-length embedding vector."""

    def embed(self, text: str) -> List[float]:
        ...

    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        ...


class HashingEmbedder:
    """Deterministic offline embedder using hashed token counts."""

    def __init__(self, dim: int | None = None) -> None:
        self.dim = dim or config.embedding_dim

    def embed(self, text: str) -> List[float]:
        vector = [0.0] * self.dim
        for token in _tokenize(text):
            digest = hashlib.md5(token.encode("utf-8")).hexdigest()
            bucket = int(digest, 16) % self.dim
            vector[bucket] += 1.0
        return _normalize(vector)

    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        return [self.embed(text) for text in texts]


class OpenAICompatibleEmbedder:
    """Standard-library client for an OpenAI-compatible embeddings endpoint."""

    def __init__(self, model: str, endpoint: str, api_key: str, timeout: float) -> None:
        self.model = model
        self.endpoint = endpoint
        self.api_key = api_key
        self.timeout = timeout

    def embed(self, text: str) -> List[float]:
        return self.embed_batch([text])[0]

    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        payload = json.dumps({"model": self.model, "input": texts}).encode("utf-8")
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        request = urllib.request.Request(
            self.endpoint, data=payload, headers=headers, method="POST"
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                body = json.loads(response.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError) as exc:
            raise RuntimeError(f"Embedding request failed: {exc}") from exc
        try:
            return [_normalize(item["embedding"]) for item in body["data"]]
        except (KeyError, TypeError) as exc:
            raise RuntimeError("Embedding response was malformed") from exc


def configured_embedder() -> EmbeddingClient:
    """Build the embedder selected by configuration."""
    if config.embedding_provider == "hashing":
        return HashingEmbedder(config.embedding_dim)
    if config.embedding_provider == "openai_compatible":
        return OpenAICompatibleEmbedder(
            model=config.embedding_model,
            endpoint=config.embedding_endpoint,
            api_key=config.llm_api_key,
            timeout=config.llm_timeout_seconds,
        )
    raise ValueError(f"Unsupported EMBEDDING_PROVIDER: {config.embedding_provider}")
