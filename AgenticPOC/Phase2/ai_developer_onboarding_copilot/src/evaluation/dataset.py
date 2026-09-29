"""Load the Phase 9 evaluation dataset."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict

DEFAULT_DATASET = Path(__file__).parents[2] / "data" / "phase9_eval.json"


def load_dataset(path: str | Path | None = None) -> Dict[str, Any]:
    with Path(path or DEFAULT_DATASET).open(encoding="utf-8") as handle:
        return json.load(handle)
