"""A minimal tool registry with structured, failure-safe results.

Tools are plain callables that return a ``ToolResult``. The registry executes a
tool by name and converts any raised exception into a failed ``ToolResult`` so
callers can recover gracefully instead of crashing.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Callable, Dict


@dataclass
class ToolResult:
    """Structured outcome of a tool call."""

    tool: str
    success: bool
    data: Any = None
    error: str = ""
    used_sources: list[str] = field(default_factory=list)

    @classmethod
    def ok(cls, tool: str, data: Any, used_sources: list[str] | None = None) -> "ToolResult":
        return cls(tool=tool, success=True, data=data, used_sources=used_sources or [])

    @classmethod
    def fail(cls, tool: str, error: str) -> "ToolResult":
        return cls(tool=tool, success=False, error=error)


class ToolRegistry:
    """Registers named tools and executes them safely."""

    def __init__(self) -> None:
        self._tools: Dict[str, Callable[..., ToolResult]] = {}

    def register(self, name: str, func: Callable[..., ToolResult]) -> None:
        if name in self._tools:
            raise ValueError(f"Tool already registered: {name}")
        self._tools[name] = func

    def has(self, name: str) -> bool:
        return name in self._tools

    def names(self) -> list[str]:
        return sorted(self._tools)

    def execute(self, name: str, **kwargs: Any) -> ToolResult:
        func = self._tools.get(name)
        if func is None:
            return ToolResult.fail(name, f"Unknown tool: {name}")
        try:
            return func(**kwargs)
        except Exception as exc:  # noqa: BLE001 - convert to graceful failure
            return ToolResult.fail(name, f"Tool raised an error: {exc}")
