"""Phase 7 adaptive responder.

Deterministically re-renders a base answer according to ``StylePreferences``.
The transformations are real and inspectable, so before/after evidence is
genuine output, not a hand-written claim:

- beginner  -> annotate jargon with plain-language glosses + a plain lead-in,
- concise   -> drop parentheticals and keep the first sentence,
- detailed  -> append an extra practical detail,
- formal/casual -> adjust the lead-in tone.
"""

from __future__ import annotations

import re

from src.adaptation.preferences import StylePreferences

# Plain-language glosses for common onboarding jargon. Gloss text deliberately
# avoids other glossary keys so annotation stays single-pass and safe.
_GLOSSARY = {
    "VPN": "a secure connection to the company network",
    "SSO": "one login that works across tools",
    "authenticate": "prove who you are when signing in",
    "certificate": "a digital ID file",
    "provision": "set up for you",
    "repository": "where the team's code is stored",
}


def _simplify(text: str) -> str:
    out = text
    for term, gloss in _GLOSSARY.items():
        pattern = re.compile(rf"\b{re.escape(term)}\b", re.IGNORECASE)
        match = pattern.search(out)
        if match:
            end = match.end()
            out = f"{out[:end]} ({gloss}){out[end:]}"
    return "In plain language: " + out


def _shorten(text: str) -> str:
    without_parens = re.sub(r"\s*\([^)]*\)", "", text).strip()
    sentences = re.split(r"(?<=[.!?])\s+", without_parens)
    return sentences[0] if sentences else without_parens


def _expand(text: str) -> str:
    return (
        text + " More detail: keep the confirmation email and ticket number, since you'll "
        "need them if the request has to be traced or retried."
    )


class AdaptiveResponder:
    """Render a base answer according to the current style preferences."""

    def render(self, base_text: str, prefs: StylePreferences) -> str:
        text = base_text
        if prefs.technical_level == "beginner":
            text = _simplify(text)
        if prefs.verbosity == "concise":
            text = _shorten(text)
        elif prefs.verbosity == "detailed":
            text = _expand(text)
        if prefs.tone == "formal":
            text = "As per the onboarding guidance: " + text
        elif prefs.tone == "casual":
            text = "No worries - " + text
        return text
