"""Build the knowledge index and perform semantic top-k retrieval."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List

from src.config import config
from src.rag.chunker import Chunk, chunk_documents
from src.rag.embeddings import EmbeddingClient, configured_embedder
from src.rag.loader import load_documents
from src.rag.vector_store import SearchHit, VectorStore


@dataclass
class RetrievedChunk:
    """A retrieved chunk with its score and source reference."""

    text: str
    score: float
    source_file: str
    document_type: str
    department: str
    last_updated: str

    @property
    def source_reference(self) -> str:
        return f"{self.source_file} ({self.document_type}, updated {self.last_updated})"


class KnowledgeRetriever:
    """Embeds chunks into a vector store and retrieves relevant chunks."""

    def __init__(self, embedder: EmbeddingClient | None = None) -> None:
        self.embedder = embedder or configured_embedder()
        self.store = VectorStore(dim=_embedding_dim(self.embedder))
        self.chunk_count = 0

    def build(self, knowledge_dir: str | Path | None = None) -> "KnowledgeRetriever":
        documents = load_documents(knowledge_dir)
        chunks: List[Chunk] = chunk_documents(documents)
        vectors = self.embedder.embed_batch([chunk.text for chunk in chunks])
        self.store.add(
            vectors=vectors,
            texts=[chunk.text for chunk in chunks],
            metadatas=[chunk.metadata for chunk in chunks],
        )
        self.chunk_count = len(chunks)
        return self

    def retrieve(self, query: str, top_k: int | None = None) -> List[RetrievedChunk]:
        k = top_k or config.retrieval_top_k
        query_vector = self.embedder.embed(query)
        hits: List[SearchHit] = self.store.search(query_vector, k)
        return [_to_retrieved(hit) for hit in hits]


def _embedding_dim(embedder: EmbeddingClient) -> int:
    return len(embedder.embed("dimension probe"))


def _to_retrieved(hit: SearchHit) -> RetrievedChunk:
    meta: Dict[str, str] = hit.metadata
    return RetrievedChunk(
        text=hit.text,
        score=hit.score,
        source_file=meta.get("source_file", "unknown"),
        document_type=meta.get("document_type", "unknown"),
        department=meta.get("department", "unknown"),
        last_updated=meta.get("last_updated", "unknown"),
    )
