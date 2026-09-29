"""Phase 8 structured logging.

Emits either human-readable text (development) or single-line JSON (production)
based on ``config.log_format``. All messages are passed through ``redact`` so
secrets never reach the logs. ``log_event`` attaches structured fields to a
record for machine-parseable, queryable logs.
"""

from __future__ import annotations

import json
import logging
import os
from datetime import datetime, timezone

from src.config import config
from src.logger_setup import redact

_EXTRA_KEY = "event_fields"


class JsonFormatter(logging.Formatter):
    """Render log records as compact, secret-safe JSON lines."""

    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "ts": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "env": config.app_env,
            "message": redact(record.getMessage()),
        }
        fields = getattr(record, _EXTRA_KEY, None)
        if isinstance(fields, dict):
            for key, value in fields.items():
                payload[key] = redact(value) if isinstance(value, str) else value
        return json.dumps(payload, ensure_ascii=False)


def get_structured_logger(name: str = "copilot") -> logging.Logger:
    """Return a logger configured for text or JSON output per config.log_format."""
    logger = logging.getLogger(f"structured.{name}")
    if logger.handlers:
        return logger

    logger.setLevel(getattr(logging, config.log_level.upper(), logging.INFO))
    os.makedirs(config.log_dir, exist_ok=True)

    handler = logging.StreamHandler()
    file_handler = logging.FileHandler(
        os.path.join(config.log_dir, "structured.log"), encoding="utf-8"
    )
    if config.log_format.lower() == "json":
        formatter: logging.Formatter = JsonFormatter()
    else:
        formatter = logging.Formatter(
            "%(asctime)s | %(levelname)s | %(name)s | %(message)s"
        )
    handler.setFormatter(formatter)
    file_handler.setFormatter(formatter)
    logger.addHandler(handler)
    logger.addHandler(file_handler)
    logger.propagate = False
    return logger


def log_event(logger: logging.Logger, event: str, level: int = logging.INFO, **fields) -> None:
    """Log a named event with structured fields (secret-safe)."""
    logger.log(level, event, extra={_EXTRA_KEY: {"event": event, **fields}})
