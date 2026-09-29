# Phase 8 - Deployment Readiness Analysis

> Week 21 Capstone · AI Developer Onboarding Copilot for SaaS Engineering Teams
> Source of truth: `AI_Developer_Onboarding_Copilot_BLUEPRINT.md` + Phases 2-7.
> Scope: **Phase 8 only.** No Phase 9 evaluation harness, metrics, or capstone audit.

This document records the Phase 8 implementation, evidence, design decisions, and
verification results. Phases 2 through 7 remain unchanged and continue to run.

---

## 1. Objective

Make the copilot deployable and operable: package it, separate development and production
configuration, emit structured logs, measure latency, and fail gracefully when the RAG, LLM, or
tool layers break. The goal is that the whole project can be started from a **clean, offline
environment** and behave predictably under failure - never crashing the UI, never leaking
secrets. All evidence below is real program output captured during validation, not description.

---

## 2. Phase 8 architecture

Phase 8 introduces a single service facade that both the CLI and the Streamlit UI call, plus a
`runtime` package that adds the operational concerns around the existing agents.

```text
UI / CLI request
   -> CopilotService.ask / run_tool     # one entry point for both surfaces
   -> measure() latency                 # perf_counter around the work
   -> Phase 4 RAG agent (or tool)       # existing behaviour, unchanged
   -> try/except -> typed CopilotError  # RAG / LLM / tool failures caught
   -> log_event (structured, redacted)  # text in dev, JSON in prod
   -> ServiceResponse                    # answer, sources, latency_ms, degraded, error
   -> graceful message on degrade        # UI/CLI show a safe, friendly message
```

The degrade path is deterministic and auditable: a failure in retrieval, the LLM, or a tool is
converted into a typed error, logged, and returned as `degraded=True` with a user-safe message -
the surface never sees a raw traceback.

### Components

| Component | File | Responsibility |
|---|---|---|
| Config (extended) | `src/config.py` | `app_env`, `log_format`, `request_timeout_seconds`, `is_production` |
| Error taxonomy | `src/runtime/errors.py` | `CopilotError` base + `ConfigError`, `RAGFailure`, `LLMFailure`, `ToolFailure` |
| Latency | `src/runtime/latency.py` | `measure()` context manager -> `Timed.elapsed_ms` |
| Structured logging | `src/runtime/structured_logging.py` | Text/JSON formatter, secret redaction, `log_event` |
| Offline LLM | `src/runtime/offline_llm.py` | `GroundedExtractiveLLM`, `FailingLLM`, `default_llm_client` |
| Health check | `src/runtime/health.py` | `healthcheck()` verifies config, knowledge, data, log dir |
| Service facade | `src/runtime/service.py` | `CopilotService.ask` / `run_tool`, degrade handling |
| Web UI | `app.py` | Streamlit front end with graceful error messages |
| Packaging | `Dockerfile`, `.dockerignore` | Reproducible, health-checked container image |
| Environment | `.env.example`, `requirements.txt` | Documented config + pinned dependencies |
| CLI | `main.py` | `--phase8-demo`, `--health` |
| Tests | `tests/test_phase8_runtime.py` | Latency, health, redaction, RAG/LLM/tool degrade |

---

## 3. Environment and production-style configuration separation

`Config` now reads three new environment variables and exposes a derived flag:

```text
APP_ENV                 = development | production   (default development)
LOG_FORMAT              = text | json               (default text)
REQUEST_TIMEOUT_SECONDS = 30.0                       (default)
Config.is_production    = app_env.lower() == "production"
```

Development defaults to human-readable text logs; the container image sets `APP_ENV=production`
and `LOG_FORMAT=json` so production emits machine-parseable single-line JSON. No secrets live in
config - only the LLM key, which is read from the environment and never logged. `.env.example`
documents every variable so the setup is reproducible.

---

## 4. Structured logging

`get_structured_logger` selects a formatter from `config.log_format`. Both formats route through
the same redaction step, so sensitive terms never reach disk regardless of format. Events are
emitted with `log_event(logger, event, level, **fields)`, which attaches arbitrary structured
fields (latency, degrade state, query) to the record.

Verified in a fresh production-profile process (`APP_ENV=production LOG_FORMAT=json`), with a
secret deliberately placed in the `query` field:

```json
{"ts": "2026-09-28T17:31:33.585128+00:00", "level": "INFO", "logger": "structured.demo",
 "env": "production", "message": "answer", "event": "answer", "latency_ms": 3.2,
 "query": "[REDACTED: possible sensitive content]", "degraded": false}
```

The secret value is redacted in the emitted log line - the redaction from Phase 2/3 is reused,
so the deployment layer inherits the same safety guarantee.

---

## 5. Error handling and failure taxonomy

`src/runtime/errors.py` defines a small typed hierarchy so each failing layer is attributable:

```text
CopilotError
  ├── ConfigError    # bad/missing configuration
  ├── RAGFailure     # retrieval backend unavailable or erroring
  ├── LLMFailure     # LLM provider outage / bad response
  └── ToolFailure    # tool raised or returned an unsuccessful result
```

`CopilotService.ask` wraps the RAG/LLM call in `try/except`; any failure becomes a
`ServiceResponse(degraded=True, error=...)` carrying a user-safe message, and is logged as
`answer_failed`. `run_tool` similarly degrades on any tool exception or unsuccessful
`ToolResult`.

---

## 6. Latency measurement

`measure()` is a context manager that records wall-clock milliseconds via `perf_counter` and
stores the result on a `Timed` dataclass in its `finally` block, so latency is captured even
when the wrapped work raises. Every `ServiceResponse` carries `latency_ms`, which the CLI and UI
display.

---

## 7. Tool / RAG / LLM failure handling (demonstrated)

Command: `python main.py --phase8-demo` (offline; deterministic). This is actual captured
output.

**Health (startup readiness):**

```text
Health: healthy=True env=development log_format=text
       checks={'config_loaded': True, 'knowledge_dir': True, 'data_dir': True,
               'data_files': True, 'log_dir_writable': True}
```

**Normal request (latency + sources, not degraded):**

```text
Query: How do I request Git repository access?
Answer: Based on the approved documentation: 1. Open the access portal and select "Git
        repository access" (demo form). (Source: access_request_sops.md ...)
Sources: ['access_request_sops.md ...', 'faq.md ...', 'environment_setup.md ...',
          'engineering_onboarding.md ...'] | Latency: 2.35 ms | Degraded: False
```

**RAG failure handling** (a broken retriever raises during retrieval):

```text
Degraded: True | Error: simulated retrieval backend outage
Answer: Something went wrong while answering that. The team has been notified; please try
        again shortly.
```

**LLM failure handling** (`FailingLLM` raises `LLMFailure`):

```text
Degraded: True | Error: simulated LLM provider outage
Answer: Something went wrong while answering that. The team has been notified; please try
        again shortly.
```

**Tool failure handling** (unknown department, graceful recovery):

```text
Degraded: True | Error: No verified contact found for department 'Legal'. | Latency: 0.59 ms
Answer: I couldn't complete that action just now. Please try again, or contact the responsible
        team if it keeps happening.
```

In every failure case the surface receives a friendly message and a `degraded` flag - never a
stack trace - and the underlying cause is logged (`answer_failed` / `tool`) for operators.

---

## 8. Graceful UI error messages

`app.py` is a Streamlit front end over `CopilotService`. `_load_service()` is cached so the
retriever/index build once. Every interaction is wrapped in `try/except`; on any error the UI
shows "Something went wrong answering that..." rather than crashing, and when a response is
`degraded` it surfaces a warning alongside the safe message. Answers show sources and measured
latency. The file was syntax-validated here (Streamlit is installed inside the container image,
so the UI runs there without a local install).

---

## 9. Reproducible setup and clean-environment startup

- **Offline defaults**: the hashing embedder and `GroundedExtractiveLLM` mean no API key or
  network is required; `default_llm_client()` only upgrades to a real provider when a key is set.
- **Pinned dependencies**: `requirements.txt` adds `streamlit`, `python-dotenv`, and `pytest`;
  FAISS is left optional/commented so the base install stays lightweight.
- **Container**: `Dockerfile` (python:3.12-slim) sets production env defaults, installs
  requirements, exposes 8501, runs `streamlit run app.py`, and wires `HEALTHCHECK` to
  `python main.py --health`. `.dockerignore` keeps the image lean.
- **Health CLI**: `python main.py --health` prints the JSON report and returns exit code 0 when
  healthy - suitable for container and CI gating.

Verified `python main.py --health`:

```json
{
  "healthy": true,
  "environment": "development",
  "log_format": "text",
  "checks": {
    "config_loaded": true, "knowledge_dir": true, "data_dir": true,
    "data_files": true, "log_dir_writable": true
  }
}
```
Exit code: `0`.

---

## 10. Tests and verification

`tests/test_phase8_runtime.py` covers:

1. `measure()` records elapsed time (>= a slept interval).
2. `healthcheck()` reports healthy in the project layout.
3. `JsonFormatter` redacts secrets placed in event fields.
4. `CopilotService.ask` returns a real answer with `latency_ms` and `degraded=False`.
5. A broken retriever is handled gracefully (`degraded=True`, safe message).
6. An LLM outage (`FailingLLM`) is handled gracefully.
7. A failing tool is handled gracefully.

Completed checks:

- Editor diagnostics reported no errors in the Phase 8 files.
- `python -m tests.test_phase8_runtime` -> **7/7 passed** (standard-library harness).
- `python main.py --phase8-demo` prints real health, latency, and all three degrade paths.
- `python main.py --health` -> healthy JSON, exit code 0.
- Production JSON logging verified in a fresh process with secret redaction.
- No regressions: `python -m tests.test_phase6_memory` -> 8/8, `test_phase7_adaptation` -> 6/6.
- `pytest` is not installed here; on a machine with `pip`, the same suites run with
  `python -m pytest -q`.

---

## 11. Phase 8 limitations

1. **Simulated failures** - the RAG/LLM/tool outages in the demo are injected (`_BrokenRetriever`,
   `FailingLLM`, unknown department) to prove the degrade path deterministically; they are not
   real provider incidents.
2. **Single-process service** - `CopilotService` is an in-process facade, not a horizontally
   scaled API; there is no queue, retry/backoff, or circuit breaker yet.
3. **Local file logging** - structured logs go to console and `logs/structured.log`; shipping to
   a central log aggregator is out of scope.
4. **Health check is structural** - it verifies config, knowledge, data files, and a writable
   log dir, but does not probe a live LLM endpoint.
5. **Offline LLM quality** - the default responder is extractive over approved context for
   reproducibility; answer quality improves when a real LLM is configured.

---

## 12. Explicitly deferred

Not implemented in Phase 8:

- Phase 9 evaluation framework, dataset, metrics, and report
- The final capstone audit
- Real cloud deployment, orchestration, autoscaling, or secrets management
- Retry/backoff, circuit breakers, or rate limiting
- Central log/metric aggregation and alerting
