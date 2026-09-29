"""Phase 8 service facade for deployment readiness.

A single entry point the CLI and Streamlit UI both use. It wraps the Phase 4
grounded-answer path and the Phase 5 tools with:

- latency measurement on every call,
- structured, secret-safe logging of each event,
- graceful handling of RAG, LLM, and tool failures (no stack traces to users).

Failures are converted into a degraded ``ServiceResponse`` with a friendly
message, so the UI can always render something sensible.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import List, Optional

from src.agent.phase4_agent import Phase4RAGAgent
from src.logger_setup import redact
from src.rag.retriever import KnowledgeRetriever
from src.runtime.latency import measure
from src.runtime.offline_llm import default_llm_client
from src.runtime.structured_logging import get_structured_logger, log_event
from src.tools.onboarding_tools import build_registry

_RAG_DOWN_MESSAGE = (
    "The knowledge base is temporarily unavailable, so I can't look up an answer "
    "right now. Please try again shortly or contact your onboarding SME."
)
_ANSWER_ERROR_MESSAGE = (
    "Something went wrong while answering that. The team has been notified; please "
    "try again shortly."
)
_TOOL_ERROR_MESSAGE = (
    "I couldn't complete that action just now. Please try again, or contact the "
    "responsible team if it keeps happening."
)


@dataclass
class ServiceResponse:
    query: str
    answer: str
    sources: List[str] = field(default_factory=list)
    latency_ms: float = 0.0
    degraded: bool = False
    error: Optional[str] = None


class CopilotService:
    """Unified, failure-tolerant facade over the copilot's answer + tool paths."""

    def __init__(self, retriever=None, llm_client=None) -> None:
        self.logger = get_structured_logger("service")
        self.registry = build_registry()
        self.llm_client = llm_client or default_llm_client()

        # RAG initialization is a failure surface: degrade instead of crashing.
        self.rag_available = True
        self.retriever = retriever
        try:
            if self.retriever is None:
                self.retriever = KnowledgeRetriever().build()
            self.rag_agent: Optional[Phase4RAGAgent] = Phase4RAGAgent(
                self.retriever, self.llm_client
            )
        except Exception as exc:  # noqa: BLE001 - degrade on any init failure
            self.rag_available = False
            self.rag_agent = None
            log_event(
                self.logger, "rag_init_failed", level=logging.ERROR, error=str(exc)
            )

    def ask(self, query: str) -> ServiceResponse:
        """Answer a question with latency, logging, and graceful degradation."""
        with measure() as timed:
            if not self.rag_available or self.rag_agent is None:
                response = ServiceResponse(
                    query=query,
                    answer=_RAG_DOWN_MESSAGE,
                    degraded=True,
                    error="rag_unavailable",
                )
            else:
                try:
                    result = self.rag_agent.answer(query)
                    response = ServiceResponse(
                        query=query,
                        answer=result.answer,
                        sources=result.sources,
                        degraded=result.escalated,
                    )
                except Exception as exc:  # noqa: BLE001 - RAG/LLM runtime failure
                    log_event(
                        self.logger,
                        "answer_failed",
                        level=logging.ERROR,
                        error=str(exc),
                    )
                    response = ServiceResponse(
                        query=query,
                        answer=_ANSWER_ERROR_MESSAGE,
                        degraded=True,
                        error=str(exc),
                    )
        response.latency_ms = timed.elapsed_ms
        log_event(
            self.logger,
            "answer",
            query=redact(query),
            latency_ms=response.latency_ms,
            degraded=response.degraded,
            sources=response.sources,
            error=response.error,
        )
        return response

    def run_tool(self, name: str, **kwargs) -> ServiceResponse:
        """Execute a Phase 5 tool with latency + graceful failure handling."""
        with measure() as timed:
            result = self.registry.execute(name, **kwargs)
        degraded = not result.success
        answer = _TOOL_ERROR_MESSAGE if degraded else "ok"
        log_event(
            self.logger,
            "tool",
            level=logging.ERROR if degraded else logging.INFO,
            tool=name,
            success=result.success,
            latency_ms=timed.elapsed_ms,
            error=result.error or None,
        )
        return ServiceResponse(
            query=name,
            answer=answer,
            sources=result.used_sources,
            latency_ms=timed.elapsed_ms,
            degraded=degraded,
            error=result.error or None,
        )
