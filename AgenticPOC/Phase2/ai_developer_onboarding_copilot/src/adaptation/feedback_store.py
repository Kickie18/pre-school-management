"""Phase 7 feedback storage.

Persists feedback entries to a JSON file so preferences survive across turns and
runs. Storage is append-only per session; ``reset`` clears it. The store only
records the normalized feedback (text + signal), never response content or
secrets.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from src.adaptation.feedback import Feedback, classify_feedback


class FeedbackStore:
    """Append-only JSON-backed feedback log."""

    def __init__(self, path: str | Path) -> None:
        self.path = Path(path)

    def _load_raw(self) -> list[dict]:
        if not self.path.exists():
            return []
        try:
            data = json.loads(self.path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            return []
        return data if isinstance(data, list) else []

    def add(self, text: str, query: Optional[str] = None) -> Optional[Feedback]:
        """Classify and store feedback. Returns the stored Feedback or None."""
        signal = classify_feedback(text)
        if signal is None:
            return None
        entry = Feedback(
            timestamp=datetime.now(timezone.utc).isoformat(),
            query=query,
            text=text,
            signal=signal,
        )
        records = self._load_raw()
        records.append(entry.__dict__)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text(json.dumps(records, indent=2), encoding="utf-8")
        return entry

    def all(self) -> List[Feedback]:
        return [Feedback(**r) for r in self._load_raw()]

    def reset(self) -> None:
        if self.path.exists():
            self.path.unlink()
