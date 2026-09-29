"""Same-test-set comparison for Phase 3 prompt variants."""

from __future__ import annotations

import json
from dataclasses import asdict
from pathlib import Path
from typing import Any, Dict, Iterable

from src.agent.phase3_agent import LLMClient, PROMPT_VARIANTS, Phase3OnboardingAgent


def load_cases(path: str | Path) -> list[dict[str, Any]]:
    with Path(path).open(encoding="utf-8") as handle:
        return json.load(handle)["cases"]


def compare_variants(
    cases: Iterable[dict[str, Any]], client: LLMClient
) -> dict[str, Any]:
    cases = list(cases)
    results: Dict[str, Any] = {"test_case_ids": [case["id"] for case in cases], "variants": {}}
    for variant in PROMPT_VARIANTS:
        agent = Phase3OnboardingAgent(client=client, variant=variant)
        outputs = [asdict(agent.handle(case["query"])) for case in cases]
        results["variants"][variant] = outputs
    return results