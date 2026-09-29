"""Chunk documents into overlapping character windows with carried metadata."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List

from src.config import config
from src.rag.loader import Document


@dataclass
class Chunk:
    """A retrievable text chunk plus the metadata of its source document."""

    chunk_id: str
    text: str
    metadata: Dict[str, str] = field(default_factory=dict)


def chunk_text(text: str, chunk_size: int, overlap: int) -> List[str]:
    """Split text into overlapping windows of ``chunk_size`` characters."""
    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")
    if overlap < 0 or overlap >= chunk_size:
        raise ValueError("overlap must be >= 0 and < chunk_size")

    text = text.strip()
    if not text:
        return []

    step = chunk_size - overlap
    chunks: List[str] = []
    for start in range(0, len(text), step):
        window = text[start : start + chunk_size].strip()
        if window:
            chunks.append(window)
        if start + chunk_size >= len(text):
            break
    return chunks


def chunk_documents(
    documents: List[Document],
    chunk_size: int | None = None,
    overlap: int | None = None,
) -> List[Chunk]:
    """Chunk every document, preserving and extending its metadata."""
    size = chunk_size or config.chunk_size
    over = config.chunk_overlap if overlap is None else overlap

    chunks: List[Chunk] = []
    for document in documents:
        pieces = chunk_text(document.text, size, over)
        for index, piece in enumerate(pieces):
            metadata = dict(document.metadata)
            metadata["chunk_index"] = str(index)
            source = metadata.get("source_file", document.path)
            chunks.append(
                Chunk(chunk_id=f"{source}#{index}", text=piece, metadata=metadata)
            )
    return chunks
