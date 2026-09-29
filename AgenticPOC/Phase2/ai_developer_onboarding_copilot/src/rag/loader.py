"""Load approved knowledge documents and parse their metadata.

Documents live under ``knowledge/raw`` and start with a simple ``---`` fenced
metadata block. Only the standard library is used, so no YAML dependency is
required for the capstone.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List

from src.config import config

# Metadata keys defined by the blueprint knowledge base section.
METADATA_KEYS = (
    "source_file",
    "document_type",
    "department",
    "role",
    "access_level",
    "last_updated",
)


@dataclass
class Document:
    """A loaded knowledge document with its metadata and body text."""

    path: str
    metadata: Dict[str, str] = field(default_factory=dict)
    text: str = ""


def _parse_front_matter(raw: str) -> tuple[Dict[str, str], str]:
    """Split a leading ``---`` metadata block from the document body."""
    lines = raw.splitlines()
    if not lines or lines[0].strip() != "---":
        return {}, raw

    metadata: Dict[str, str] = {}
    body_start = len(lines)
    for index in range(1, len(lines)):
        if lines[index].strip() == "---":
            body_start = index + 1
            break
        if ":" in lines[index]:
            key, _, value = lines[index].partition(":")
            metadata[key.strip()] = value.strip()

    body = "\n".join(lines[body_start:]).strip()
    return metadata, body


def load_documents(knowledge_dir: str | Path | None = None) -> List[Document]:
    """Load all supported documents from the knowledge directory."""
    directory = Path(knowledge_dir or config.knowledge_dir)
    if not directory.exists():
        raise FileNotFoundError(f"Knowledge directory not found: {directory}")

    documents: List[Document] = []
    for path in sorted(directory.glob("*")):
        if path.suffix.lower() not in {".md", ".txt"}:
            continue
        raw = path.read_text(encoding="utf-8")
        metadata, body = _parse_front_matter(raw)
        metadata.setdefault("source_file", path.name)
        documents.append(Document(path=str(path), metadata=metadata, text=body))

    if not documents:
        raise ValueError(f"No knowledge documents found in {directory}")
    return documents
