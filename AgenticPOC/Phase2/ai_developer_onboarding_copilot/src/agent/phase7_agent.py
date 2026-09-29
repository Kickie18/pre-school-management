"""Phase 7 adaptive-behaviour agent.

Ties together feedback capture, storage, analysis, and behaviour adjustment:

- ``answer`` renders a base onboarding answer using the CURRENT learned
  preferences (analyzed from stored feedback),
- ``record_feedback`` classifies and stores feedback and reports the preference
  change (before -> after),
- ``compare`` runs the same question before and after the current preferences to
  produce genuine before/after evidence.

It builds on the Phase 7 adaptation layer and does not implement Phase 8.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import List, Optional

from src.adaptation.feedback_store import FeedbackStore
from src.adaptation.preferences import StylePreferences, analyze
from src.adaptation.responder import AdaptiveResponder

# Small deterministic content bank so answers are stable and multi-sentence,
# which makes the style transformations observable.
_CONTENT: list[tuple[tuple[str, ...], str]] = [
    (
        ("vpn", "access", "network", "connect"),
        "To request VPN access, open an access request in the IT portal and authenticate "
        "with SSO. IT will provision a certificate for the VPN client, which you install to "
        "reach the internal network. Approval involves your manager and the IT helpdesk.",
    ),
    (
        ("git", "repository", "repo", "code"),
        "To get repository access, submit a Git access request and have your manager approve "
        "it. Once approved, IT will provision your account and you can clone the repository "
        "over SSO. Configure your SSH key to push changes.",
    ),
]

_DEFAULT_ANSWER = (
    "Onboarding requests generally start with an access request in the IT portal, followed by "
    "manager approval and setup by the IT helpdesk."
)


@dataclass
class AdaptiveAnswer:
    query: str
    base: str
    rendered: str
    prefs: StylePreferences


@dataclass
class FeedbackResult:
    text: str
    signal: Optional[str]
    prefs_before: StylePreferences
    prefs_after: StylePreferences
    stored: bool = False


@dataclass
class Comparison:
    query: str
    before: str
    after: str
    prefs_before: StylePreferences
    prefs_after: StylePreferences
    feedback: List[str] = field(default_factory=list)


class Phase7AdaptiveAgent:
    """Answer onboarding questions and adapt style from stored feedback."""

    def __init__(
        self,
        store: FeedbackStore,
        responder: AdaptiveResponder | None = None,
    ) -> None:
        self.store = store
        self.responder = responder or AdaptiveResponder()

    def current_preferences(self) -> StylePreferences:
        return analyze(self.store.all())

    def base_answer(self, query: str) -> str:
        lowered = query.lower()
        for keywords, text in _CONTENT:
            if any(k in lowered for k in keywords):
                return text
        return _DEFAULT_ANSWER

    def answer(self, query: str) -> AdaptiveAnswer:
        base = self.base_answer(query)
        prefs = self.current_preferences()
        return AdaptiveAnswer(query, base, self.responder.render(base, prefs), prefs)

    def record_feedback(self, text: str, query: Optional[str] = None) -> FeedbackResult:
        before = self.current_preferences()
        stored = self.store.add(text, query=query)
        after = self.current_preferences()
        return FeedbackResult(
            text=text,
            signal=stored.signal if stored else None,
            prefs_before=before,
            prefs_after=after,
            stored=stored is not None,
        )

    def compare(self, query: str, feedback_texts: List[str]) -> Comparison:
        """Answer before feedback, apply feedback, and answer again."""
        before = self.answer(query)
        applied: List[str] = []
        for text in feedback_texts:
            result = self.record_feedback(text, query=query)
            if result.stored:
                applied.append(f"{text} -> {result.signal}")
        after = self.answer(query)
        return Comparison(
            query=query,
            before=before.rendered,
            after=after.rendered,
            prefs_before=before.prefs,
            prefs_after=after.prefs,
            feedback=applied,
        )
