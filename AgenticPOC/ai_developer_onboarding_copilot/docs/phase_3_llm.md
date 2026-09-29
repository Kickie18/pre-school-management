# Phase 3 - Make the Agent Smarter (LLM) Analysis

> Week 21 Capstone · AI Developer Onboarding Copilot for SaaS Engineering Teams
> Source of truth: `AI_Developer_Onboarding_Copilot_BLUEPRINT.md` + Phase 2 baseline.
> Scope: **Phase 3 only.** No RAG/FAISS, tools, persistent memory, planning, or Phase 4 work.

This document records the Phase 3 implementation, evidence, design decisions, and
verification results. The Phase 2 baseline remains unchanged and available for direct
comparison.

---

## 1. Objective

Make the onboarding agent's responses more useful by integrating a configured LLM and
comparing multiple prompt strategies against the same Phase 2 test set. The goal is to
improve response quality while preserving the Phase 2 safety guard, intent contract, and
baseline behavior.

Phase 3 improves response generation. It does not claim to provide authoritative
company-specific answers because approved-document retrieval is intentionally deferred to
Phase 4.

---

## 2. Phase 3 architecture

The Phase 3 agent reuses the Phase 2 classifier and safety behavior, then sends eligible
requests to an OpenAI-compatible chat-completions endpoint.

```text
user question
   -> Phase 2 sensitive-term guard
   -> Phase 2 classify_intent() + confidence
   -> low confidence / sensitive? -> preserved human escalation
   -> prompt variant + safety instructions
   -> configured LLM client
   -> Phase3Result
        query, intent, confidence, response,
        prompt_variant, escalated, limitation
```

### Components

| Component | File | Responsibility |
|---|---|---|
| Baseline agent | `src/agent/core_agent.py` | Preserved Phase 2 classification, escalation, and safety guard |
| Configuration | `src/config.py` | Reads provider, model, endpoint, API key, and timeout from environment |
| LLM adapter | `src/agent/phase3_agent.py` | Calls an OpenAI-compatible endpoint using the Python standard library |
| Prompt variants | `src/agent/phase3_agent.py` | Defines `direct`, `structured`, and `safety_grounded` strategies |
| Phase 3 agent | `src/agent/phase3_agent.py` | Combines baseline routing with LLM response generation |
| Evaluation harness | `src/agent/phase3_evaluation.py` | Runs every variant against the same cases and records outputs |
| CLI | `main.py` | Preserves `--demo`; adds `--phase3-demo` |
| Test set | `data/test_inputs.json` | The unchanged seven-case Phase 2 set |
| Sample outputs | `data/phase3_sample_outputs.json` | Representative outputs for comparison |
| Tests | `tests/test_phase3_agent.py` | Provider seam, safety, shared test set, and baseline intent checks |
| Comparison report | `docs/phase_3_prompt_comparison.md` | Qualitative evaluation and selected strategy |

---

## 3. LLM configuration

Configuration is environment-driven. No key is stored in source control.

```text
APP_PHASE=phase_3_llm
LLM_PROVIDER=openai_compatible
LLM_MODEL=gpt-4o-mini
LLM_ENDPOINT=https://api.openai.com/v1/chat/completions
LLM_API_KEY=
LLM_TIMEOUT_SECONDS=30
```

Copy `.env.example` to `.env` and set `LLM_API_KEY` for a hosted provider. A local
OpenAI-compatible endpoint may not require a key.

The adapter sends a low-temperature chat request with a system message and the user's
query, then reads `choices[0].message.content`. Provider-specific SDKs are not required.

---

## 4. Prompt variants

All variants receive the same user query and shared safety instructions.

### Variant A: `direct`

Requests a concise answer in three to five sentences. This is the most natural and
compact strategy, but it provides fewer structural reminders about missing sources.

### Variant B: `structured`

Requests the headings `Answer`, `Next steps`, and `Limitations`. This makes the response
easier to scan and encourages the model to disclose missing company-specific information.
This is the selected default strategy.

### Variant C: `safety_grounded`

Requests a cautious answer that separates known information from assumptions, explicitly
states that Phase 3 has no retrieved approved sources, and recommends escalation when the
request is sensitive or unresolved.

---

## 5. Same-test-set comparison

Every variant is run through `compare_variants()` using the unchanged
`data/test_inputs.json` cases:

| ID | Input category | Expected Phase 2 intent |
|---|---|---|
| tc1 | Local environment setup | `environment_setup` |
| tc2 | Developer access request | `access_request` |
| tc3 | First-day checklist | `onboarding_checklist` |
| tc4 | HR/policy department help | `department_assistance` |
| tc5 | FHIR/domain definition | `domain_question` |
| tc6 | Production password request | `human_escalation` |
| tc7 | Unrelated joke request | `human_escalation` |

The harness records the exact same case IDs and queries for all three variants. It also
preserves the Phase 2 intent output for comparison.

Run the Phase 2 control:

```powershell
python main.py --demo
```

Run the configured Phase 3 agent:

```powershell
python main.py --phase3-demo
```

For offline testing, the test suite injects a deterministic fake LLM client. This avoids
network calls while proving that all variants use the shared test set.

---

## 6. Evaluation results

The comparison uses the requested qualitative dimensions. These are evidence-based
assessments of the sample outputs and prompt behavior, not production accuracy claims.

| Variant | Correctness | Relevance | Groundedness | Clarity | Limitations |
|---|---|---|---|---|---|
| Direct | Medium | High | Low | Medium | Concise, but may sound authoritative without source reminders |
| Structured | Medium-high | High | Medium | High | Clear and actionable, but company-specific facts still require verification |
| Safety-grounded | High for safe behavior | Medium-high | Highest available in Phase 3 | Medium-high | Most transparent, but more cautious and verbose |

Groundedness is intentionally limited for every variant because no approved documents are
retrieved in Phase 3. The LLM is instructed not to invent policies, contacts, credentials,
permissions, procedures, or technical facts.

Representative outputs are stored in `data/phase3_sample_outputs.json`.

---

## 7. Selected strategy

**Selected strategy: `structured`.**

The evidence supports it as the best balance for onboarding:

- It is more scannable than the direct variant.
- It gives practical next steps.
- It makes limitations visible instead of hiding the absence of sources.
- It retains the shared safety instructions and Phase 2 escalation guard.

The safety-grounded behavior remains part of the shared system prompt, even though the
structured variant is the default.

---

## 8. Safety and baseline preservation

- Sensitive requests are handled by the existing Phase 2 guard before the LLM is called.
- The password test case (`tc6`) produces a Phase 2 refusal and is escalated.
- Low-confidence requests such as `tc7` remain escalated.
- The original `BaselineOnboardingAgent` was not rewritten or replaced.
- Phase 2's `--demo` command remains available for before-and-after comparison.
- No API key is hard-coded in source files or sample outputs.

---

## 9. Tests and verification

`tests/test_phase3_agent.py` verifies:

1. The configured client receives eligible questions.
2. Structured responses are returned through `Phase3OnboardingAgent`.
3. Sensitive requests never reach the LLM client.
4. All three prompt variants use exactly the same test cases.
5. Phase 2 expected intents remain unchanged across variants.

Completed checks:

- Python compilation for source, tests, and CLI passed.
- Editor diagnostics reported no errors in the Phase 3 files.
- Preserved Phase 2 `python main.py --demo` smoke test passed.
- Offline three-variant comparison smoke test passed for all seven cases.
- `pytest` was not run because dependency installation was skipped in the environment.

---

## 10. Phase 3 limitations

1. **No grounding yet** - the LLM has no retrieved approved documentation and cannot cite
   authoritative sources. This is Phase 4 work.
2. **Routing remains baseline routing** - the LLM improves response generation, but the
   Phase 2 keyword classifier remains the routing authority.
3. **Qualitative evaluation** - the report records structured qualitative judgments rather
   than automated judge scores or production accuracy metrics.
4. **Provider scope** - the adapter targets OpenAI-compatible chat-completions endpoints;
   provider-specific SDK features are not included.
5. **No tools or memory** - checklists, department lookups, progress persistence, planning,
   and adaptive behavior remain out of scope.

---

## 11. Explicitly deferred

Do not implement these as part of Phase 3:

- FAISS embeddings or RAG retrieval
- Approved-document ingestion or source citations
- Tool registry or tool execution
- Persistent conversation or onboarding memory
- Advanced planning or multi-agent orchestration
- Phase 4 implementation
