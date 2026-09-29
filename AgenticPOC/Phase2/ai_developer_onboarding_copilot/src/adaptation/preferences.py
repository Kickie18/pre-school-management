"""Phase 7 style preferences and feedback analysis.

Turns a chronological list of feedback into a ``StylePreferences`` value across
three independent dimensions. The rule is deterministic: for each dimension, the
most recent relevant feedback wins, so behaviour can be adjusted and re-adjusted
over time.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable

from src.adaptation.feedback import Feedback


@dataclass
class StylePreferences:
    technical_level: str = "standard"  # standard | beginner | expert
    verbosity: str = "standard"        # standard | concise | detailed
    tone: str = "neutral"              # neutral | formal | casual

    def describe(self) -> str:
        return (
            f"technical_level={self.technical_level}, "
            f"verbosity={self.verbosity}, tone={self.tone}"
        )


# Each signal adjusts exactly one dimension.
_SIGNAL_EFFECT = {
    "simplify": ("technical_level", "beginner"),
    "expand": ("verbosity", "detailed"),
    "shorten": ("verbosity", "concise"),
    "formalize": ("tone", "formal"),
    "casual": ("tone", "casual"),
}


def analyze(feedbacks: Iterable[Feedback]) -> StylePreferences:
    """Derive current preferences; latest feedback per dimension wins."""
    prefs = StylePreferences()
    for fb in feedbacks:
        effect = _SIGNAL_EFFECT.get(fb.signal)
        if effect:
            setattr(prefs, effect[0], effect[1])
    return prefs
