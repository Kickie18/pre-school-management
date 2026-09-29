"""Phase 8 latency measurement.

A tiny context manager that records elapsed wall-clock time in milliseconds so
every request can report and log its latency without pulling in a metrics
dependency.
"""

from __future__ import annotations

import time
from contextlib import contextmanager
from dataclasses import dataclass
from typing import Iterator


@dataclass
class Timed:
    elapsed_ms: float = 0.0


@contextmanager
def measure() -> Iterator[Timed]:
    """Measure the wall-clock duration of the wrapped block in milliseconds."""
    timed = Timed()
    start = time.perf_counter()
    try:
        yield timed
    finally:
        timed.elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)
