"""Phase 8 LLM client selection with an offline fallback.

Chooses the configured OpenAI-compatible client when an API key is present,
otherwise an offline grounded responder so the whole app runs in a clean
environment with no network access. Also exposes a client that always fails,
used to exercise LLM failure handling.
"""

from __future__ import annotations

from src.agent.phase3_agent import LLMClient, configured_client
from src.config import config
from src.runtime.errors import LLMFailure


class GroundedExtractiveLLM:
    """Offline responder that answers strictly from the provided context."""

    def complete(self, system_prompt: str, user_prompt: str) -> str:
        marker = "Approved context:\n"
        if marker not in user_prompt:
            return "No approved context was provided."
        context = user_prompt.split(marker, 1)[1]
        citation = "the approved documentation"
        for line in context.splitlines():
            if line.startswith("[Source:"):
                citation = line[len("[Source:") :].rstrip("]").strip()
                break
        body = "\n".join(
            line
            for line in context.splitlines()
            if not line.startswith("[Source:")
            and not line.startswith("#")
            and not line.startswith(">")
        ).strip()
        sentences = [s.strip() for s in body.replace("\n", " ").split(".") if s.strip()]
        snippet = ". ".join(sentences[:2]).strip()
        if snippet and not snippet.endswith("."):
            snippet += "."
        return f"Based on the approved documentation: {snippet} (Source: {citation})"


class FailingLLM:
    """A client that always raises, to demonstrate LLM failure handling."""

    def complete(self, system_prompt: str, user_prompt: str) -> str:
        raise LLMFailure("simulated LLM provider outage")


def default_llm_client() -> LLMClient:
    """Configured client when a key is set, else the offline responder."""
    if config.llm_provider == "openai_compatible" and config.llm_api_key:
        return configured_client()
    return GroundedExtractiveLLM()
