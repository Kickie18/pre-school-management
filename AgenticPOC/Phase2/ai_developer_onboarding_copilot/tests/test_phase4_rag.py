"""Tests for the Phase 4 knowledge base and retrieval-augmented generation."""

from __future__ import annotations

from pathlib import Path

import pytest

from src.agent.phase4_agent import NO_ANSWER_MESSAGE, Phase4RAGAgent
from src.rag.chunker import chunk_documents, chunk_text
from src.rag.embeddings import HashingEmbedder
from src.rag.evaluation import evaluate_retrieval, load_eval
from src.rag.loader import METADATA_KEYS, load_documents
from src.rag.retriever import KnowledgeRetriever

PROJECT_ROOT = Path(__file__).parents[1]
KNOWLEDGE_DIR = PROJECT_ROOT / "knowledge" / "raw"
EVAL_FILE = PROJECT_ROOT / "data" / "phase4_eval.json"


class EchoContextLLM:
    """Deterministic LLM double that grounds its reply in the given context."""

    def __init__(self) -> None:
        self.calls: list[tuple[str, str]] = []

    def complete(self, system_prompt: str, user_prompt: str) -> str:
        self.calls.append((system_prompt, user_prompt))
        return "Grounded answer derived from approved context."


@pytest.fixture(scope="module")
def retriever() -> KnowledgeRetriever:
    return KnowledgeRetriever(embedder=HashingEmbedder()).build(KNOWLEDGE_DIR)


def test_all_twelve_documents_load_with_metadata() -> None:
    documents = load_documents(KNOWLEDGE_DIR)
    assert len(documents) == 12
    for document in documents:
        for key in METADATA_KEYS:
            assert key in document.metadata, (document.path, key)


def test_chunking_respects_size_and_overlap() -> None:
    text = "abcdefghij" * 20  # 200 characters
    chunks = chunk_text(text, chunk_size=50, overlap=10)
    assert all(len(chunk) <= 50 for chunk in chunks)
    assert len(chunks) > 1


def test_chunk_documents_carries_metadata() -> None:
    documents = load_documents(KNOWLEDGE_DIR)
    chunks = chunk_documents(documents, chunk_size=200, overlap=20)
    assert chunks
    assert all(chunk.metadata.get("source_file") for chunk in chunks)


def test_semantic_retrieval_returns_expected_source(retriever: KnowledgeRetriever) -> None:
    results = retriever.retrieve("How do I request Git repository access?", top_k=4)
    assert results
    sources = [chunk.source_file for chunk in results]
    assert "access_request_sops.md" in sources


def test_grounded_answer_includes_sources(retriever: KnowledgeRetriever) -> None:
    agent = Phase4RAGAgent(retriever=retriever, llm_client=EchoContextLLM())
    result = agent.answer("How do I set up my local development environment?")
    assert result.grounded is True
    assert result.escalated is False
    assert result.sources
    assert any("environment_setup.md" in source for source in result.sources)


def test_missing_information_is_flagged(retriever: KnowledgeRetriever) -> None:
    agent = Phase4RAGAgent(
        retriever=retriever, llm_client=EchoContextLLM(), min_score=0.99
    )
    # Passes the baseline router but is absent from the knowledge base, so it
    # exercises the retrieval missing-information branch (not baseline escalation).
    result = agent.answer("How do I book a badminton court in the office gym?")
    assert result.grounded is False
    assert result.escalated is True
    assert result.answer == NO_ANSWER_MESSAGE


def test_sensitive_request_never_retrieves(retriever: KnowledgeRetriever) -> None:
    llm = EchoContextLLM()
    agent = Phase4RAGAgent(retriever=retriever, llm_client=llm)
    result = agent.answer("Can you give me the production database password?")
    assert result.escalated is True
    assert result.grounded is False
    assert llm.calls == []


def test_retrieval_evaluation_reports_hits(retriever: KnowledgeRetriever) -> None:
    eval_data = load_eval(EVAL_FILE)
    report = evaluate_retrieval(retriever, eval_data)
    assert 0.0 <= report["hit_at_k"] <= 1.0
    assert report["hit_at_k"] >= 0.5
    assert report["no_answer_accuracy"] >= 0.5
