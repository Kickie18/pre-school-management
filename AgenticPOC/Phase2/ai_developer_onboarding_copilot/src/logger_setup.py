"""Logging setup for the Phase 2 baseline.

Provides a single ``get_logger`` helper that logs to both the console and an
``interactions.log`` file. Logging is intentionally simple for the baseline but
already follows the blueprint safety rule: sensitive values must never be
written to logs (see ``redact`` and how the agent uses it).
"""

from __future__ import annotations

import logging
import os
from logging.handlers import RotatingFileHandler

from src.config import config

# Terms that must never appear in logs (blueprint safety: secrets/PII-safe logs).
_SENSITIVE_TERMS = ("password", "secret", "api key", "api_key", "credential", "token")


def redact(text: str) -> str:
    """Redact obvious sensitive terms before anything is logged.

    This is a deliberately naive Phase 2 safeguard; robust guardrails/RBAC are a
    later phase. It exists so the baseline never logs a raw secret.
    """
    lowered = text.lower()
    for term in _SENSITIVE_TERMS:
        if term in lowered:
            return "[REDACTED: possible sensitive content]"
    return text


def get_logger(name: str = "onboarding_copilot") -> logging.Logger:
    """Return a configured logger with console + rotating file handlers."""
    logger = logging.getLogger(name)
    if logger.handlers:  # Avoid duplicate handlers on repeated imports.
        return logger

    logger.setLevel(getattr(logging, config.log_level.upper(), logging.INFO))

    os.makedirs(config.log_dir, exist_ok=True)
    log_path = os.path.join(config.log_dir, config.interactions_log)

    fmt = logging.Formatter("%(asctime)s | %(levelname)s | %(name)s | %(message)s")

    console = logging.StreamHandler()
    console.setFormatter(fmt)

    file_handler = RotatingFileHandler(
        log_path, maxBytes=1_000_000, backupCount=2, encoding="utf-8"
    )
    file_handler.setFormatter(fmt)

    logger.addHandler(console)
    logger.addHandler(file_handler)
    return logger
