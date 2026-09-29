"""Tests for Phase 5 tools, tool selection, and graceful failure recovery."""

from __future__ import annotations

from pathlib import Path

import pytest

from src.agent.phase5_agent import Phase5ToolAgent
from src.tools.onboarding_tools import (
    build_registry,
    find_department_contact,
    get_onboarding_checklist,
    get_request_checklist,
    update_onboarding_progress,
)


@pytest.fixture()
def agent(tmp_path: Path) -> Phase5ToolAgent:
    return Phase5ToolAgent(state_path=str(tmp_path / "state.json"))


def test_registry_registers_all_tools() -> None:
    registry = build_registry()
    assert registry.names() == [
        "find_department_contact",
        "get_onboarding_checklist",
        "get_request_checklist",
        "update_onboarding_progress",
    ]


def test_onboarding_checklist_known_and_unknown_role() -> None:
    known = get_onboarding_checklist("backend developer")
    assert known.success and known.data["role"] == "backend developer"
    assert any(task["id"] == "git_access" for task in known.data["tasks"])

    unknown = get_onboarding_checklist("astronaut")
    assert unknown.success and unknown.data["role"] == "default"


def test_request_checklist_alias_and_failure() -> None:
    ok = get_request_checklist("database access")
    assert ok.success
    assert ok.data["request_type"] == "development database access"
    assert "environment (dev or test)" in ok.data["required_information"]

    fail = get_request_checklist("time machine access")
    assert fail.success is False and fail.error


def test_department_contact_known_and_failure() -> None:
    ok = find_department_contact("security")
    assert ok.success and ok.data["department"] == "Security"
    assert ok.data["channel"].endswith("ticket queue")

    fail = find_department_contact("Legal")
    assert fail.success is False and "Legal" in fail.error


def test_update_progress_persists(tmp_path: Path) -> None:
    state = tmp_path / "state.json"
    result = update_onboarding_progress("git access", "completed", state_path=str(state))
    assert result.success
    assert result.data["task_id"] == "git_access"
    assert result.data["status"] == "completed"
    assert state.exists()

    fail = update_onboarding_progress("teleporter", "completed", state_path=str(state))
    assert fail.success is False


def test_example_queries_select_expected_tools(agent: Phase5ToolAgent) -> None:
    expectations = {
        "What access should I request as a new backend developer?": "get_onboarding_checklist",
        "What should I complete during my first week?": "get_onboarding_checklist",
        "Who handles security access?": "find_department_contact",
        "What information is required for a database access request?": "get_request_checklist",
        "Mark Git access as completed.": "update_onboarding_progress",
    }
    for query, expected_tool in expectations.items():
        result = agent.handle(query)
        assert result.tool == expected_tool, query
        assert result.tool_result is not None and result.tool_result.success
        assert result.escalated is False
        assert result.response


def test_failed_tool_call_recovers_gracefully(agent: Phase5ToolAgent) -> None:
    result = agent.handle("Who do I contact in the Legal department?")
    # Legal is not a supported department; the tool runs, fails, and the agent recovers.
    assert result.tool == "find_department_contact"
    assert result.tool_result is not None and result.tool_result.success is False
    assert result.escalated is True
    assert "escalate" in result.response.lower()


def test_sensitive_request_runs_no_tool(agent: Phase5ToolAgent) -> None:
    result = agent.handle("Can you give me the production database password?")
    assert result.escalated is True
    assert result.tool is None
