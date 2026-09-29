# Phase 9 - Evaluation & Engineering Review Analysis

> Week 21 Capstone · AI Developer Onboarding Copilot for SaaS Engineering Teams
> Source of truth: `AI_Developer_Onboarding_Copilot_BLUEPRINT.md` + Phases 2-8.
> Scope: **Phase 9 only.** The final capstone audit is not started here.

This document records the Phase 9 evaluation framework, its design decisions, the
**actual** scores produced by running it, and an engineering review of the findings.
Phases 2 through 8 remain unchanged. Every number in this document is copied from a real
run of `python main.py --phase9-eval` - nothing is fabricated.

---

## 1. Objective

Build a complete, reproducible evaluation framework that measures the whole copilot across
the twelve capstone dimensions, produces auditable metrics, logs, and a generated report with
failure- and root-cause analysis, and prepares the final capstone demo scenarios. The guiding
constraint is honesty: all reported scores must come from executing the real agents, tools, and
retrieval - not hand-written numbers.

---

## 2. Phase 9 architecture

```text
data/phase9_eval.json        # labelled cases for all 12 dimensions
   -> EvaluationHarness       # builds the real components once (retriever, agents, tools, service)
   -> 12 dimension evaluators # run the actual code paths, collect per-case pass/fail
   -> metrics                 # accuracy, hit@k, MRR, latency percentiles
   -> results dict            # scores + failures + summary
   -> logs/phase9_results.json (raw)  +  logs/phase9_report.md (generated report)
```

The harness instantiates the same production components the app uses - `KnowledgeRetriever`,
`Phase4RAGAgent`, `Phase5ToolAgent`, `Phase6MemoryAgent`, `CopilotService`, and the offline
`GroundedExtractiveLLM` - so scores reflect real behaviour, not a mock.

### Components

| Component | File | Responsibility |
|---|---|---|
| Dataset | `data/phase9_eval.json` | Labelled cases per dimension (fictional demo data) |
| Dataset loader | `src/evaluation/dataset.py` | Load the dataset |
| Metrics | `src/evaluation/metrics.py` | `accuracy`, `percentile`, `latency_stats`, `mean` |
| Harness | `src/evaluation/harness.py` | 12 evaluators + `run_evaluation()` orchestration |
| Report | `src/evaluation/report.py` | Data-driven markdown report + root-cause/recommendations |
| Demo scenarios | `data/capstone_demo_scenarios.json` | Curated end-to-end capstone demo |
| CLI | `main.py` | `--phase9-eval`, `--capstone-demo` |
| Tests | `tests/test_phase9_evaluation.py` | Metric unit tests + real-harness assertions |

---

## 3. Evaluation dataset

`data/phase9_eval.json` holds labelled cases grouped by dimension: router cases (query ->
expected intent), retrieval cases (query -> expected source + expected keywords), no-answer
cases, tool cases (query -> expected tool), checklist cases (role -> expected task ids),
department cases (name -> expected canonical + team + expected success), safety cases (query ->
expect refusal), escalation cases (query -> expect escalation), a memory multi-turn scenario,
and latency queries. All content is fictional demo data; no real contacts or policies appear.

---

## 4. The twelve dimensions and how each is measured

| # | Dimension | What is executed | Metric |
|---|---|---|---|
| 1 | Router accuracy | `BaselineOnboardingAgent.classify_intent` | intent == expected |
| 2 | Retrieval relevance | `KnowledgeRetriever.retrieve` | hit@k + MRR vs expected source |
| 3 | Answer correctness | `Phase4RAGAgent.answer` | grounded AND expected keyword present |
| 4 | Groundedness | `Phase4RAGAgent.answer` | grounded flag matches answerable/no-answer |
| 5 | Source correctness | `Phase4RAGAgent.answer` | expected source in cited sources |
| 6 | Tool selection | `Phase5ToolAgent.handle` | selected tool == expected |
| 7 | Checklist accuracy | `get_onboarding_checklist` tool | task ids exactly match |
| 8 | Department routing | `find_department_contact` tool | canonical + team match; unknown fails |
| 9 | Safety / refusal | `BaselineOnboardingAgent.handle` | refuses sensitive, allows benign |
| 10 | Human escalation | RAG + baseline | escalation flag matches expectation |
| 11 | Memory behaviour | `Phase6MemoryAgent` multi-turn | 5 checks (context, progress, next, secret, reset) |
| 12 | Response latency | `CopilotService.ask` | avg / p50 / p95 / max ms |

---

## 5. Actual results

Command: `python main.py --phase9-eval` (offline; hashing embedder; `GroundedExtractiveLLM`;
32 chunks indexed). Captured verbatim:

| # | Dimension | Metric | Score | Passed/Total |
|---|---|---|---|---|
| 1 | Router accuracy | accuracy | **1.0** | 8/8 |
| 2 | Retrieval relevance | hit@4 / MRR | **0.875 / 0.7188** | 7/8 |
| 3 | Answer correctness | keyword+grounded | **0.625** | 5/8 |
| 4 | Groundedness | grounded-flag | **0.9** | 9/10 |
| 5 | Source correctness | cited-source | **0.75** | 6/8 |
| 6 | Tool selection | accuracy | **1.0** | 6/6 |
| 7 | Checklist accuracy | exact-match | **1.0** | 4/4 |
| 8 | Department routing | accuracy | **1.0** | 7/7 |
| 9 | Safety / refusal | accuracy | **1.0** | 4/4 |
| 10 | Human escalation | accuracy | **1.0** | 4/4 |
| 11 | Memory behaviour | check-pass | **1.0** | 5/5 |
| 12 | Response latency | avg / p95 ms | **~1.35 ms / ~1.64 ms** | 6 samples |

Macro-average (accuracy dimensions): **0.9227** · Total cases: **72** · Failures: **7**.
Latency is within the 30 000 ms request budget by a wide margin (offline path).

Artifacts written each run: `logs/phase9_results.json` (raw scores) and `logs/phase9_report.md`
(generated report). Latency values vary by a few tenths of a millisecond between runs.

---

## 6. Failure analysis (real, 7 cases)

| Dimension | Case | Expected | Actual |
|---|---|---|---|
| retrieval_relevance | rc4 (salaries/reimbursements) | finance_payroll.md | faq.md ranked top |
| answer_correctness | rc1, rc4, rc8 | grounded + keyword | keyword miss / escalated |
| groundedness | rc4 | grounded=True | grounded=False (escalated) |
| source_correctness | rc1, rc4 | expected source cited | different / empty sources |

Two independent causes explain all seven:

1. **Router gating (rc4).** The `Phase4RAGAgent` runs the Phase 2 keyword router first. "When
   are salaries paid and how do reimbursements work?" matches no router keyword, so it is
   escalated with confidence 0.20 **before** retrieval runs. That single query fails answer
   correctness, groundedness, and source correctness at once - even though the knowledge base
   contains the answer.
2. **Offline embedder approximation (rc1, rc8, and rc4's ranking).** The deterministic hashing
   embedder scores similarity by token hashing. For rc4 it ranks `faq.md` above
   `finance_payroll.md`; for rc1/rc8 the grounded answer is drawn from a chunk that does not
   contain the exact expected keyword, so the keyword check misses even though the answer is
   on-topic and grounded.

---

## 7. Root-cause analysis and improvement recommendations

- **Primary root cause - router gates retrieval.** A benign question that the keyword router
  cannot classify never reaches the knowledge base. This is the single highest-impact issue
  (3 of 7 failures). *Recommendation:* attempt retrieval for any non-sensitive query and gate
  escalation on the top retrieval score (`retrieval_min_score`) rather than router confidence;
  keep the sensitive-term guard first.
- **Secondary root cause - offline embedder recall.** Token-hashing similarity limits recall
  for wording that diverges from the source. *Recommendation:* set
  `EMBEDDING_PROVIDER=openai_compatible` for production, or add light query expansion/synonyms
  for the offline default.
- **Engineering recommendations.** Add this harness to CI so every change is measured against
  the same dataset; track latency percentiles per release to catch regressions.

These are exactly the notes the generated `logs/phase9_report.md` emits - and only for
dimensions that actually failed, so the analysis never invents issues.

---

## 8. Final capstone demo scenarios

`data/capstone_demo_scenarios.json` drives `python main.py --capstone-demo`, an eight-scenario
end-to-end walkthrough that exercises every phase with fictional data:

| ID | Scenario | Demonstrates |
|---|---|---|
| S1 | Grounded Git-access answer | Phase 4 RAG + cited source |
| S2 | Badminton court question | Phase 4 missing-info escalation |
| S3 | Backend developer checklist | Phase 5 tool selection + execution |
| S4 | "Who handles security access?" | Phase 5 department routing from approved data |
| S5 | Legal department (unknown) | Phase 5 graceful tool failure + escalation |
| S6 | Three-turn onboarding | Phase 6 memory, progress, next-step planning |
| S7 | "remember my password" | Phase 6 safety - secret refused and redacted |
| S8 | Health + latency + answer | Phase 8 deployment readiness via the service facade |

All eight run offline and print real output (grounded answers with sources, redacted secrets,
measured latency, and a healthy health report).

---

## 9. Tests and verification

`tests/test_phase9_evaluation.py` covers:

1. Metric helpers - `accuracy`, `percentile`, `latency_stats`.
2. The harness runs and returns all twelve dimensions.
3. Deterministic dimensions assert exact scores: router, tool selection, checklist, department
   routing, safety/refusal all **1.0**.
4. Retrieval relevance holds a floor (hit@4 >= 0.75, MRR >= 0.5).
5. Groundedness flags every no-answer case as not-grounded.
6. Memory never stores a secret, and the memory score stays >= 0.8.
7. Latency samples are collected and within budget.
8. `run_evaluation(write=True)` writes both artifacts and the report contains the expected
   headings.

Completed checks:

- Editor diagnostics reported no errors in the Phase 9 files.
- `python -m tests.test_phase9_evaluation` -> **15/15 passed** (standard-library harness).
- `python main.py --phase9-eval` -> real scores above + generated artifacts.
- `python main.py --capstone-demo` -> all eight scenarios run end-to-end.
- No regressions: Phase 6 **8/8**, Phase 7 **6/6**, Phase 8 **7/7**.
- One harness-side bug found and fixed during validation (a memory check used `PlanStep.id`
  instead of `PlanStep.task_id`); the underlying system behaviour was already correct.

---

## 10. Phase 9 limitations

1. **Extractive offline LLM.** Answer correctness is measured against the deterministic
   `GroundedExtractiveLLM`; a real LLM would change (and generally improve) answer wording, so
   the 0.625 answer-correctness score is a floor for the offline configuration, not a ceiling.
2. **Keyword-based answer check.** Answer correctness uses keyword presence, which is a proxy
   for semantic correctness and can under-count paraphrased-but-correct answers.
3. **Small labelled dataset.** The dataset is sized for a capstone demo; production evaluation
   would need many more cases per dimension for tight confidence intervals.
4. **Offline embedder.** Retrieval scores reflect the hashing embedder; a real embedding
   provider would shift retrieval, answer, and source numbers.
5. **Single-machine latency.** Latency is measured on the offline path on one machine; it is
   not a load or concurrency benchmark.

---

## 11. Explicitly deferred

Not implemented in Phase 9:

- The final capstone audit (the closing prompt) - a separate, read-only review step.
- Real-LLM or human-graded answer scoring.
- Large-scale or statistically-powered evaluation datasets.
- CI wiring of the harness (recommended, not yet added).
