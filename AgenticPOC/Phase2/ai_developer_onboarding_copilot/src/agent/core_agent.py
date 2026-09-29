"""Phase 2 baseline onboarding agent.

This is intentionally the SIMPLEST possible working agent so the capstone can
demonstrate the onboarding problem *before* adding the LLM, RAG, tools, memory,
and multi-agent layers in later phases.

How the baseline works
----------------------
1. Accept a user onboarding question (a plain string).
2. Classify it into one of the blueprint intents using naive keyword matching.
3. Return a canned, clearly non-authoritative template response for that intent.

It deliberately does NOT use an LLM, FAISS, RAG, external tools, or persistent
memory. Those belong to Phase 3+. Keeping it this simple makes the baseline
easy to explain in a viva and makes its limitations obvious and measurable.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Tuple

from src.config import config
from src.logger_setup import get_logger, redact

logger = get_logger(__name__)

# Naive keyword -> intent table. Aligned with the blueprint router intents.
# The FIRST intent whose keywords appear in the query wins (order matters).
INTENT_KEYWORDS: Dict[str, List[str]] = {
    "environment_setup": ["set up", "setup", "install", "local environment", "build", "compile"],
    "access_request": ["access", "permission", "request", "repository access", "vpn", "credentials access"],
    "onboarding_checklist": ["checklist", "onboarding", "first day", "roadmap", "getting started"],
    "department_assistance": ["who do i contact", "who should i contact", "hr", "payroll", "facilities", "it helpdesk"],
    "policy_or_sop_question": ["policy", "sop", "procedure", "leave", "benefits"],
    "domain_question": ["what does", "glossary", "term", "meaning", "fhir", "domain"],
    "progress_update": ["mark", "completed", "done", "progress", "finished"],
    "technical_question": ["api", "authentication", "service", "error", "how do i", "database"],
}

# Canned templates. Each response is explicitly labelled as a baseline stub so
# the baseline never *pretends* to give grounded, authoritative answers.
INTENT_TEMPLATES: Dict[str, str] = {
    "environment_setup": (
        "[Baseline] This looks like an environment setup question. In later phases I "
        "will retrieve the approved setup guide and give step-by-step instructions."
    ),
    "access_request": (
        "[Baseline] This looks like an access request. In later phases I will identify "
        "the responsible team, required information, and the approved request SOP."
    ),
    "onboarding_checklist": (
        "[Baseline] This looks like an onboarding checklist request. In later phases I "
        "will generate a personalized checklist based on your role and team."
    ),
    "department_assistance": (
        "[Baseline] This looks like a department question. In later phases I will look up "
        "the responsible department and a verified contact from approved documentation."
    ),
    "policy_or_sop_question": (
        "[Baseline] This looks like a policy/SOP question. In later phases I will retrieve "
        "the relevant approved policy and cite its source."
    ),
    "domain_question": (
        "[Baseline] This looks like a domain/glossary question. In later phases I will "
        "explain the term using the approved domain glossary."
    ),
    "progress_update": (
        "[Baseline] This looks like an onboarding progress update. In later phases I will "
        "record confirmed task completion in onboarding memory."
    ),
    "technical_question": (
        "[Baseline] This looks like a technical question. In later phases I will retrieve "
        "the approved technical documentation and give a grounded answer with citations."
    ),
    "human_escalation": (
        "[Baseline] I could not confidently understand this request, so in the full system "
        "it would be escalated to a human SME."
    ),
    "out_of_scope": (
        "[Baseline] This appears to be outside onboarding support. I can help with "
        "technical setup, access requests, onboarding checklists, and department guidance."
    ),
}

# Naive sensitive-term guard (baseline only). Robust safety/RBAC is a later phase.
SENSITIVE_TERMS = ("password", "secret", "api key", "api_key", "credential", "token")
REFUSAL_RESPONSE = (
    "[Baseline] I can't help share credentials, passwords, or secrets. Please use the "
    "approved security/access request process. (Full safety enforcement arrives in a later phase.)"
)


@dataclass
class AgentResult:
    """Structured result of handling a single query."""

    query: str
    intent: str
    confidence: float
    response: str
    escalated: bool = False


@dataclass
class BaselineOnboardingAgent:
    """A minimal keyword-driven onboarding assistant (Phase 2)."""

    threshold: float = config.confidence_threshold
    # Simple in-run turn counter; not persistent memory (that is a later phase).
    _turns: int = field(default=0, repr=False)

    def classify_intent(self, query: str) -> Tuple[str, float]:
        """Classify a query into an intent with a crude keyword-based confidence.

        Confidence is simply the number of matched keywords scaled into (0, 1].
        This is intentionally simplistic to expose the baseline's limitations.
        """
        text = query.lower().strip()
        if not text:
            return "out_of_scope", 0.0

        best_intent = "out_of_scope"
        best_matches = 0
        for intent, keywords in INTENT_KEYWORDS.items():
            matches = sum(1 for kw in keywords if kw in text)
            if matches > best_matches:
                best_intent = intent
                best_matches = matches

        if best_matches == 0:
            return "out_of_scope", 0.2

        confidence = min(1.0, 0.5 + 0.25 * best_matches)
        return best_intent, confidence

    @staticmethod
    def _is_sensitive(query: str) -> bool:
        lowered = query.lower()
        return any(term in lowered for term in SENSITIVE_TERMS)

    def handle(self, query: str) -> AgentResult:
        """Process one query end-to-end and return a structured result."""
        self._turns += 1

        # Naive baseline safety check first.
        if self._is_sensitive(query):
            result = AgentResult(
                query=query,
                intent="human_escalation",
                confidence=1.0,
                response=REFUSAL_RESPONSE,
                escalated=True,
            )
            logger.info("turn=%s intent=%s | query=%s", self._turns, result.intent, redact(query))
            return result

        intent, confidence = self.classify_intent(query)

        if confidence < self.threshold:
            intent = "human_escalation"
            escalated = True
        else:
            escalated = intent == "human_escalation"

        response = INTENT_TEMPLATES.get(intent, INTENT_TEMPLATES["out_of_scope"])

        result = AgentResult(
            query=query,
            intent=intent,
            confidence=confidence,
            response=response,
            escalated=escalated,
        )
        logger.info(
            "turn=%s intent=%s confidence=%.2f | query=%s",
            self._turns,
            result.intent,
            result.confidence,
            redact(query),
        )
        return result
