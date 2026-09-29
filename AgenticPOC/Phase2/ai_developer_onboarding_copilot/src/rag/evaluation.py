"""Retrieval evaluation for Phase 4.

Measures whether the expected source document appears in the top-k retrieved
chunks (hit@k) and its mean reciprocal rank (MRR). Also checks that questions
with no supporting document score below the missing-information threshold.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

from src.config import config
from src.rag.retriever import KnowledgeRetriever


def load_eval(path: str | Path) -> Dict[str, Any]:
    with Path(path).open(encoding="utf-8") as handle:
        return json.load(handle)


def evaluate_retrieval(
    retriever: KnowledgeRetriever,
    eval_data: Dict[str, Any],
    top_k: int | None = None,
    min_score: float | None = None,
) -> Dict[str, Any]:
    k = top_k or config.retrieval_top_k
    threshold = config.retrieval_min_score if min_score is None else min_score

    per_case: List[Dict[str, Any]] = []
    hits = 0
    reciprocal_ranks = 0.0

    for case in eval_data.get("cases", []):
        retrieved = retriever.retrieve(case["query"], k)
        rank = 0
        for position, chunk in enumerate(retrieved, start=1):
            if chunk.source_file == case["expected_source"]:
                rank = position
                break
        if rank:
            hits += 1
            reciprocal_ranks += 1.0 / rank
        per_case.append(
            {
                "id": case["id"],
                "expected_source": case["expected_source"],
                "hit": bool(rank),
                "rank": rank,
                "top_source": retrieved[0].source_file if retrieved else None,
                "top_score": round(retrieved[0].score, 4) if retrieved else None,
            }
        )

    total = len(eval_data.get("cases", [])) or 1

    no_answer: List[Dict[str, Any]] = []
    correct_no_answer = 0
    for case in eval_data.get("no_answer_cases", []):
        retrieved = retriever.retrieve(case["query"], k)
        top_score = retrieved[0].score if retrieved else 0.0
        is_no_answer = top_score < threshold
        if is_no_answer:
            correct_no_answer += 1
        no_answer.append(
            {
                "id": case["id"],
                "top_score": round(top_score, 4),
                "correctly_flagged_no_answer": is_no_answer,
            }
        )

    return {
        "top_k": k,
        "min_score": threshold,
        "hit_at_k": round(hits / total, 4),
        "mrr": round(reciprocal_ranks / total, 4),
        "cases": per_case,
        "no_answer": no_answer,
        "no_answer_accuracy": round(
            correct_no_answer / (len(eval_data.get("no_answer_cases", [])) or 1), 4
        ),
    }
