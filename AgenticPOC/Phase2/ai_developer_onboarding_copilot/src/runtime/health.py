"""Phase 8 health check for reproducible, clean-environment startup.

Verifies that the pieces the app needs are present (config, knowledge docs, data
files, writable log dir) without requiring network access. Used by the CLI
``--health`` flag and the Docker HEALTHCHECK.
"""

from __future__ import annotations

import os

from src.config import config

_DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")
_REQUIRED_DATA = (
    "department_contacts.json",
    "onboarding_checklists.json",
    "request_checklists.json",
)


def _log_dir_writable() -> bool:
    try:
        os.makedirs(config.log_dir, exist_ok=True)
        probe = os.path.join(config.log_dir, ".healthcheck")
        with open(probe, "w", encoding="utf-8") as handle:
            handle.write("ok")
        os.remove(probe)
        return True
    except OSError:
        return False


def healthcheck() -> dict:
    """Return a structured health report; ``healthy`` is True only if all pass."""
    checks = {
        "config_loaded": bool(config.app_name),
        "knowledge_dir": os.path.isdir(config.knowledge_dir),
        "data_dir": os.path.isdir(_DATA_DIR),
        "data_files": all(
            os.path.isfile(os.path.join(_DATA_DIR, name)) for name in _REQUIRED_DATA
        ),
        "log_dir_writable": _log_dir_writable(),
    }
    return {
        "healthy": all(checks.values()),
        "environment": config.app_env,
        "log_format": config.log_format,
        "checks": checks,
    }
