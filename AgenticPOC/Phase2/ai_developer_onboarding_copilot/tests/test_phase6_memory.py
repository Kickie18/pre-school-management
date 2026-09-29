"""Phase 6 tests: conversation memory, context, planning, safety, and reset.

Run with pytest if available, otherwise the inline harness at the bottom runs
the same assertions with only the standard library.
"""

from __future__ import annotations

import os
import tempfile

from src.agent.phase6_agent import Phase6MemoryAgent
from src.memory.session_memory import SessionMemory, contains_sensitive
from src.planning.onboarding_planner import build_plan


def _agent() -> Phase6MemoryAgent:
    state = os.path.join(tempfile.mkdtemp(), "phase6_state.json")
    return Phase6MemoryAgent(state_path=state)


def test_build_plan_and_next_action() -> None:
    plan = build_plan("backend developer", [
        {"id": "it_setup", "title": "IT setup"},
        {"id": "git_access", "title": "Git access"},
    ])
    assert plan.next_action().task_id == "it_setup"
    assert plan.mark_completed("it_setup") is True
    assert plan.next_action().task_id == "git_access"
    assert [s.task_id for s in plan.completed()] == ["it_setup"]


def test_role_declaration_creates_checklist() -> None:
    agent = _agent()
    result = agent.handle("I joined as a backend developer.")
    assert result.action == "start_onboarding"
    assert agent.memory.context.role == "backend developer"
    assert len(agent.memory.context.plan.steps) == 5
    assert result.memory_after["next"] == "it_setup"


def test_progress_update_marks_task() -> None:
    agent = _agent()
    agent.handle("I joined as a backend developer.")
    result = agent.handle("I completed Git access.")
    assert result.action == "record_progress"
    assert "git_access" in agent.memory.context.plan.snapshot()["completed"]


def test_recommend_next_uses_stored_state() -> None:
    agent = _agent()
    agent.handle("I joined as a backend developer.")
    agent.handle("I completed IT setup.")
    agent.handle("I completed Git access.")
    result = agent.handle("What should I do next?")
    assert result.action == "recommend_next"
    # After it_setup and git_access, the next backend step is db_access.
    assert "development database access" in result.response.lower()


def test_full_multi_turn_flow() -> None:
    agent = _agent()
    r1 = agent.handle("I joined as a backend developer.")
    r2 = agent.handle("I completed Git access.")
    r3 = agent.handle("What should I do next?")
    assert r1.memory_before["role"] is None
    assert r1.memory_after["role"] == "backend developer"
    assert "git_access" in r2.memory_after["completed"]
    assert r3.action == "recommend_next"


def test_secrets_are_never_stored() -> None:
    agent = _agent()
    result = agent.handle("My API key is abcd-1234, remember it.")
    assert result.action == "refuse_sensitive"
    assert result.escalated is True
    # The stored user turn must be redacted, not the raw secret.
    stored = [t.content for t in agent.memory.conversation.turns]
    assert all("abcd-1234" not in c for c in stored)
    assert any("REDACTED" in c for c in stored)
    assert contains_sensitive("here is my password") is True


def test_memory_reset_clears_state() -> None:
    agent = _agent()
    agent.handle("I joined as a backend developer.")
    result = agent.handle("Please reset my onboarding memory.")
    assert result.action == "reset_memory"
    assert agent.memory.context.role is None
    assert agent.memory.snapshot()["completed"] == []


def test_next_without_context_asks_for_role() -> None:
    agent = _agent()
    result = agent.handle("What should I do next?")
    assert result.action == "next_no_context"


if __name__ == "__main__":
    tests = [
        test_build_plan_and_next_action,
        test_role_declaration_creates_checklist,
        test_progress_update_marks_task,
        test_recommend_next_uses_stored_state,
        test_full_multi_turn_flow,
        test_secrets_are_never_stored,
        test_memory_reset_clears_state,
        test_next_without_context_asks_for_role,
    ]
    passed = 0
    for test in tests:
        try:
            test()
            passed += 1
            print(f"PASS {test.__name__}")
        except AssertionError as exc:
            print(f"FAIL {test.__name__}: {exc}")
    print(f"\n{passed}/{len(tests)} Phase 6 tests passed")
