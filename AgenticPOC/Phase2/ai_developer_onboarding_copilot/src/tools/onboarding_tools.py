"""Phase 5 onboarding tools backed by sample data files.

All contacts and procedures come from ``data/*.json`` demo files. No real email
addresses or company contacts are used. Unknown inputs return a failed
``ToolResult`` so the agent can recover gracefully.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

from src.tools.registry import ToolRegistry, ToolResult

DATA_DIR = Path(__file__).parents[2] / "data"
CONTACTS_FILE = DATA_DIR / "department_contacts.json"
CHECKLISTS_FILE = DATA_DIR / "onboarding_checklists.json"
REQUESTS_FILE = DATA_DIR / "request_checklists.json"
DEFAULT_STATE_FILE = DATA_DIR / "onboarding_state.json"


def _load(path: Path) -> Dict[str, Any]:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def get_onboarding_checklist(role: str = "default", team: str | None = None) -> ToolResult:
    """Return the demo onboarding checklist for a role."""
    data = _load(CHECKLISTS_FILE)
    roles = data["roles"]
    key = (role or "default").strip().lower()
    tasks = roles.get(key)
    matched_role = key
    if tasks is None:
        tasks = roles["default"]
        matched_role = "default"
    payload = {
        "role": matched_role,
        "team": team,
        "tasks": tasks,
        "note": "Fictional demo checklist.",
    }
    return ToolResult.ok("get_onboarding_checklist", payload, ["onboarding_checklists.json"])


def get_request_checklist(request_type: str) -> ToolResult:
    """Return owner, required info, SOP reference, and steps for a request type."""
    if not request_type or not request_type.strip():
        return ToolResult.fail("get_request_checklist", "No request type was provided.")
    data = _load(REQUESTS_FILE)
    key = request_type.strip().lower()
    canonical = data["aliases"].get(key, key)
    entry = data["requests"].get(canonical)
    if entry is None:
        return ToolResult.fail(
            "get_request_checklist",
            f"No approved request checklist found for '{request_type}'.",
        )
    payload = {"request_type": canonical, **entry}
    return ToolResult.ok("get_request_checklist", payload, ["request_checklists.json"])


def find_department_contact(department: str) -> ToolResult:
    """Return the demo contact channel for a support department."""
    if not department or not department.strip():
        return ToolResult.fail("find_department_contact", "No department was provided.")
    data = _load(CONTACTS_FILE)
    key = department.strip().lower()
    canonical = data["aliases"].get(key, department.strip())
    entry = data["departments"].get(canonical)
    if entry is None:
        return ToolResult.fail(
            "find_department_contact",
            f"No verified contact found for department '{department}'.",
        )
    payload = {"department": canonical, **entry}
    return ToolResult.ok("find_department_contact", payload, ["department_contacts.json"])


def _resolve_task_id(task: str) -> str | None:
    data = _load(CHECKLISTS_FILE)
    key = task.strip().lower()
    if key in data["task_aliases"]:
        return data["task_aliases"][key]
    valid_ids = {t["id"] for tasks in data["roles"].values() for t in tasks}
    return key if key in valid_ids else None


def update_onboarding_progress(
    task: str, status: str, state_path: str | Path | None = None
) -> ToolResult:
    """Record a demo onboarding task as completed or pending in a state file."""
    if not task or not task.strip():
        return ToolResult.fail("update_onboarding_progress", "No task was provided.")

    normalized_status = (status or "").strip().lower()
    status_map = {
        "completed": "completed", "complete": "completed", "done": "completed",
        "finished": "completed", "pending": "pending", "todo": "pending",
        "in progress": "in_progress", "in_progress": "in_progress",
    }
    if normalized_status not in status_map:
        return ToolResult.fail(
            "update_onboarding_progress", f"Unsupported status: '{status}'."
        )

    task_id = _resolve_task_id(task)
    if task_id is None:
        return ToolResult.fail(
            "update_onboarding_progress",
            f"Unknown onboarding task: '{task}'.",
        )

    path = Path(state_path or DEFAULT_STATE_FILE)
    state: Dict[str, Any] = {"tasks": {}}
    if path.exists():
        try:
            state = json.loads(path.read_text(encoding="utf-8")) or state
        except json.JSONDecodeError:
            state = {"tasks": {}}
    state.setdefault("tasks", {})[task_id] = status_map[normalized_status]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(state, indent=2), encoding="utf-8")

    payload = {"task_id": task_id, "status": status_map[normalized_status], "state": state["tasks"]}
    return ToolResult.ok("update_onboarding_progress", payload)


def build_registry() -> ToolRegistry:
    """Register the Phase 5 tools."""
    registry = ToolRegistry()
    registry.register("get_onboarding_checklist", get_onboarding_checklist)
    registry.register("get_request_checklist", get_request_checklist)
    registry.register("find_department_contact", find_department_contact)
    registry.register("update_onboarding_progress", update_onboarding_progress)
    return registry
