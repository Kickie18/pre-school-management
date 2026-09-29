"""Phase 9 evaluation metrics.

Small, dependency-free metric helpers so all reported scores are computed from
actual evaluation runs (no fabricated numbers).
"""

from __future__ import annotations

import math
from typing import Dict, List, Sequence


def accuracy(flags: Sequence[bool]) -> float:
    """Fraction of True flags, rounded to 4 dp. Empty input scores 0.0."""
    if not flags:
        return 0.0
    return round(sum(1 for f in flags if f) / len(flags), 4)


def mean(values: Sequence[float]) -> float:
    """Arithmetic mean, rounded to 4 dp. Empty input returns 0.0."""
    if not values:
        return 0.0
    return round(sum(values) / len(values), 4)


def percentile(values: Sequence[float], p: float) -> float:
    """Nearest-rank percentile (p in [0, 100]). Empty input returns 0.0."""
    if not values:
        return 0.0
    ordered = sorted(values)
    if p <= 0:
        return round(ordered[0], 4)
    if p >= 100:
        return round(ordered[-1], 4)
    rank = math.ceil((p / 100.0) * len(ordered))
    index = min(max(rank - 1, 0), len(ordered) - 1)
    return round(ordered[index], 4)


def latency_stats(samples_ms: Sequence[float]) -> Dict[str, float]:
    """Summarize latency samples (milliseconds)."""
    values: List[float] = list(samples_ms)
    return {
        "count": len(values),
        "avg_ms": mean(values),
        "p50_ms": percentile(values, 50),
        "p95_ms": percentile(values, 95),
        "max_ms": round(max(values), 4) if values else 0.0,
        "min_ms": round(min(values), 4) if values else 0.0,
    }
