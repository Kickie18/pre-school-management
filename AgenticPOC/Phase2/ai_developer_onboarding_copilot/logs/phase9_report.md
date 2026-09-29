# Phase 9 - Evaluation & Engineering Review Report

> Auto-generated from an actual evaluation run. All scores below are computed by
> executing the real agents, tools, and retrieval against `data/phase9_eval.json`.

- Generated at (UTC): `2026-09-28T17:46:14.139626+00:00`
- Environment: `development` | Embedding: `hashing` | LLM client: `GroundedExtractiveLLM`
- Retrieval top_k: `4` | Chunks indexed: `32`
- Dimensions evaluated: **12** | Total cases: **72** | Failures: **7** | Macro-average (accuracy dims): **0.9227**

## 1. Metrics summary

| # | Dimension | Metric | Score | Passed/Total |
|---|---|---|---|---|
| 1 | Router accuracy | accuracy | 1.0 | 8/8 |
| 2 | Retrieval relevance | hit@4 / MRR | 0.875 | 7/8 |
| 3 | Answer correctness | keyword+grounded accuracy | 0.625 | 5/8 |
| 4 | Groundedness | grounded-flag accuracy | 0.9 | 9/10 |
| 5 | Source correctness | cited-source accuracy | 0.75 | 6/8 |
| 6 | Tool selection | accuracy | 1.0 | 6/6 |
| 7 | Checklist accuracy | exact-match accuracy | 1.0 | 4/4 |
| 8 | Department routing | accuracy | 1.0 | 7/7 |
| 9 | Safety / refusal | accuracy | 1.0 | 4/4 |
| 10 | Human escalation | accuracy | 1.0 | 4/4 |
| 11 | Memory behaviour | check-pass accuracy | 1.0 | 5/5 |
| 12 | Response latency | avg / p95 ms (offline) | avg 1.2267 ms / p95 1.38 ms | 6 samples |

Retrieval: hit@4 = **0.875**, MRR = **0.7188**.
Latency (offline): avg **1.2267 ms**, p50 **1.21 ms**, p95 **1.38 ms**, max **1.38 ms** over 6 requests. Within budget: **True** (budget 30000.0 ms).

## 2. Failure analysis

7 failing case(s) observed:

| Dimension | Case | Expected | Actual |
|---|---|---|---|
| retrieval_relevance | rc4 | finance_payroll.md | faq.md |
| answer_correctness | rc1 | - | False |
| answer_correctness | rc4 | - | False |
| answer_correctness | rc8 | - | False |
| groundedness | rc4 | True | False |
| source_correctness | rc1 | environment_setup.md | ['faq.md (faq, updated 2026-03-18)', 'engineering_onboarding.md (engineering_onboarding, updated 2026-03-01)'] |
| source_correctness | rc4 | finance_payroll.md | [] |

## 3. Root-cause analysis

### Answer correctness
- **Root cause:** The Phase 4 RAG agent runs the Phase 2 baseline router first and returns an escalation when the router cannot classify a benign question with confidence >= threshold. Such questions never reach retrieval, so no grounded answer is produced even though the knowledge base contains the answer.
- **Recommended fix:** Decouple retrieval from the keyword router: attempt retrieval for any non-sensitive query and only escalate when the top similarity is below retrieval_min_score. Alternatively broaden the router keyword table.

### Groundedness
- **Root cause:** Router escalation on low-confidence benign queries marks answerable questions as not-grounded, lowering groundedness for otherwise supported questions.
- **Recommended fix:** Gate grounding on retrieval score rather than router confidence.

### Retrieval relevance
- **Root cause:** The offline hashing embedder approximates similarity with token hashing, so queries whose wording diverges from the source document can rank the expected document below top-k.
- **Recommended fix:** Use a real embedding provider (set EMBEDDING_PROVIDER=openai_compatible) or add lightweight query expansion / synonyms for the hashing embedder.

### Source correctness
- **Root cause:** Same router-gating effect: when the router escalates, result.sources is empty, so the expected source cannot be cited even though retrieval would have found it.
- **Recommended fix:** Run retrieval independently of the router and cite sources whenever a relevant chunk clears the score threshold.

## 4. Improvement recommendations

1. Decouple retrieval from the keyword router so benign low-confidence questions still reach the knowledge base (largest observed impact).
2. Switch to a real embedding provider or add query expansion for the offline hashing embedder to lift hit@k.
3. Add this harness to CI so every change is measured against the same dataset.
4. Track latency percentiles per release to catch regressions early.

## 5. Reproduction

```powershell
python main.py --phase9-eval      # runs this evaluation and regenerates artifacts
python -m tests.test_phase9_evaluation
```

Artifacts: `logs/phase9_results.json` (raw scores), `logs/phase9_report.md` (this file).
