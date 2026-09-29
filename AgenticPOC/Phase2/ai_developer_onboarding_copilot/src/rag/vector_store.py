"""Vector store for Phase 4 retrieval.

Uses FAISS (inner-product over normalized vectors) when it is installed, and
otherwise falls back to a dependency-free cosine-similarity store. Both paths
return the same result shape so the retriever does not care which is used.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List, Tuple

try:  # pragma: no cover - exercised only when FAISS is installed
    import faiss  # type: ignore
    import numpy as np  # type: ignore

    _FAISS_AVAILABLE = True
except Exception:  # noqa: BLE001 - FAISS/numpy are optional
    _FAISS_AVAILABLE = False


@dataclass
class SearchHit:
    """A single retrieval result."""

    score: float
    text: str
    metadata: Dict[str, str]


class VectorStore:
    """Similarity index over embedded chunks with attached metadata."""

    def __init__(self, dim: int) -> None:
        self.dim = dim
        self.backend = "faiss" if _FAISS_AVAILABLE else "python"
        self._texts: List[str] = []
        self._metadatas: List[Dict[str, str]] = []
        self._vectors: List[List[float]] = []
        self._index: Any = None
        if _FAISS_AVAILABLE:
            self._index = faiss.IndexFlatIP(dim)

    def add(
        self,
        vectors: List[List[float]],
        texts: List[str],
        metadatas: List[Dict[str, str]],
    ) -> None:
        if not (len(vectors) == len(texts) == len(metadatas)):
            raise ValueError("vectors, texts, and metadatas must be the same length")
        self._texts.extend(texts)
        self._metadatas.extend(metadatas)
        if _FAISS_AVAILABLE:
            self._index.add(np.array(vectors, dtype="float32"))
        else:
            self._vectors.extend(vectors)

    @staticmethod
    def _dot(a: List[float], b: List[float]) -> float:
        return sum(x * y for x, y in zip(a, b))

    def search(self, query_vector: List[float], top_k: int) -> List[SearchHit]:
        if not self._texts:
            return []
        top_k = max(1, min(top_k, len(self._texts)))

        if _FAISS_AVAILABLE:
            scores, indices = self._index.search(
                np.array([query_vector], dtype="float32"), top_k
            )
            pairs: List[Tuple[float, int]] = [
                (float(scores[0][rank]), int(indices[0][rank])) for rank in range(top_k)
            ]
        else:
            scored = [
                (self._dot(query_vector, vector), position)
                for position, vector in enumerate(self._vectors)
            ]
            scored.sort(key=lambda item: item[0], reverse=True)
            pairs = scored[:top_k]

        hits: List[SearchHit] = []
        for score, position in pairs:
            if position < 0:
                continue
            hits.append(
                SearchHit(
                    score=score,
                    text=self._texts[position],
                    metadata=self._metadatas[position],
                )
            )
        return hits
