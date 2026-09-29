"""Phase 5 tool-using onboarding agent.

Pipeline: safety guard -> router intent -> tool selection -> tool execution ->
final response, with graceful recovery when a tool fails. It reuses the Phase 2
baseline for classification and safety, and does not implement Phase 6 memory or
planning. The onboarding progress tool persists simple task state only.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import List, Optional

from src.agent.core_agent import BaselineOnboardingAgent, SENSITIVE_TERMS
from src.tools.onboarding_tools import build_registry
from src.tools.registry import ToolRegistry, ToolResult

KNOWN_ROLES = ("backend developer", "frontend developer", "ai developer")
KNOWN_REQUESTS = (
    "development database access", "database access", "db access",
    "git repository access", "git access", "repository access",
    "vpn access", "vpn", "jira", "confluence",
)
KNOWN_DEPARTMENTS = (
    "hr", "human resources", "it helpdesk", "helpdesk", "it", "security",
    "finance", "payroll", "facilities", "engineering", "devops",
)
KNOWN_TASKS = (
    "git access", "git repository access", "repository access", "database access",
    "db access", "development database access", "vpn", "it setup", "environment",
    "local environment", "environment setup", "onboarding buddy", "domain glossary",
    "architecture",
)

_PROGRESS_RE = re.compile(r"\b(mark|set|update|complete|completed|finished|done)\b")
_DEPARTMENT_RE = re.compile(r"\b(who|contact|handles|handle|responsible|owns|manages|reach)\b")
_REQUEST_INFO_RE = re.compile(r"\b(information|info|required|need|require|documents?)\b")
_CHECKLIST_RE = re.compile(r"\b(checklist|first day|first week|onboarding|complete|roadmap|getting started)\b")
_COMPLETED_RE = re.compile(r"\b(completed|complete|done|finished)\b")
# Best-effort department name capture, e.g. "the Legal department" -> "legal".
_DEPT_CANDIDATE_RE = re.compile(r"(?:in|for|the)\s+([a-z/ ]+?)\s+department")


@dataclass
class Phase5Result:
    query: str
    intent: str
    tool: Optional[str]
    tool_result: Optional[ToolResult]
    response: str
    escalated: bool = False
    sources: List[str] = field(default_factory=list)


def _first_match(text: str, options: tuple[str, ...]) -> Optional[str]:
    for option in options:
        if re.search(rf"\b{re.escape(option)}\b", text):
            return option
    return None


class Phase5ToolAgent:
    """Select and run onboarding tools based on the routed request."""

    def __init__(
        self,
        registry: ToolRegistry | None = None,
        baseline: BaselineOnboardingAgent | None = None,
        state_path: str | None = None,
    ) -> None:
        self.registry = registry or build_registry()
        self.baseline = baseline or BaselineOnboardingAgent()
        self.state_path = state_path

    def select_tool(self, query: str, intent: str) -> tuple[Optional[str], dict]:
        """Choose a tool and its parameters from the query and routed intent."""
        text = query.lower().strip()

        # Progress update: "mark git access as completed".
        if _PROGRESS_RE.search(text) and intent != "onboarding_checklist":
            task = _first_match(text, KNOWN_TASKS)
            if task or intent == "progress_update":
                status = "completed" if _COMPLETED_RE.search(text) else "pending"
                return "update_onboarding_progress", {
                    "task": task or "",
                    "status": status,
                    "state_path": self.state_path,
                }

        # Department contact: "who handles security access?". Unknown departments
        # still reach the tool so it can fail gracefully rather than being skipped.
        department = _first_match(text, KNOWN_DEPARTMENTS)
        if not department:
            candidate = _DEPT_CANDIDATE_RE.search(text)
            if candidate:
                name = candidate.group(1).strip()
                department = name[4:] if name.startswith("the ") else name
        if department and (_DEPARTMENT_RE.search(text) or intent == "department_assistance"):
            return "find_department_contact", {"department": department}

        # Request checklist: "what information is required for a database access request?".
        request_type = _first_match(text, KNOWN_REQUESTS)
        if request_type and (_REQUEST_INFO_RE.search(text) or "request" in text):
            return "get_request_checklist", {"request_type": request_type}

        # Onboarding checklist: "what should I complete during my first week?".
        if intent == "onboarding_checklist" or _CHECKLIST_RE.search(text):
            role = _first_match(text, KNOWN_ROLES) or "default"
            return "get_onboarding_checklist", {"role": role}

        # Access-request phrased by role: "what access should I request as a backend developer?".
        if intent == "access_request":
            role = _first_match(text, KNOWN_ROLES)
            if role:
                return "get_onboarding_checklist", {"role": role}

        return None, {}

    def _is_sensitive(self, query: str) -> bool:
        lowered = query.lower()
        return any(term in lowered for term in SENSITIVE_TERMS)

    def handle(self, query: str) -> Phase5Result:
        # Only the sensitive guard hard-escalates; low confidence still routes tools.
        if self._is_sensitive(query):
            return Phase5Result(
                query=query,
                intent="human_escalation",
                tool=None,
                tool_result=None,
                response=(
                    "I can't help share credentials, passwords, or secrets. Please use the "
                    "approved security/access request process."
                ),
                escalated=True,
            )

        intent, _confidence = self.baseline.classify_intent(query)
        tool_name, params = self.select_tool(query, intent)

        if tool_name is None:
            return Phase5Result(
                query=query,
                intent=intent,
                tool=None,
                tool_result=None,
                response=(
                    "I could not match this to an onboarding tool. Please rephrase, "
                    "or I can escalate to a human SME."
                ),
                escalated=True,
            )

        result = self.registry.execute(tool_name, **params)
        if not result.success:
            return Phase5Result(
                query=query,
                intent=intent,
                tool=tool_name,
                tool_result=result,
                response=(
                    f"I tried the {tool_name} tool but could not complete it: {result.error} "
                    "I will escalate this to a human SME so you are not blocked."
                ),
                escalated=True,
            )

        return Phase5Result(
            query=query,
            intent=intent,
            tool=tool_name,
            tool_result=result,
            response=_format_response(tool_name, result),
            escalated=False,
            sources=result.used_sources,
        )


def _format_response(tool_name: str, result: ToolResult) -> str:
    data = result.data
    if tool_name == "get_onboarding_checklist":
        items = "; ".join(task["title"] for task in data["tasks"])
        return f"Onboarding checklist for {data['role']}: {items}."
    if tool_name == "get_request_checklist":
        info = ", ".join(data["required_information"])
        return (
            f"To request {data['request_type']} (owner: {data['owner']}), provide: {info}. "
            f"See SOP {data['sop_reference']}."
        )
    if tool_name == "find_department_contact":
        return (
            f"{data['department']} is handled by {data['responsible_team']}. "
            f"Reach them via the {data['channel']} (demo placeholder)."
        )
    if tool_name == "update_onboarding_progress":
        return f"Recorded task '{data['task_id']}' as {data['status']}."
    return "Tool completed."
