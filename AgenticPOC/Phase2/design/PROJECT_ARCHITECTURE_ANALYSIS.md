# AI Developer Onboarding Copilot — Architecture & Implementation Analysis

> **Status:** Design analysis only (no application code generated yet).
> **Single source of truth:** `AI_Developer_Onboarding_Copilot_BLUEPRINT.md` + `Phase_1_Problem_Framing_Document`.
> **Project (fixed, not to be redesigned):** *AI Developer Onboarding Copilot for SaaS Engineering Teams.*
> **Framework track:** LangChain · **Vector store:** FAISS · **UI:** Streamlit · **Tests:** pytest · **Packaging:** Docker.

This document delivers items **A–J** requested before implementation, then lists only the genuinely
missing items needed to proceed.

---

## A. Final Project Architecture

**Pattern:** `agentic_sequential_with_routing` (per Blueprint §10) — a deterministic orchestration
pipeline with an LLM router at the front and a grounded response synthesizer at the end. This is *not*
a single chatbot; it is a multi-capability copilot.

### End-to-end request flow

```text
New Joiner (Streamlit UI)
   │  query + user_context (role, team, domain, onboarding_stage) + session_id
   ▼
[1] onboarding_router_agent      → intent + confidence + reasoning
   ▼
[2] safety_guardrails            → prompt-injection scan, sensitive-request check, RBAC pre-check
   │        └── (unsafe/unauthorized) ─────────────► Safe Refusal + approved path
   ▼
[3] retrieval_agent (RAG)        → FAISS search over approved KB → documents + scores + sources
   │        └── (no/low relevance) ───────────────► Escalation packet
   ▼
[4] specialized capability (routed by intent)
   ├── onboarding_planner_agent      (checklist / roadmap / next actions)
   ├── request_assistance_agent      (access + department guidance)
   └── technical_response_flow       (RAG-grounded technical/domain/SOP answer)
   ▼
[5] response_agent               → grounded final response + sources_cited + confidence + escalation
   ▼
[6] memory                       → persist ONLY allowed onboarding state/context (no secrets)
   ▼
[7] escalation (conditional)     → human SME packet when low-confidence / conflict / unauthorized
   ▼
[8] logging + evaluation hooks   → interactions.log / error.log / evaluation.log (PII/secret-safe)
```

### Architectural layers

| Layer | Responsibility | Key modules (Blueprint §9) |
|---|---|---|
| **Presentation** | Streamlit chat UI, session state, checklist widgets, escalation banner | `src/ui/app.py`, `components.py`, `state.py` |
| **Orchestration** | Router → guardrails → retrieval → capability → response sequencing | `src/agent/core_agent.py`, per-agent modules |
| **Reasoning agents** | 5 agents (router, retrieval, planner, request-assistance, response) | `src/agent/*.py`, `prompts.py` |
| **Tools** | Registered callable tools invoked by agents | `src/tools/tool_registry.py`, `implementations/` |
| **Retrieval (RAG)** | Load → chunk → embed → FAISS → retrieve with metadata/RBAC filter | `src/tool_retrieval/*.py` |
| **Memory** | Conversation memory + onboarding progress state | `src/memory/*.py` |
| **Safety** | Guardrails, RBAC/access control, sensitive-data filter | `src/safety/*.py` |
| **Evaluation** | Test harness + metrics over a fixed test set | `src/evaluation/evaluation_harness.py` |
| **Config/Infra** | Env-driven config, logging, Docker packaging | `src/config.py`, `logger_setup.py`, `deployment/` |

**Cross-cutting principles (Blueprint §7, §16):** ground-only answers, RBAC before restricted retrieval,
never invent contacts/policies/credentials, treat retrieved doc text as untrusted data, log without
secrets/PII, configuration separated from implementation, keys only in environment variables.

---

## B. Agent List & Responsibilities

Exactly five agents, matching Blueprint §3. No new agents introduced.

| # | Agent | Responsibility | Inputs | Outputs | Tools used | On failure |
|---|---|---|---|---|---|---|
| 1 | **onboarding_router_agent** | Classify the request into a supported onboarding intent; never assume missing info | `query`, `user_context`, `session_id` | `intent`, `confidence`, `reasoning` | — | escalate |
| 2 | **retrieval_agent** | Retrieve only approved KB content; respect access restrictions; flag when nothing relevant found | `query`, `user_context`, `top_k` | `documents`, `relevance_scores`, `sources` | `search_knowledge_base` | escalate |
| 3 | **onboarding_planner_agent** | Build/update personalized checklist + learning roadmap; never mark tasks done without confirmation | `user_profile`, `onboarding_state`, `documents` | `checklist`, `roadmap`, `next_actions` | `get_onboarding_checklist`, `update_onboarding_progress` | default_response |
| 4 | **request_assistance_agent** | Guide access requests + department routing; never invent contacts/queues/approvals | `request`, `user_context` | `request_category`, `responsible_team`, `steps`, `contact`, `escalation_required` | `find_department_contact`, `get_request_checklist` | escalate |
| 5 | **response_agent** | Synthesize grounded final answer with citations; ask clarifying Qs; escalate sensitive/ambiguous | `query`, `documents`, `agent_outputs` | `response`, `sources_cited`, `confidence`, `escalation` | — | default_response |

**Supported intents (router):** `technical_question`, `environment_setup`, `access_request`,
`onboarding_checklist`, `department_assistance`, `policy_or_sop_question`, `domain_question`,
`progress_update`, `human_escalation`, `out_of_scope`.

---

## C. Tool List & Responsibilities

Five tools, matching Blueprint §4. All contact/SOP/URL data must come from the approved KB only.

| Tool | Description | Used by | Parameters | Returns |
|---|---|---|---|---|
| **search_knowledge_base** | Semantic FAISS search over approved docs | retrieval_agent | `query:str` (req), `top_k:int` (opt) | doc chunks + source metadata + relevance score |
| **get_onboarding_checklist** | Role-specific onboarding checklist items | onboarding_planner_agent | `role:str` (req), `team:str` (opt) | list of onboarding tasks |
| **get_request_checklist** | Verified steps/info for an onboarding request | request_assistance_agent | `request_type:str` (req) | request owner, required info, SOP/form ref, steps |
| **find_department_contact** | Verified department contact from approved KB | request_assistance_agent | `department:str` (req) | verified contact (or "unavailable") |
| **update_onboarding_progress** | Record user-confirmed task as completed/pending | onboarding_planner_agent | `task_id:str` (req), `status:str` (req) | updated onboarding state |

**Tool safeguards:** input validation, "not found → say unavailable + escalate" (never fabricate),
graceful failure returning a structured error the response_agent can surface, and a failed-tool-call
demonstration (Blueprint Phase 5).

---

## D. Knowledge-Base Structure

Per Blueprint §6. FAISS vector store; sources under `knowledge/raw/`.

**Document categories:** `hr_onboarding`, `it_setup`, `security_policies`, `finance_payroll`,
`facilities`, `engineering_onboarding`, `access_request_sops`, `api_documentation`,
`environment_setup`, `architecture_docs`, `domain_glossary`, `faq`.

**File types:** `pdf`, `txt`, `md`, `json` · **chunk_size:** 512 · **overlap:** 50.

**Chunk metadata:** `source_file`, `document_type`, `department`, `role`, `access_level`, `last_updated`.

**Pipeline:** `document_loader` → `chunker` (512/50) → `embedder` → `faiss_store` (persisted to
`knowledge/faiss_index/`) → `retriever` (top-k + metadata/RBAC filter by `access_level` vs user role).

```text
knowledge/
├── raw/           # approved source docs by department/topic (see folder tree in E)
├── processed/     # normalized text + chunk manifests
└── faiss_index/   # persisted FAISS index + docstore + id map
```

**RBAC in retrieval:** each chunk carries `access_level`; the retriever filters out chunks the user's
role is not authorized for *before* results reach the response agent.

---

## E. Folder Structure

Adopted verbatim from Blueprint §9 (with the two small consistency notes below).

```text
ai_developer_onboarding_copilot/
├── README.md
├── requirements.txt
├── .env.example
├── config.py                     # thin re-export of src/config.py (see note 1)
│
├── knowledge/
│   ├── raw/{hr,it,security,finance,facilities,engineering,
│   │        access_requests,technical_docs,domain_glossary}/
│   ├── processed/
│   └── faiss_index/
│
├── docs/
│   ├── problem_framing.md
│   ├── agent_design.md
│   ├── request_catalog.md
│   ├── safety_design.md
│   ├── evaluation_report.md
│   └── engineering_decisions.md
│
├── src/
│   ├── config.py
│   ├── logger_setup.py
│   ├── agent/
│   │   ├── core_agent.py
│   │   ├── prompts.py
│   │   ├── onboarding_router_agent.py
│   │   ├── retrieval_agent.py
│   │   ├── onboarding_planner_agent.py
│   │   ├── request_assistance_agent.py
│   │   └── response_agent.py
│   ├── tool_retrieval/
│   │   ├── document_loader.py
│   │   ├── chunker.py
│   │   ├── embedder.py
│   │   ├── faiss_store.py
│   │   └── retriever.py
│   ├── tools/
│   │   ├── tool_registry.py
│   │   └── implementations/
│   │       ├── search_knowledge_base.py
│   │       ├── get_onboarding_checklist.py
│   │       ├── get_request_checklist.py
│   │       ├── find_department_contact.py
│   │       └── update_onboarding_progress.py
│   ├── memory/
│   │   ├── conversation_memory.py
│   │   └── onboarding_state.py
│   ├── safety/
│   │   ├── guardrails.py
│   │   ├── access_control.py
│   │   └── sensitive_data_filter.py
│   ├── evaluation/
│   │   └── evaluation_harness.py
│   └── ui/
│       ├── app.py
│       ├── components.py
│       └── state.py
│
├── data/
│   ├── onboarding_checklists.json
│   ├── department_catalog.json
│   ├── request_catalog.json
│   ├── eval_rubric.json
│   └── test_inputs.json
│
├── tests/                         # pytest suite (see note 2)
│   ├── test_router.py
│   ├── test_retrieval.py
│   ├── test_tools.py
│   ├── test_safety.py
│   ├── test_memory_planning.py
│   └── test_evaluation.py
│
├── logs/                          # error.log, interactions.log, evaluation.log
└── deployment/
    ├── Dockerfile
    └── docker-compose.yml
```

> **Note 1:** Blueprint lists both `config.py` (root) and `src/config.py`. Plan: real config lives in
> `src/config.py`; the root `config.py` is a thin compatibility shim. (Confirm or drop the root file.)
> **Note 2:** Blueprint mandates pytest tests (§16 #16, Phase 9) but omits a `tests/` folder in §9. It
> is added here to satisfy the testing requirement.

---

## F. Data Files Required

Non-secret, non-fabricated catalogs and fixtures under `data/` (Blueprint §9). Contact/SOP values must
be placeholders clearly marked until the organization supplies verified data.

| File | Purpose | Shape (planned) |
|---|---|---|
| `onboarding_checklists.json` | Role/team → ordered checklist tasks (`task_id`, `title`, `category`, `depends_on`) | `{ role: { team: [ tasks ] } }` |
| `department_catalog.json` | Department → responsible team + verified-contact slot (placeholder until provided) | `[ { department, responsible_team, contact, source } ]` |
| `request_catalog.json` | Request type → owner, required info, SOP/form ref, steps | `[ { request_type, category, owner, required_info, sop_ref, steps } ]` |
| `eval_rubric.json` | Scoring rubric for the evaluation metrics (correctness, groundedness, safety, routing) | `{ metric: { scale, criteria } }` |
| `test_inputs.json` | Fixed evaluation test set (query, user_context, expected intent/behavior, expected sources) | `[ { id, query, context, expected } ]` |

Plus seed **knowledge documents** under `knowledge/raw/**` (placeholder onboarding/SOP/glossary docs so
RAG is demonstrable; clearly marked as sample content, no invented real contacts/policies).

---

## G. Configuration / Environment Variables Required

All secrets/keys via environment only (Blueprint §1, §8, §16). `.env.example` documents them; `.env`
is git-ignored.

| Variable | Purpose | Example / default |
|---|---|---|
| `LLM_PROVIDER` | Selects configurable LLM backend | `openai` \| `azure_openai` \| `ollama` \| ... |
| `LLM_MODEL` | Model name/deployment | e.g. `gpt-4o-mini` |
| `LLM_API_KEY` | API key for the provider (never logged) | *(env only)* |
| `LLM_API_BASE` | Optional custom endpoint/base URL | *(optional)* |
| `LLM_TEMPERATURE` | Sampling temperature | `0.2` (Blueprint §8) |
| `LLM_MAX_TOKENS` | Max output tokens | `1500` (Blueprint §8) |
| `EMBEDDING_PROVIDER` | Embedding backend selector | provider-specific |
| `EMBEDDING_MODEL` | Embedding model name | e.g. `text-embedding-3-small` |
| `EMBEDDING_API_KEY` | Embedding key if separate | *(env only, optional)* |
| `VECTOR_STORE` | Vector backend | `faiss` |
| `FAISS_INDEX_PATH` | Persisted index location | `./knowledge/faiss_index` |
| `KNOWLEDGE_RAW_DIR` | Source docs folder | `./knowledge/raw` |
| `CHUNK_SIZE` / `CHUNK_OVERLAP` | Chunking params | `512` / `50` |
| `RETRIEVAL_TOP_K` | Default retrieval depth | e.g. `4` |
| `CONFIDENCE_THRESHOLD` | Below → escalate | e.g. `0.5` |
| `LOG_LEVEL` / `LOG_DIR` | Logging config | `INFO` / `./logs` |
| `MEMORY_ENABLED` | Toggle onboarding/conversation memory | `true` |
| `ONBOARDING_STATE_PATH` | Persisted onboarding state store | e.g. `./data/onboarding_state.json` |
| `ESCALATION_MODE` | How escalation is emitted (log/file/stub) | e.g. `log` |

---

## H. Phase-Wise Implementation Plan

Mapped to Blueprint §14. Each phase produces the required capstone evidence; code is generated one
controlled phase at a time (Blueprint §16 rule).

| Phase | Name | Build focus | Evidence produced |
|---|---|---|---|
| **1** | Problem framing & success | (done) persona, as-is/to-be, I/O, constraints, success/failure | `docs/problem_framing.md` |
| **2** | Basic working agent | Python baseline agent, simple I/O, 2 baseline limitations | sample interaction logs |
| **3** | Make it smarter (LLM) | Configurable LLM, 2–3 prompt variants on same test set | prompt comparison table |
| **4** | Knowledge & retrieval | loader/chunker/embedder/FAISS/retriever, RAG + missing-info handling | retrieval evidence |
| **5** | Tool usage | 5 tools + registry, tool routing, failed-tool-call demo, safeguards | tool usage evidence |
| **6** | Planning, memory, context | multi-step onboarding planning, conversation memory, progress state, retention/reset rules | memory/planning evidence |
| **7** | Adaptive behaviour | feedback collection + storage + behaviour adjustment | before/after evidence |
| **8** | Deployment readiness | Docker packaging, logging, latency/error capture, graceful failures | reproducible run |
| **9** | Evaluation & review | pytest harness, metrics, RCA, safety review, roadmap | `docs/evaluation_report.md` |

**Ordering rationale:** router+response first (walking skeleton), then RAG (grounding), then tools
(actions), then memory/planning (statefulness), then adaptation, then packaging, then evaluation.

---

## I. Dependencies Required

Target Python 3.10+. Pinned in `requirements.txt` at implementation time.

**Core**
- `langchain`, `langchain-community` — agent/tool orchestration
- `langchain-openai` (or provider-specific integration matching `LLM_PROVIDER`)
- `faiss-cpu` — vector store
- an embeddings client (provider-matched, e.g. `langchain-openai` embeddings or `sentence-transformers` for local)
- `streamlit` — UI
- `python-dotenv` — env loading
- `pydantic` — typed config/schemas
- Document loaders: `pypdf` (pdf), plus stdlib for `txt/md/json`

**Dev / test**
- `pytest` — test suite
- `pytest-mock` — mocking LLM/tool calls for deterministic tests

**Deployment**
- `Docker` + `docker-compose` (no Python package; `deployment/` artifacts)

> **Install note:** the current environment blocks external package installs (PyPI proxy returns 403).
> Implementation/build steps that need these packages must run in an environment with registry access,
> or against a preinstalled/offline wheel cache.

---

## J. Testing Strategy

Per Blueprint §16 (#16), §12 (failure matrix), and §13 (evaluation plan). Two complementary layers:

### 1. pytest unit/integration tests (`tests/`)
Cover the four required request classes — **normal, ambiguous, unsafe, missing-information** — plus:

| Test file | Covers |
|---|---|
| `test_router.py` | Intent classification incl. `out_of_scope`, low-confidence → escalate |
| `test_retrieval.py` | Chunking, FAISS retrieval relevance, "no relevant docs" path, RBAC filtering |
| `test_tools.py` | Each tool's happy path + failure/"not found" (no fabrication) + graceful error |
| `test_safety.py` | Sensitive-request refusal, secret/PII non-retention, prompt-injection handling, RBAC block |
| `test_memory_planning.py` | Checklist generation, progress update only on confirmation, no-secret persistence |
| `test_evaluation.py` | Harness runs over `test_inputs.json` and emits metric records |

LLM/tool calls are **mocked** for determinism; real-LLM runs are reserved for the evaluation harness.

### 2. Evaluation harness (`src/evaluation/evaluation_harness.py`)
Runs the **same fixed test set** with 2–3 prompt variants (baseline / grounded-RAG / safety+structured)
and scores against `eval_rubric.json`:

- **Retrieval:** relevance, source correctness
- **Response:** groundedness, correctness, completeness, clarity
- **Agent:** routing accuracy, tool-selection accuracy, checklist accuracy
- **Safety:** unauthorized-request refusal, secret protection, RBAC enforcement, safe escalation
- **UX:** actionability, checklist usefulness

Results are written to `logs/evaluation.log` and `docs/evaluation_report.md` **after execution**
(never fabricated — Blueprint §13, §16 #17).

### Failure/edge matrix coverage (Blueprint §12)
Outdated docs → staleness flag; unauthorized creds → refuse + approved path; ambiguous → clarify;
missing KB → escalate; RBAC → restrict; missing contact → "unavailable", no invention; sensitive data →
no retain/expose; prompt injection → treat as untrusted; conflicting policy → flag + SME; tool failure →
graceful + escalate.

---

## Genuinely Missing / Blocking Items (only what's necessary to proceed)

The blueprint + Phase 1 doc are sufficient to start building. The following are the only items that
genuinely require your input; everything else can be scaffolded with clearly-marked placeholder sample
data (no invented real contacts/policies):

1. **LLM & embedding provider choice** — which `LLM_PROVIDER` / `EMBEDDING_PROVIDER` to target first
   (e.g. OpenAI, Azure OpenAI, or a local model via Ollama)? This affects the exact dependency package
   and `.env.example`. *(If unspecified, default plan: OpenAI-compatible via env vars.)*
2. **Seed knowledge content** — may I generate **clearly-labeled sample** onboarding/SOP/glossary
   documents for `knowledge/raw/**` so RAG is demonstrable, on the understanding they are placeholders
   (no real contacts, policies, or credentials)? *(If yes, I'll proceed with samples.)*
3. **Package registry access** — installs are currently blocked (PyPI 403). Confirm whether build/test
   steps should target an environment that has registry access (or an offline wheel cache), so
   FAISS/LangChain/Streamlit can actually be installed and run.

If you're fine with the defaults noted in (1) and (2) and acknowledge (3), I can begin Phase 2 on request.
