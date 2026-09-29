# AI Developer Onboarding Copilot

> Week 21 Capstone — **Phase 3: Make the Agent Smarter**.
> Phase 2 remains available as the preserved baseline comparison.

## What Phase 2 is

A minimal, keyword-driven onboarding assistant that demonstrates the basic
conversation flow **before** the sophisticated layers are added. It uses only the
Python standard library at runtime — no LLM, no FAISS, no external services.

```
user question -> classify_intent (keywords) -> canned template response
```

## What Phase 3 adds

Phase 3 sends non-sensitive, confidently classified questions to a configured
OpenAI-compatible chat-completions endpoint. It includes three prompt
variants (`direct`, `structured`, and `safety_grounded`), a shared-test-set
comparison harness, sample outputs, and an evidence-based selection report.
It intentionally does not implement RAG, tools, or persistent memory.

The `structured` strategy is selected as the default because the comparison
report shows the best balance of clarity, relevance, and explicit limitations.

## Folder structure (Phase 3 slice)

```
ai_developer_onboarding_copilot/
├── main.py                    # CLI: interactive + --demo
├── requirements.txt
├── .env.example
├── data/
│   └── test_inputs.json       # sample onboarding questions + expected intents
├── src/
│   ├── config.py              # env-driven config, including LLM settings
│   ├── logger_setup.py        # console + interactions.log, with redaction
│   └── agent/
│       ├── core_agent.py      # preserved Phase 2 baseline
│       ├── phase3_agent.py    # configured LLM + prompt variants
│       └── phase3_evaluation.py # same-set comparison harness
├── tests/
│   ├── test_core_agent.py     # Phase 2 regression tests
│   └── test_phase3_agent.py   # LLM seam, safety, and comparison tests
├── docs/
│   └── phase_3_prompt_comparison.md
└── logs/                      # interactions.log (created at runtime)
```

## Setup

```powershell
# from the project folder
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt   # only needed to run the pytest suite
# The baseline agent + demo run without an LLM key.
```

## How to run

```powershell
# Interactive chat
python main.py

# Run bundled Phase 2 sample inputs
python main.py --demo

# Run the configured Phase 3 LLM against the same inputs
python main.py --phase3-demo

# Phase 4 retrieval-augmented (RAG) demo
python main.py --phase4-demo

# Phase 5 tool-usage demo
python main.py --phase5-demo

# Phase 6 memory + planning (multi-turn) demo
python main.py --phase6-demo

# Phase 7 adaptive-behaviour (feedback -> before/after) demo
python main.py --phase7-demo

# Phase 8 deployment-readiness demo (latency, structured logging, failure handling)
python main.py --phase8-demo

# Phase 9 evaluation framework (real, per-dimension scores + generated report)
python main.py --phase9-eval

# Final capstone demo scenarios (end-to-end across all phases)
python main.py --capstone-demo

# Health check (used by the CLI and Docker HEALTHCHECK)
python main.py --health

# Run tests
python -m pytest -q
```

All demos run **offline** by default (deterministic hashing embedder, no LLM key
required), so the project starts from a clean environment.

## Deployment readiness (Phase 8)

- **Web UI**: `streamlit run app.py` — a failure-tolerant front end over
  `CopilotService`; every interaction shows a graceful message plus sources and
  measured latency.
- **Service facade** (`src/runtime/service.py`): unifies the answer and tool
  paths with latency measurement, structured logging, and graceful handling of
  RAG, LLM, and tool failures.
- **Structured logging** (`src/runtime/structured_logging.py`): human-readable
  text in development, single-line JSON in production (`LOG_FORMAT=json`); all
  logs are secret-redacted.
- **Config separation**: `APP_ENV=development|production` selects environment
  defaults; production images set JSON logging (see `Dockerfile`).
- **Health check** (`src/runtime/health.py`): verifies config, knowledge docs,
  data files, and a writable log dir with no network access.

## Evaluation (Phase 9)

The Phase 9 evaluation framework (`src/evaluation/`) scores twelve dimensions
(router, retrieval, answer correctness, groundedness, source correctness, tool
selection, checklist, department routing, safety/refusal, escalation, memory,
latency) against the labelled dataset `data/phase9_eval.json`. Every score is
computed by running the real agents/tools - none are hard-coded. Running
`python main.py --phase9-eval` regenerates `logs/phase9_results.json` and a
`logs/phase9_report.md` report with failure- and root-cause analysis.

### Run with Docker (reproducible setup)

```powershell
docker build -t onboarding-copilot .
docker run --rm -p 8501:8501 onboarding-copilot
# UI at http://localhost:8501 ; container HEALTHCHECK runs `python main.py --health`
```

## Configuration

Copy `.env.example` to `.env` and adjust as needed. For a real LLM, set
`LLM_API_KEY` and the endpoint/model; local OpenAI-compatible endpoints may leave
the key empty. Leaving embeddings on `hashing` keeps the app fully offline.

## Limitations

1. **Brittle keyword routing** — paraphrases/typos can be misclassified; routing
   is controlled by the preserved baseline classifier.
2. **Offline defaults** — the hashing embedder and offline responder are for
   reproducibility; real embeddings/LLM improve quality when configured.
3. **Naive safety guard** — sensitive-term redaction/refusal only; full RBAC is a
   later hardening concern.
4. **Demo content** — all knowledge, contacts, and procedures are fictional
   placeholders and must not be treated as real policy.
