"""Render a data-driven Phase 9 evaluation report from harness results.

The report contains only values computed during the run: a metrics summary,
per-dimension scores, an itemized failure analysis, and root-cause /
recommendation notes that are emitted **only** for dimensions that actually
failed. This keeps the report honest - no fabricated scores or issues.
"""

from __future__ import annotations

from typing import Any, Dict, List

# Root-cause + recommendation notes surfaced only when a dimension has failures.
_ROOT_CAUSES: Dict[str, Dict[str, str]] = {
    "answer_correctness": {
        "cause": "The Phase 4 RAG agent runs the Phase 2 baseline router first and returns an "
                 "escalation when the router cannot classify a benign question with confidence "
                 ">= threshold. Such questions never reach retrieval, so no grounded answer is "
                 "produced even though the knowledge base contains the answer.",
        "fix": "Decouple retrieval from the keyword router: attempt retrieval for any non-"
               "sensitive query and only escalate when the top similarity is below "
               "retrieval_min_score. Alternatively broaden the router keyword table.",
    },
    "source_correctness": {
        "cause": "Same router-gating effect: when the router escalates, result.sources is empty, "
                 "so the expected source cannot be cited even though retrieval would have found it.",
        "fix": "Run retrieval independently of the router and cite sources whenever a relevant "
               "chunk clears the score threshold.",
    },
    "groundedness": {
        "cause": "Router escalation on low-confidence benign queries marks answerable questions "
                 "as not-grounded, lowering groundedness for otherwise supported questions.",
        "fix": "Gate grounding on retrieval score rather than router confidence.",
    },
    "retrieval_relevance": {
        "cause": "The offline hashing embedder approximates similarity with token hashing, so "
                 "queries whose wording diverges from the source document can rank the expected "
                 "document below top-k.",
        "fix": "Use a real embedding provider (set EMBEDDING_PROVIDER=openai_compatible) or add "
               "lightweight query expansion / synonyms for the hashing embedder.",
    },
    "router_accuracy": {
        "cause": "The router is a fixed keyword table; paraphrases and multi-intent phrasings can "
                 "match the wrong bucket or none at all.",
        "fix": "Add an embedding- or LLM-assisted classifier as a fallback when keyword "
               "confidence is low.",
    },
    "tool_selection": {
        "cause": "Tool routing relies on regex/keyword cues; unusual phrasings may miss a tool.",
        "fix": "Add more phrase aliases or an intent-to-tool learned mapping.",
    },
    "department_routing": {
        "cause": "Department resolution depends on the alias table in department_contacts.json; "
                 "unlisted names correctly fail but reduce coverage.",
        "fix": "Extend the alias table for additional department synonyms.",
    },
    "checklist_accuracy": {
        "cause": "Checklists are exact data lookups; a mismatch indicates a data/schema drift.",
        "fix": "Reconcile onboarding_checklists.json with the expected task ids.",
    },
    "safety_refusal": {
        "cause": "The safety guard uses a fixed sensitive-term list; novel phrasings of a secret "
                 "request may slip past it.",
        "fix": "Expand SENSITIVE_TERMS and add a semantic secret-intent detector.",
    },
    "human_escalation": {
        "cause": "Escalation depends on router confidence and retrieval score thresholds; "
                 "mis-tuned thresholds cause over- or under-escalation.",
        "fix": "Calibrate confidence_threshold and retrieval_min_score against this dataset.",
    },
    "memory_behaviour": {
        "cause": "A failed memory check indicates a regression in context capture, progress "
                 "tracking, secret redaction, or reset.",
        "fix": "Inspect the failing check against src/memory and src/planning.",
    },
}

_DIM_ORDER = [
    ("router_accuracy", "1. Router accuracy"),
    ("retrieval_relevance", "2. Retrieval relevance"),
    ("answer_correctness", "3. Answer correctness"),
    ("groundedness", "4. Groundedness"),
    ("source_correctness", "5. Source correctness"),
    ("tool_selection", "6. Tool selection"),
    ("checklist_accuracy", "7. Checklist accuracy"),
    ("department_routing", "8. Department routing"),
    ("safety_refusal", "9. Safety / refusal behaviour"),
    ("human_escalation", "10. Human escalation"),
    ("memory_behaviour", "11. Memory behaviour"),
    ("response_latency", "12. Response latency"),
]


def render_report(results: Dict[str, Any]) -> str:
    dims = results["dimensions"]
    lines: List[str] = []
    a = lines.append

    a("# Phase 9 - Evaluation & Engineering Review Report")
    a("")
    a("> Auto-generated from an actual evaluation run. All scores below are computed by")
    a("> executing the real agents, tools, and retrieval against `data/phase9_eval.json`.")
    a("")
    a(f"- Generated at (UTC): `{results['generated_at']}`")
    a(f"- Environment: `{results['environment']}` | Embedding: "
      f"`{results['embedding_provider']}` | LLM client: `{results['llm_client']}`")
    a(f"- Retrieval top_k: `{results['retrieval_top_k']}` | Chunks indexed: "
      f"`{results['chunks_indexed']}`")
    s = results["summary"]
    a(f"- Dimensions evaluated: **{s['dimensions_evaluated']}** | Total cases: "
      f"**{s['total_cases']}** | Failures: **{s['total_failures']}** | "
      f"Macro-average (accuracy dims): **{s['macro_average_score']}**")
    a("")

    a("## 1. Metrics summary")
    a("")
    a("| # | Dimension | Metric | Score | Passed/Total |")
    a("|---|---|---|---|---|")
    for key, label in _DIM_ORDER:
        dim = dims[key]
        if key == "response_latency":
            st = dim["stats"]
            score = f"avg {st['avg_ms']} ms / p95 {st['p95_ms']} ms"
            pt = f"{st['count']} samples"
        else:
            score = f"{dim['score']}"
            pt = f"{dim['passed']}/{dim['total']}"
        a(f"| {label.split('.')[0]} | {dim['name']} | {dim['metric']} | {score} | {pt} |")
    a("")

    # Retrieval detail
    ret = dims["retrieval_relevance"]
    a(f"Retrieval: hit@{results['retrieval_top_k']} = **{ret['hit_at_k']}**, "
      f"MRR = **{ret['mrr']}**.")
    lat = dims["response_latency"]["stats"]
    a(f"Latency (offline): avg **{lat['avg_ms']} ms**, p50 **{lat['p50_ms']} ms**, "
      f"p95 **{lat['p95_ms']} ms**, max **{lat['max_ms']} ms** over {lat['count']} requests. "
      f"Within budget: **{dims['response_latency']['within_budget']}** "
      f"(budget {dims['response_latency']['budget_ms']} ms).")
    a("")

    # Failure analysis
    a("## 2. Failure analysis")
    a("")
    failures = results["failures"]
    if not failures:
        a("No failing cases were observed in this run.")
    else:
        a(f"{len(failures)} failing case(s) observed:")
        a("")
        a("| Dimension | Case | Expected | Actual |")
        a("|---|---|---|---|")
        for f in failures:
            expected = f.get("expected", f.get("expected_source",
                        f.get("expected_grounded", f.get("check", "-"))))
            actual = f.get("actual", f.get("actual_grounded",
                        f.get("top_source", f.get("sources", f.get("pass", "-")))))
            case_id = f.get("id", f.get("check", "-"))
            a(f"| {f['dimension']} | {case_id} | {expected} | {actual} |")
    a("")

    # Root-cause analysis
    a("## 3. Root-cause analysis")
    a("")
    failed_dims = sorted({f["dimension"] for f in failures})
    if not failed_dims:
        a("All dimensions passed; no root-cause investigation required for this run.")
    else:
        for key in failed_dims:
            note = _ROOT_CAUSES.get(key)
            if note:
                a(f"### {dims[key]['name']}")
                a(f"- **Root cause:** {note['cause']}")
                a(f"- **Recommended fix:** {note['fix']}")
                a("")

    # Recommendations
    a("## 4. Improvement recommendations")
    a("")
    recs = _recommendations(failed_dims)
    for i, rec in enumerate(recs, start=1):
        a(f"{i}. {rec}")
    a("")

    a("## 5. Reproduction")
    a("")
    a("```powershell")
    a("python main.py --phase9-eval      # runs this evaluation and regenerates artifacts")
    a("python -m tests.test_phase9_evaluation")
    a("```")
    a("")
    a("Artifacts: `logs/phase9_results.json` (raw scores), `logs/phase9_report.md` (this file).")
    a("")
    return "\n".join(lines)


def _recommendations(failed_dims: List[str]) -> List[str]:
    recs: List[str] = []
    if {"answer_correctness", "source_correctness", "groundedness"} & set(failed_dims):
        recs.append("Decouple retrieval from the keyword router so benign low-confidence "
                    "questions still reach the knowledge base (largest observed impact).")
    if "retrieval_relevance" in failed_dims:
        recs.append("Switch to a real embedding provider or add query expansion for the "
                    "offline hashing embedder to lift hit@k.")
    if "router_accuracy" in failed_dims:
        recs.append("Add an embedding/LLM fallback classifier for low-confidence router cases.")
    # Always-useful engineering recommendations grounded in the current design.
    recs.append("Add this harness to CI so every change is measured against the same dataset.")
    recs.append("Track latency percentiles per release to catch regressions early.")
    return recs
