"""Phase 6 memory- and planning-aware onboarding agent.

Builds on Phase 5 tools and adds:

- conversation memory + user onboarding context (role/team, joined),
- multi-step onboarding planning with completed/pending tracking,
- a "what should I do next?" recommendation from stored state,
- memory reset behaviour,
- protection against storing passwords, API keys, or secrets.

It reuses the Phase 5 tool registry so the checklist and progress updates come
from the same approved sample data. It does NOT implement Phase 7 adaptation.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import List, Optional

from src.memory.session_memory import SessionMemory, contains_sensitive
from src.planning.onboarding_planner import build_plan
from src.tools.onboarding_tools import build_registry
from src.tools.registry import ToolRegistry, ToolResult

KNOWN_ROLES = ("backend developer", "frontend developer", "ai developer")

_JOIN_RE = re.compile(r"\b(joined|join|i am|i'm|new|starting|started|hired|onboard)\b")
_DONE_RE = re.compile(r"\b(completed|complete|finished|done|did)\b")
_NEXT_RE = re.compile(r"\b(next|what now|what should i do|what's left|remaining|todo|to do)\b")
_STATUS_RE = re.compile(r"\b(progress|status|how am i doing|where am i|summary)\b")
_RESET_RE = re.compile(r"\b(reset|forget|start over|clear memory|clear my|wipe)\b")
# Capture the task phrase after a completion verb, e.g. "completed Git access".
_TASK_AFTER_DONE_RE = re.compile(
    r"\b(?:completed|complete|finished|done with|did)\s+(?:my\s+|the\s+)?([a-z/ ]+?)[.!?]*$"
)


@dataclass
class Phase6Result:
    query: str
    action: str
    response: str
    escalated: bool = False
    tool_result: Optional[ToolResult] = None
    sources: List[str] = field(default_factory=list)
    memory_before: dict = field(default_factory=dict)
    memory_after: dict = field(default_factory=dict)


def _first_match(text: str, options: tuple[str, ...]) -> Optional[str]:
    for option in options:
        if re.search(rf"\b{re.escape(option)}\b", text):
            return option
    return None


class Phase6MemoryAgent:
    """Stateful onboarding copilot with memory, context, and planning."""

    def __init__(
        self,
        memory: SessionMemory | None = None,
        registry: ToolRegistry | None = None,
        state_path: str | None = None,
    ) -> None:
        self.memory = memory or SessionMemory()
        self.registry = registry or build_registry()
        self.state_path = state_path

    def handle(self, query: str) -> Phase6Result:
        before = self.memory.snapshot()

        # Safety first: never store secrets; refuse and record only a redacted turn.
        if contains_sensitive(query):
            self.memory.add_turn("user", query)  # redacted inside memory
            response = (
                "I can't record or handle passwords, API keys, or secrets. Please use the "
                "approved credential process; nothing sensitive was stored."
            )
            self.memory.add_turn("copilot", response)
            return Phase6Result(
                query=query,
                action="refuse_sensitive",
                response=response,
                escalated=True,
                memory_before=before,
                memory_after=self.memory.snapshot(),
            )

        self.memory.add_turn("user", query)
        action, response, tool_result, sources = self._route(query)
        self.memory.add_turn("copilot", response)

        return Phase6Result(
            query=query,
            action=action,
            response=response,
            tool_result=tool_result,
            sources=sources,
            memory_before=before,
            memory_after=self.memory.snapshot(),
        )

    def _route(self, query: str):
        text = query.lower().strip()

        if _RESET_RE.search(text):
            self.memory.reset()
            return "reset_memory", (
                "I've cleared your onboarding memory and context. We can start fresh."
            ), None, []

        # Role declaration -> build and store the onboarding plan.
        role = _first_match(text, KNOWN_ROLES)
        if role and (_JOIN_RE.search(text) or self.memory.context.role is None):
            return self._start_onboarding(role)

        # Progress update -> mark a task completed in the plan.
        if _DONE_RE.search(text):
            task_phrase = self._extract_task_phrase(text)
            if task_phrase:
                return self._record_progress(task_phrase)

        # Planning question -> recommend the next pending step.
        if _NEXT_RE.search(text):
            return self._recommend_next()

        # Progress summary.
        if _STATUS_RE.search(text):
            return self._summarize_progress()

        return "unrecognized", (
            "I can track your onboarding once you tell me your role (for example, "
            "\"I joined as a backend developer\"), record completed tasks, and recommend "
            "what to do next."
        ), None, []

    def _start_onboarding(self, role: str):
        result = self.registry.execute("get_onboarding_checklist", role=role)
        if not result.success:
            return "start_onboarding_failed", (
                f"I couldn't build your checklist: {result.error} I'll escalate this."
            ), result, []
        plan = build_plan(result.data["role"], result.data["tasks"])
        self.memory.context.set_role(result.data["role"], plan)
        titles = "; ".join(step.title for step in plan.steps)
        response = (
            f"Welcome! I've created your {plan.role} onboarding checklist "
            f"({len(plan.steps)} steps): {titles}. Start with: {plan.steps[0].title}."
        )
        return "start_onboarding", response, result, result.used_sources

    def _extract_task_phrase(self, text: str) -> Optional[str]:
        match = _TASK_AFTER_DONE_RE.search(text)
        if match:
            return match.group(1).strip()
        return None

    def _record_progress(self, task_phrase: str):
        if self.memory.context.role is None:
            return "progress_no_context", (
                "Tell me your role first (for example, \"I joined as a backend developer\") "
                "so I can track your onboarding progress."
            ), None, []

        result = self.registry.execute(
            "update_onboarding_progress",
            task=task_phrase,
            status="completed",
            state_path=self.state_path,
        )
        if not result.success:
            return "progress_failed", (
                f"I tried to record '{task_phrase}' but couldn't: {result.error} "
                "Could you rephrase the task name?"
            ), result, []

        task_id = result.data["task_id"]
        self.memory.context.plan.mark_completed(task_id)
        nxt = self.memory.context.plan.next_action()
        follow = f" Next up: {nxt.title}." if nxt else " That's your last step - onboarding complete!"
        response = f"Recorded '{task_id}' as completed.{follow}"
        return "record_progress", response, result, result.used_sources

    def _recommend_next(self):
        if self.memory.context.role is None:
            return "next_no_context", (
                "I don't have your onboarding plan yet. Tell me your role first, for example "
                "\"I joined as a backend developer\"."
            ), None, []
        nxt = self.memory.context.plan.next_action()
        if nxt is None:
            return "next_complete", (
                "You've completed every step in your onboarding checklist. Nicely done!"
            ), None, []
        remaining = len(self.memory.context.plan.pending())
        response = (
            f"Based on your saved progress, your next step is: {nxt.title} "
            f"({remaining} step{'s' if remaining != 1 else ''} remaining)."
        )
        return "recommend_next", response, None, []

    def _summarize_progress(self):
        ctx = self.memory.context
        if ctx.role is None:
            return "status_no_context", (
                "I don't have an onboarding plan for you yet. Tell me your role to begin."
            ), None, []
        done = [s.title for s in ctx.plan.completed()]
        pending = [s.title for s in ctx.plan.pending()]
        response = (
            f"Onboarding status for {ctx.role}: "
            f"{len(done)} completed, {len(pending)} pending. "
            f"Completed: {', '.join(done) or 'none'}. Pending: {', '.join(pending) or 'none'}."
        )
        return "status", response, None, []
