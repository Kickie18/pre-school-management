"""Phase 8 error taxonomy.

A small, explicit hierarchy so each failure surface (RAG, LLM, tool) can be
caught and handled with a specific graceful message instead of leaking a raw
stack trace to the user.
"""

from __future__ import annotations


class CopilotError(Exception):
    """Base class for all handled copilot failures."""


class ConfigError(CopilotError):
    """Invalid or missing configuration."""


class RAGFailure(CopilotError):
    """Retrieval or knowledge-base initialization failed."""


class LLMFailure(CopilotError):
    """The language model call failed (timeout, network, provider error)."""


class ToolFailure(CopilotError):
    """A tool could not complete its action."""
