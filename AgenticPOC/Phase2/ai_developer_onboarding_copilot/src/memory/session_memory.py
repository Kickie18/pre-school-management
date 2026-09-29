"""Phase 6 conversation memory and user onboarding context.

Holds three things for a single session:

1. Conversation memory - an ordered list of turns (user/copilot).
2. User onboarding context - role, team, and whether the user has "joined".
3. Onboarding progress - the ordered plan with completed/pending steps.

Safety (blueprint rule): passwords, API keys, and secrets are never stored.
Any turn text is passed through ``redact`` before it is added, so a raw secret
cannot land in conversation memory. ``contains_sensitive`` lets the agent detect
and refuse such input before doing anything else.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import List, Optional

from src.agent.core_agent import SENSITIVE_TERMS
from src.logger_setup import redact
from src.planning.onboarding_planner import OnboardingPlan


def contains_sensitive(text: str) -> bool:
    """True if the text mentions a password/secret/API key/token/credential."""
    lowered = text.lower()
    return any(term in lowered for term in SENSITIVE_TERMS)


@dataclass
class Turn:
    role: str  # "user" or "copilot"
    content: str


class ConversationMemory:
    """Ordered, size-bounded conversation history with secret redaction."""

    def __init__(self, max_turns: int = 50) -> None:
        self.max_turns = max_turns
        self._turns: List[Turn] = []

    def add(self, role: str, content: str) -> Turn:
        # Never persist raw secrets; redact before storing.
        turn = Turn(role=role, content=redact(content))
        self._turns.append(turn)
        if len(self._turns) > self.max_turns:
            self._turns = self._turns[-self.max_turns :]
        return turn

    @property
    def turns(self) -> List[Turn]:
        return list(self._turns)

    def recent(self, n: int = 5) -> List[Turn]:
        return self._turns[-n:]

    def reset(self) -> None:
        self._turns.clear()


@dataclass
class OnboardingContext:
    """User onboarding context: role/team plus the onboarding plan."""

    role: Optional[str] = None
    team: Optional[str] = None
    joined: bool = False
    plan: OnboardingPlan = field(default_factory=OnboardingPlan)

    def set_role(self, role: str, plan: OnboardingPlan, team: Optional[str] = None) -> None:
        self.role = role
        self.team = team
        self.joined = True
        self.plan = plan


class SessionMemory:
    """Bundles conversation memory and onboarding context for one session."""

    def __init__(self, max_turns: int = 50) -> None:
        self.conversation = ConversationMemory(max_turns=max_turns)
        self.context = OnboardingContext()

    def add_turn(self, role: str, content: str) -> None:
        self.conversation.add(role, content)

    def reset(self) -> None:
        """Clear all conversation history and onboarding context."""
        self.conversation.reset()
        self.context = OnboardingContext()

    def snapshot(self) -> dict:
        """A compact, printable view of the current memory/state."""
        ctx = self.context
        return {
            "role": ctx.role,
            "team": ctx.team,
            "joined": ctx.joined,
            "turns": len(self.conversation.turns),
            "completed": [s.task_id for s in ctx.plan.completed()],
            "pending": [s.task_id for s in ctx.plan.pending()],
            "next": ctx.plan.next_action().task_id if ctx.plan.next_action() else None,
        }
