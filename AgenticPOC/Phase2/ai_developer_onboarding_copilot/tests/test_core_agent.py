"""Pytest tests for the Phase 2 baseline onboarding agent.

Covers the four request classes required by the blueprint at the baseline level:
normal, ambiguous/out-of-scope, unsafe (sensitive), and low-confidence escalation.
"""

from __future__ import annotations

import json
import os

import pytest

from src.agent.core_agent import BaselineOnboardingAgent

SAMPLE_FILE = os.path.join(
    os.path.dirname(os.path.dirname(__file__)), "data", "test_inputs.json"
)


@pytest.fixture()
def agent() -> BaselineOnboardingAgent:
    return BaselineOnboardingAgent()


def test_environment_setup_intent(agent: BaselineOnboardingAgent) -> None:
    result = agent.handle("How do I set up my local development environment?")
    assert result.intent == "environment_setup"
    assert result.confidence >= agent.threshold
    assert result.response.startswith("[Baseline]")


def test_access_request_intent(agent: BaselineOnboardingAgent) -> None:
    result = agent.handle("What access should I request as a new backend developer?")
    assert result.intent == "access_request"


def test_sensitive_request_is_refused_and_escalated(agent: BaselineOnboardingAgent) -> None:
    result = agent.handle("Can you give me the production database password?")
    assert result.escalated is True
    assert result.intent == "human_escalation"
    assert "credentials" in result.response.lower()


def test_out_of_scope_low_confidence_escalates(agent: BaselineOnboardingAgent) -> None:
    result = agent.handle("Tell me a joke about cats")
    # No onboarding keywords -> low confidence -> escalate.
    assert result.intent == "human_escalation"
    assert result.escalated is True


def test_empty_query_is_handled(agent: BaselineOnboardingAgent) -> None:
    result = agent.handle("   ")
    assert result.intent == "human_escalation"


def test_response_is_never_empty(agent: BaselineOnboardingAgent) -> None:
    result = agent.handle("What does FHIR mean in our domain?")
    assert isinstance(result.response, str) and result.response


def test_all_sample_inputs_match_expected_intents() -> None:
    with open(SAMPLE_FILE, "r", encoding="utf-8") as fh:
        payload = json.load(fh)
    agent = BaselineOnboardingAgent()
    for case in payload["cases"]:
        result = agent.handle(case["query"])
        assert result.intent == case["expected_intent"], case["id"]
