# Phase 5 - Enable Tool Usage Analysis

> Week 21 Capstone · AI Developer Onboarding Copilot for SaaS Engineering Teams
> Source of truth: `AI_Developer_Onboarding_Copilot_BLUEPRINT.md` (Section 7) + Phase 4 RAG.
> Scope: **Phase 5 only.** No Phase 6 memory, no planning, no multi-agent orchestration.

This document records the Phase 5 implementation, evidence, design decisions, and
verification results. Phases 2, 3, and 4 remain unchanged and available for comparison.

---

## 1. Objective

Give the copilot the ability to take actions, not just answer questions. Phase 5 adds a small
tool layer so the agent can look up onboarding checklists, request procedures, and department
contacts from approved sample data, and can record onboarding progress. It also demonstrates
the full request lifecycle (router -> tool selection -> execution -> response) and a failed
tool call that recovers gracefully.

---

## 2. Phase 5 architecture

```text
user request
   -> Phase 2 sensitive-term guard        # unchanged: credentials => refuse + escalate
   -> baseline router intent              # reused classifier (no hard low-confidence gate)
   -> tool selection                      # pick tool + params from query + intent
   -> tool execution (registry)           # exceptions captured into a failed ToolResult
   -> success  => formatted response + sources
      failure  => graceful recovery message + escalation
   -> Phase5Result
        query, intent, tool, tool_result, response, escalated, sources
```

Key design choice: unlike Phase 4, the Phase 5 agent only hard-escalates on the **sensitive
guard**. A low-confidence baseline classification no longer short-circuits the pipeline, so
requests such as "What should I complete during my first week?" still reach tool selection.

### Components

| Component | File | Responsibility |
|---|---|---|
| Tool registry | `src/tools/registry.py` | `ToolResult` dataclass; register + execute tools safely |
| Onboarding tools | `src/tools/onboarding_tools.py` | The 4 tools, backed by `data/*.json` |
| Tool agent | `src/agent/phase5_agent.py` | Guard -> router -> select -> execute -> respond |
| Contact data | `data/department_contacts.json` | Departments, teams, placeholder channels, aliases |
| Checklist data | `data/onboarding_checklists.json` | Role-based task lists + task aliases |
| Request data | `data/request_checklists.json` | Request owners, required info, SOP refs, steps |
| Progress state | `data/onboarding_state.json` (generated) | Persisted task status (demo) |
| CLI | `main.py` | `--phase5-demo` (offline, no API key) |
| Tests | `tests/test_phase5_tools.py` | Registry, each tool, selection, recovery, safety |

---

## 3. The four tools

All contacts and procedures come from the sample data files. No real email addresses or
company contacts are used; channels are placeholder ticket queues (for example
`it-helpdesk ticket queue (demo placeholder)`).

| Tool | Purpose | Unknown input behavior |
|---|---|---|
| `get_onboarding_checklist(role, team)` | Role-based first-week task list | Unknown role falls back to `default` (success) |
| `get_request_checklist(request_type)` | Owner, required info, SOP, steps for a request | Unknown type returns a failed `ToolResult` |
| `find_department_contact(department)` | Responsible team + placeholder channel | Unknown department returns a failed `ToolResult` |
| `update_onboarding_progress(task, status)` | Record task status to a state file | Unknown task or status returns a failed `ToolResult` |

Aliases are resolved from the data files (for example `database access` ->
`development database access`, `git access` -> `git_access`, `security` -> `Security`), so
natural phrasing maps onto canonical entries without inventing new content.

---

## 4. Tool registry and failure-safe results

- `ToolResult` is a dataclass with `tool`, `success`, `data`, `error`, and `used_sources`,
  plus `.ok(...)` and `.fail(...)` constructors for consistent success/failure shapes.
- `ToolRegistry.register` rejects duplicate names; `execute` looks up the tool and **wraps
  any raised exception** into `ToolResult.fail(...)`. This is the foundation of graceful
  recovery: a crashing tool becomes a structured failure the agent can explain, not an
  unhandled exception.

---

## 5. Tool selection

`Phase5ToolAgent.select_tool(query, intent)` maps a request onto a tool and its parameters
using the routed intent plus lightweight keyword/regex cues, in this priority order:

1. **Progress update** - `mark/set/update/complete/completed/finished/done` and a known task,
   or `progress_update` intent -> `update_onboarding_progress`.
2. **Department contact** - a known department (or a captured `"the <name> department"`
   candidate) with a `who/contact/handles/...` cue or `department_assistance` intent ->
   `find_department_contact`. Unknown departments still reach the tool so it can fail
   gracefully rather than being silently skipped.
3. **Request checklist** - a known request type with an information/`request` cue ->
   `get_request_checklist`.
4. **Onboarding checklist** - `onboarding_checklist` intent or a checklist cue
   (`first week`, `roadmap`, ...) -> `get_onboarding_checklist`.
5. **Access-request by role** - `access_request` intent plus a known role ->
   `get_onboarding_checklist(role)`.

Matching uses **word boundaries** (`\bit\b`), which fixed an earlier bug where the substring
`it` inside `secur`**`it`**`y` caused "Who handles security access?" to resolve to IT. It now
correctly resolves to Security.

---

## 6. Demonstrated flow

Command: `python main.py --phase5-demo` (offline; writes state to `logs/demo_onboarding_state.json`).

Full lifecycle for a successful request:

```text
User: Who handles security access?
-> router intent: access_request
-> tool selected: find_department_contact  (department = Security)
-> tool success: True
-> Response: Security is handled by <team>. Reach them via the <channel> (demo placeholder).
-> Sources: department_contacts.json
-> Escalated: False
```

The five blueprint example queries and their selected tools:

| Query | Tool selected | Result |
|---|---|---|
| What access should I request as a new backend developer? | `get_onboarding_checklist` | success |
| What should I complete during my first week? | `get_onboarding_checklist` | success |
| Who handles security access? | `find_department_contact` | success (Security) |
| What information is required for a database access request? | `get_request_checklist` | success |
| Mark Git access as completed. | `update_onboarding_progress` | success (`git_access` = completed) |

---

## 7. Failed tool call and graceful recovery

```text
User: Who do I contact in the Legal department?
-> router intent: department_assistance
-> tool selected: find_department_contact  (department = legal, extracted candidate)
-> tool success: False  (No verified contact found for department 'legal')
-> Response: "I tried the find_department_contact tool but could not complete it:
             No verified contact found for department 'legal'.
             I will escalate this to a human SME so you are not blocked."
-> Escalated: True
```

This is a genuine **tool execution failure**, not a "no tool matched" skip. The department
candidate is deliberately extracted so the tool runs, returns `ToolResult.fail`, and the agent
produces a recovery message and escalates - demonstrating the required failure path.

---

## 8. Safety behavior (preserved)

- Sensitive requests (credentials, passwords, secrets) are caught by the reused Phase 2
  sensitive terms **before** any tool runs. The agent returns a refusal + escalation and
  selects no tool. Verified: "Can you give me the production database password?" -> no tool,
  escalated.
- Because only the sensitive guard hard-escalates, ordinary low-confidence phrasing still
  reaches tool selection, which is the intended Phase 5 improvement over baseline gating.

---

## 9. Tests and verification

`tests/test_phase5_tools.py` covers:

1. All four tools register in the registry.
2. `get_onboarding_checklist` for a known role and default fallback for an unknown role.
3. `get_request_checklist` alias resolution and failure on an unknown request.
4. `find_department_contact` for a known department and failure on an unknown one.
5. `update_onboarding_progress` persistence to a temp state file and failure on an unknown task.
6. Tool selection for all five blueprint example queries.
7. Failed tool call (Legal) runs the tool, fails, and recovers with escalation.
8. Sensitive requests run no tool and escalate.

Completed checks:

- Editor diagnostics reported no errors in the Phase 5 files.
- A standard-library harness executed the selection/recovery/safety assertions: **5/5**
  example tools correct, failed-tool recovery PASS, sensitive-no-tool PASS.
- `pytest` is not installed in this environment; on a machine with `pip`, the same suite runs
  with `python -m pytest -q`.

---

## 10. Phase 5 limitations

1. **Keyword/regex selection** - tool routing uses cues and known-value lists, not a learned
   tool-calling model. Unusual phrasing may miss a tool; a real function-calling LLM would
   generalize better.
2. **Demo data only** - checklists, request procedures, and contacts are fictional. Channels
   are placeholders and must not be treated as real policy or contact information.
3. **Minimal progress state** - `update_onboarding_progress` writes a flat task->status map to
   a JSON file. It is per-run demo state, not user-scoped persistent memory (that is Phase 6).
4. **No RBAC on tools** - tools do not enforce access levels; any request that matches runs.
5. **Routing still baseline** - intent classification remains the Phase 2 classifier; Phase 5
   adds action selection on top of it rather than replacing the router.

---

## 11. Explicitly deferred

Not implemented in Phase 5:

- Phase 6 persistent conversation / onboarding memory across sessions
- Planning or multi-step task orchestration
- LLM native function-calling / automatic tool argument extraction
- RBAC / access-level enforcement inside tools
- Additional tools beyond the four required by the blueprint
