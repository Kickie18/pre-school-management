"""Phase 7 user feedback model and classifier.

Feedback is free text such as "the answer is too technical". ``classify_feedback``
maps it to a normalized *signal* that later drives a style adjustment. Only a
fixed, auditable set of signals is supported so behaviour changes are explainable
and never fabricated.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Optional

# Ordered signal rules: the first rule whose pattern matches wins.
_SIGNAL_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("simplify", ("too technical", "too complex", "too complicated", "jargon",
                  "confusing", "hard to understand", "beginner")),
    ("expand", ("too brief", "too short", "more detail", "not enough detail",
                "need more", "too vague")),
    ("shorten", ("too long", "too verbose", "too wordy", "shorten", "tl;dr",
                 "too much text")),
    ("formalize", ("too casual", "too informal", "unprofessional")),
    ("casual", ("too formal", "too stiff", "too dry")),
]


@dataclass
class Feedback:
    timestamp: str
    query: Optional[str]
    text: str
    signal: str


def classify_feedback(text: str) -> Optional[str]:
    """Return the normalized signal for a feedback string, or None if unknown."""
    lowered = text.lower()
    for signal, phrases in _SIGNAL_RULES:
        for phrase in phrases:
            if re.search(rf"\b{re.escape(phrase)}", lowered):
                return signal
    return None
