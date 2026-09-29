"""Phase 6 multi-step onboarding planning.

Turns a role checklist into an ordered plan of steps, tracks each step as
pending or completed, and recommends the next appropriate action. The plan is a
simple ordered list so "what should I do next?" is deterministic and easy to
explain: the next action is the first pending step in checklist order.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import List, Optional

PENDING = "pending"
COMPLETED = "completed"


@dataclass
class PlanStep:
    task_id: str
    title: str
    status: str = PENDING


@dataclass
class OnboardingPlan:
    """An ordered onboarding plan for a role."""

    role: str = "default"
    steps: List[PlanStep] = field(default_factory=list)

    def has_task(self, task_id: str) -> bool:
        return any(step.task_id == task_id for step in self.steps)

    def mark_completed(self, task_id: str) -> bool:
        """Mark a step completed; returns True if the step exists."""
        for step in self.steps:
            if step.task_id == task_id:
                step.status = COMPLETED
                return True
        return False

    def completed(self) -> List[PlanStep]:
        return [s for s in self.steps if s.status == COMPLETED]

    def pending(self) -> List[PlanStep]:
        return [s for s in self.steps if s.status == PENDING]

    def next_action(self) -> Optional[PlanStep]:
        """Return the first pending step in checklist order, or None if done."""
        for step in self.steps:
            if step.status == PENDING:
                return step
        return None

    def snapshot(self) -> dict:
        return {
            "role": self.role,
            "completed": [s.task_id for s in self.completed()],
            "pending": [s.task_id for s in self.pending()],
            "next": self.next_action().task_id if self.next_action() else None,
        }


def build_plan(role: str, tasks: List[dict]) -> OnboardingPlan:
    """Build an ordered plan from checklist tasks (all initially pending)."""
    steps = [PlanStep(task_id=t["id"], title=t["title"]) for t in tasks]
    return OnboardingPlan(role=role, steps=steps)
