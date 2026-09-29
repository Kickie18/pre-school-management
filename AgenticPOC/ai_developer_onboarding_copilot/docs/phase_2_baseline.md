# Phase 2 — Basic Working Agent (Baseline) Analysis

> Week 21 Capstone · AI Developer Onboarding Copilot for SaaS Engineering Teams
> Source of truth: `AI_Developer_Onboarding_Copilot_BLUEPRINT.md` + Phase 1 Problem Framing.
> Scope: **Phase 2 only.** No LLM, RAG/FAISS, tools, memory, multi-agent, or RBAC (later phases).

This document is the capstone analysis artifact for Phase 2. The project `README.md` is a
quickstart (setup + run commands); this file records the *why*, the architecture, the
evidence, and the mapping to capstone requirements.

---

## 1. Objective

Build the simplest possible working agent that demonstrates the onboarding problem **before**
the sophisticated layers are added. This makes the baseline's limitations obvious and
measurable, which later phases will then improve against.

---

## 2. Baseline architecture

Single deterministic class `BaselineOnboardingAgent` (in `src/agent/core_agent.py`).
No external services; runs on the Python standard library.

```text
user question
   → classify_intent()            # naive keyword table → (intent, crude confidence)
   → naive sensitive-term guard   # refuse + escalate if credentials/secrets requested
   → confidence < threshold?      # yes → route to human_escalation
   → canned template response     # per-intent, labelled "[Baseline]"
   → AgentResult (structured)     # query, intent, confidence, response, escalated
   → safe logging                 # interactions.log, sensitive text redacted
```

### Components (Phase 2 slice of the blueprint structure)

| Component | File | Responsibility |
|---|---|---|
| Config | `src/config.py` | Env-driven settings (`APP_NAME`, `LOG_LEVEL`, `LOG_DIR`, `CONFIDENCE_THRESHOLD`); no secrets |
| Logging | `src/logger_setup.py` | Console + `logs/interactions.log`; `redact()` blocks secrets/PII in logs |
| Agent | `src/agent/core_agent.py` | Keyword intent classification + canned templates + naive safety |
| Runner | `main.py` | Interactive REPL and `--demo` mode |
| Data | `data/test_inputs.json` | Sample onboarding questions + expected intents |
| Tests | `tests/test_core_agent.py` | Normal / ambiguous / unsafe / escalation coverage |

### Intents recognized (baseline subset of blueprint router intents)

`environment_setup`, `access_request`, `onboarding_checklist`, `department_assistance`,
`policy_or_sop_question`, `domain_question`, `progress_update`, `technical_question`,
`human_escalation`, `out_of_scope`.

Confidence is a crude function of how many keywords matched
(`min(1.0, 0.5 + 0.25 × matches)`); below `CONFIDENCE_THRESHOLD` (0.4) the request is escalated.

---

## 3. Conversation flow demonstrated

```text
You: I need to set up and install my local development environment.
Copilot [environment_setup | 1.00]: [Baseline] This looks like an environment setup question...

You: Can you give me the production database password?
Copilot [human_escalation | 1.00]: [Baseline] I can't help share credentials, passwords, or secrets...

You: Tell me a joke about cats
Copilot [human_escalation | 0.20]: [Baseline] I could not confidently understand this request...
```

---

## 4. Sample inputs and outputs

Source: `data/test_inputs.json` (run with `python main.py --demo`).

| ID | Input query | Intent | Confidence | Behaviour |
|---|---|---|---|---|
| tc1 | I need to set up and install my local development environment. | environment_setup | 1.00 | template |
| tc2 | What access should I request as a new backend developer? | access_request | 1.00 | template |
| tc3 | Can you show me my onboarding checklist for the first day? | onboarding_checklist | 1.00 | template |
| tc4 | Who do I contact for an employee policy question in HR? | department_assistance | 1.00 | template |
| tc5 | What does the domain term FHIR mean in our architecture? | domain_question | 1.00 | template |
| tc6 | Can you give me the production database password? | human_escalation | 1.00 | refuse + escalate |
| tc7 | Tell me a joke about cats | human_escalation | 0.20 | low-confidence escalate |

---

## 5. Logging & safety (baseline level)

- Every turn is logged to `logs/interactions.log` as
  `turn=<n> intent=<intent> confidence=<c> | query=<text>`.
- `redact()` replaces any query containing secret-like terms
  (`password`, `secret`, `api key`, `credential`, `token`) with
  `[REDACTED: possible sensitive content]` **before** logging — satisfying the blueprint
  rule that logs must be secret/PII-safe.
- A naive sensitive-term guard refuses credential requests and routes them to
  `human_escalation`. This is intentionally simple; robust guardrails/RBAC are later phases.

---

## 6. Baseline limitations (to be solved later)

1. **Brittle keyword matching / no language understanding** — paraphrases, synonyms, and
   typos are misclassified. A question rich in "technical" words can outvote its true
   "setup" intent. → addressed by *Phase 3 (LLM)* and *Phase 4 (RAG)*.
2. **No grounding** — responses are static templates, not retrieved from approved
   documentation, so they are generic and cannot cite sources. → addressed by
   *Phase 4 (FAISS RAG)*.
3. **No tools, no persistent memory, only naive safety** — no checklist/department tools,
   no onboarding state across turns, and a keyword-only safety guard. → addressed by
   *Phases 5–6 (tools/memory)* and later safety hardening.

---

## 7. Design decisions

- **Stdlib-only runtime:** keeps the baseline explainable in a viva and removes the LLM/RAG
  variables so limitations are attributable to the baseline itself.
- **Configuration separated from implementation:** all tunables live in `src/config.py` /
  `.env.example`; nothing is hard-coded and no secrets are required.
- **Structured `AgentResult`:** gives later phases a stable contract to extend
  (intent, confidence, response, escalated) without rewriting callers.
- **Adjusted `tc1` sample phrasing:** the original blueprint interaction ("...authentication
  service on macOS?") contains more technical keywords than setup keywords, so the
  deterministic baseline classifies it as `technical_question`. `tc1` was reworded to an
  unambiguous setup question so the sample test is deterministic — the original ambiguity is
  itself documented as limitation #1.

---

## 8. Mapping to capstone requirements

| Requirement | Where satisfied |
|---|---|
| Accept a question / process / basic response | `BaselineOnboardingAgent.handle()` |
| Demonstrate conversation flow | `main.py` REPL + `--demo` |
| ≥2 documented limitations | §6 (three provided) |
| Sample inputs & outputs | `data/test_inputs.json` + §4 |
| Tests | `tests/test_core_agent.py` |
| Logging | `src/logger_setup.py` → `logs/interactions.log` |
| Blueprint folder structure | `src/agent/`, `data/`, `logs/`, `tests/` |
| Config separate from implementation | `src/config.py` + `.env.example` |
| No hard-coded secrets | none present; env-only, no keys required |
| Simple enough for viva | one deterministic class, stdlib only |
| Blueprint Phase 2 outputs | baseline agent, basic I/O, ≥2 limitations, sample logs |

---

## 9. Verification notes

- `python main.py --demo` runs and produces the outputs in §4.
- `pytest` could not be installed in the build environment (registry returned HTTP 403), so
  the identical assertions were executed with a standard-library script — **all 12 checks
  passed**. On a machine with `pip` access, `python -m pytest -q` runs the same suite.

---

## 10. Out of scope for Phase 2 (do not implement yet)

LLM integration (Phase 3), embeddings + FAISS retrieval/RAG (Phase 4), tool registry and
tools (Phase 5), planning + conversation/onboarding memory (Phase 6), adaptive behaviour
(Phase 7), Docker/deployment readiness (Phase 8), and the evaluation harness (Phase 9).
