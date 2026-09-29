"""Phase 7 tests: feedback classification, storage, analysis, and adaptation.

Run with pytest if available, otherwise the inline harness at the bottom runs
the same assertions with only the standard library.
"""

from __future__ import annotations

import os
import tempfile

from src.adaptation.feedback import classify_feedback
from src.adaptation.feedback_store import FeedbackStore
from src.adaptation.preferences import analyze
from src.agent.phase7_agent import Phase7AdaptiveAgent


def _store() -> FeedbackStore:
    return FeedbackStore(os.path.join(tempfile.mkdtemp(), "feedback.json"))


def test_classify_feedback() -> None:
    assert classify_feedback("The answer is too technical.") == "simplify"
    assert classify_feedback("That was too long.") == "shorten"
    assert classify_feedback("Please add more detail.") == "expand"
    assert classify_feedback("Nice weather today") is None


def test_store_persists_and_ignores_unknown() -> None:
    store = _store()
    assert store.add("too technical") is not None
    assert store.add("totally unrelated comment") is None
    assert len(store.all()) == 1


def test_analyze_latest_wins_per_dimension() -> None:
    store = _store()
    store.add("too technical")   # simplify -> technical_level beginner
    store.add("too long")        # shorten -> verbosity concise
    prefs = analyze(store.all())
    assert prefs.technical_level == "beginner"
    assert prefs.verbosity == "concise"


def test_technical_feedback_makes_answer_beginner_friendly() -> None:
    agent = Phase7AdaptiveAgent(store=_store())
    comparison = agent.compare("How do I get VPN access?", ["The answer is too technical."])
    assert comparison.prefs_before.technical_level == "standard"
    assert comparison.prefs_after.technical_level == "beginner"
    # Real evidence: the after-text gains a plain-language lead-in and a jargon gloss.
    assert comparison.before != comparison.after
    assert "In plain language:" in comparison.after
    assert "secure connection to the company network" in comparison.after


def test_verbose_feedback_makes_answer_concise() -> None:
    agent = Phase7AdaptiveAgent(store=_store())
    comparison = agent.compare("How do I get VPN access?", ["That was too long."])
    assert comparison.prefs_after.verbosity == "concise"
    # Concise output is shorter and drops later sentences.
    assert len(comparison.after) < len(comparison.before)
    assert comparison.after.count(".") <= 1


def test_unknown_feedback_does_not_change_behaviour() -> None:
    agent = Phase7AdaptiveAgent(store=_store())
    before = agent.answer("How do I get VPN access?").rendered
    result = agent.record_feedback("The weather is nice")
    after = agent.answer("How do I get VPN access?").rendered
    assert result.stored is False
    assert before == after


if __name__ == "__main__":
    tests = [
        test_classify_feedback,
        test_store_persists_and_ignores_unknown,
        test_analyze_latest_wins_per_dimension,
        test_technical_feedback_makes_answer_beginner_friendly,
        test_verbose_feedback_makes_answer_concise,
        test_unknown_feedback_does_not_change_behaviour,
    ]
    passed = 0
    for test in tests:
        try:
            test()
            passed += 1
            print(f"PASS {test.__name__}")
        except AssertionError as exc:
            print(f"FAIL {test.__name__}: {exc}")
    print(f"\n{passed}/{len(tests)} Phase 7 tests passed")
