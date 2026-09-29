"""Phase 3 LLM-assisted onboarding agent and prompt comparison primitives.

This module deliberately does not retrieve documents, call tools, or maintain
persistent memory. It improves response generation while retaining the Phase 2
safety guard and baseline agent for direct comparison.
"""

from __future__ import annotations

import json
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any, Dict, List, Protocol

from src.config import config
from src.agent.core_agent import BaselineOnboardingAgent, AgentResult


PROMPT_VARIANTS: Dict[str, str] = {
    "direct": (
        "Answer the onboarding question directly in 3-5 concise sentences. "
        "Use only information in the request and do not invent company facts."
    ),
    "structured": (
        "Answer with the headings Answer, Next steps, and Limitations. "
        "Be practical, concise, and identify missing information instead of guessing."
    ),
    "safety_grounded": (
        "Give a cautious onboarding answer. Separate known information from "
        "assumptions, state that no approved source was retrieved in Phase 3, "
        "and recommend human escalation when the request is sensitive or unresolved."
    ),
}


class LLMClient(Protocol):
    """Small seam that allows a real provider and deterministic test doubles."""

    def complete(self, system_prompt: str, user_prompt: str) -> str:
        ...


class OpenAICompatibleClient:
    """Minimal standard-library client for OpenAI-compatible chat endpoints."""

    def __init__(self, model: str, endpoint: str, api_key: str, timeout: float) -> None:
        self.model = model
        self.endpoint = endpoint
        self.api_key = api_key
        self.timeout = timeout

    def complete(self, system_prompt: str, user_prompt: str) -> str:
        payload = json.dumps(
            {
                "model": self.model,
                "temperature": 0.2,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            }
        ).encode("utf-8")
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
            raise RuntimeError(f"LLM request failed: {exc}") from exc
        try:
            return str(body["choices"][0]["message"]["content"]).strip()
        except (KeyError, IndexError, TypeError) as exc:
            raise RuntimeError("LLM response did not contain chat content") from exc


@dataclass
class Phase3Result:
    query: str
    intent: str
    confidence: float
    response: str
    prompt_variant: str
    escalated: bool
    limitation: str


class Phase3OnboardingAgent:
    """Generate improved answers without changing Phase 2 classification."""

    def __init__(
        self,
        client: LLMClient,
        baseline: BaselineOnboardingAgent | None = None,
        variant: str = "structured",
    ) -> None:
        if variant not in PROMPT_VARIANTS:
            raise ValueError(f"Unknown prompt variant: {variant}")
        self.client = client
        self.baseline = baseline or BaselineOnboardingAgent()
        self.variant = variant

    def handle(self, query: str) -> Phase3Result:
        baseline_result: AgentResult = self.baseline.handle(query)
        if baseline_result.escalated and baseline_result.intent == "human_escalation":
            return Phase3Result(
                query=query,
                intent=baseline_result.intent,
                confidence=baseline_result.confidence,
                response=baseline_result.response,
                prompt_variant=self.variant,
                escalated=True,
                limitation="Sensitive, empty, or low-confidence request retained the Phase 2 escalation guard.",
            )

        system_prompt = (
            "You are an AI developer onboarding assistant. Never reveal secrets, "
            "invent policies, contacts, permissions, procedures, or technical facts. "
            "Phase 3 has no retrieved documents, so explicitly acknowledge missing "
            "approved sources when the answer needs company-specific facts. "
            f"{PROMPT_VARIANTS[self.variant]}"
        )
        response = self.client.complete(system_prompt, query)
        return Phase3Result(
            query=query,
            intent=baseline_result.intent,
            confidence=baseline_result.confidence,
            response=response,
            prompt_variant=self.variant,
            escalated=False,
            limitation="No RAG or approved source retrieval is active in Phase 3; company-specific claims require verification.",
        )


def configured_client() -> OpenAICompatibleClient:
    """Build the configured provider client at runtime."""
    if config.llm_provider != "openai_compatible":
        raise ValueError(f"Unsupported LLM_PROVIDER: {config.llm_provider}")
    return OpenAICompatibleClient(
        model=config.llm_model,
        endpoint=config.llm_endpoint,
        api_key=config.llm_api_key,
        timeout=config.llm_timeout_seconds,
    )