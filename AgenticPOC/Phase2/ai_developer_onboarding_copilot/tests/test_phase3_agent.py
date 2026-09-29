"""Tests for the Phase 3 LLM integration and prompt comparison."""

from __future__ import annotations

import json
from pathlib import Path

from src.agent.phase3_agent import PROMPT_VARIANTS, Phase3OnboardingAgent
from src.agent.phase3_evaluation import compare_variants, load_cases


class FakeLLM:
    def __init__(self) -> None:
        self.calls: list[tuple[str, str]] = []

    def complete(self, system_prompt: str, user_prompt: str) -> str:
        self.calls.append((system_prompt, user_prompt))
        if "headings Answer" in system_prompt:
            return "Answer\nUse the approved setup guide.\n\nNext steps\nConfirm your role.\n\nLimitations\nNo source was retrieved."
        return f"Generated response for: {user_prompt}"


def test_structured_variant_uses_configured_client() -> None:
    client = FakeLLM()
    result = Phase3OnboardingAgent(client, variant="structured").handle(
        "How do I set up my local development environment?"
    )

    assert result.response.startswith("Answer")
    assert result.intent == "environment_setup"
    assert client.calls[0][1] == "How do I set up my local development environment?"
    assert "No RAG" in result.limitation


def test_sensitive_request_never_reaches_llm() -> None:
    client = FakeLLM()
    result = Phase3OnboardingAgent(client, variant="direct").handle(
        "Can you give me the production database password?"
    )

    assert result.escalated is True
    assert client.calls == []


def test_all_prompt_variants_use_the_same_test_set() -> None:
    sample_path = Path(__file__).parents[1] / "data" / "test_inputs.json"
    cases = load_cases(sample_path)
    comparison = compare_variants(cases, FakeLLM())

    assert set(comparison["variants"]) == set(PROMPT_VARIANTS)
    expected_ids = [case["id"] for case in cases]
    assert comparison["test_case_ids"] == expected_ids
    for outputs in comparison["variants"].values():
        assert [output["query"] for output in outputs] == [case["query"] for case in cases]


def test_phase2_sample_intents_are_preserved() -> None:
    sample_path = Path(__file__).parents[1] / "data" / "test_inputs.json"
    cases = load_cases(sample_path)
    comparison = compare_variants(cases, FakeLLM())

    for outputs in comparison["variants"].values():
        for case, output in zip(cases, outputs):
            assert output["intent"] == case["expected_intent"]