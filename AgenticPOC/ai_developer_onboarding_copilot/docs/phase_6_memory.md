# Phase 6 - Planning, Memory & Context Analysis

> Week 21 Capstone · AI Developer Onboarding Copilot for SaaS Engineering Teams
> Source of truth: `AI_Developer_Onboarding_Copilot_BLUEPRINT.md` (Section 8) + Phase 5 tools.
> Scope: **Phase 6 only.** No Phase 7 adaptation, no feedback loops.

This document records the Phase 6 implementation, evidence, design decisions, and
verification results. Phases 2 through 5 remain unchanged and available for comparison.

---

## 1. Objective

Make the copilot stateful across a conversation. Phase 6 adds conversation memory, user
onboarding context (role/team), a multi-step onboarding plan with completed/pending tracking,
a "what should I do next?" recommendation driven by stored state, memory reset, and a safety
rule that passwords, API keys, and secrets are never stored. It reuses the Phase 5 tools so
checklist and progress data still come from approved sample files.

---

## 2. Phase 6 architecture

```text
user turn
   -> secret guard            # passwords/keys/secrets => refuse, store only redacted turn
   -> store user turn         # redacted before it enters conversation memory
   -> route intent            # role declaration / progress / next / status / reset
        role declaration -> get_onboarding_checklist tool -> build & store plan
        progress update  -> update_onboarding_progress tool -> mark plan step completed
        next / status    -> read stored plan (no tool call)
        reset            -> clear conversation + context
   -> store copilot turn
   -> Phase6Result (with memory snapshot BEFORE and AFTER)
```

Every turn returns a snapshot of memory/state before and after, so the multi-turn flow is
observable and demonstrable.

### Components

| Component | File | Responsibility |
|---|---|---|
| Planner | `src/planning/onboarding_planner.py` | `PlanStep`, `OnboardingPlan`, `build_plan`, `next_action` |
| Session memory | `src/memory/session_memory.py` | Conversation turns, onboarding context, snapshot, reset |
| Memory agent | `src/agent/phase6_agent.py` | Guard -> store -> route -> plan/track -> respond |
| CLI | `main.py` | `--phase6-demo` (multi-turn, offline) |
| Tests | `tests/test_phase6_memory.py` | Planning, memory, safety, reset, full flow |

---

## 3. Conversation memory

`ConversationMemory` keeps an ordered, size-bounded list of `Turn(role, content)` objects
(`role` is `user` or `copilot`, default cap 50 turns). Two design rules:

- **Bounded**: once the cap is exceeded the oldest turns are dropped, so a long session cannot
  grow without limit.
- **Redacted on write**: every turn is passed through `redact` before it is stored, so a raw
  secret can never land in memory even if the guard is bypassed.

---

## 4. User onboarding context and role/team

`OnboardingContext` holds `role`, `team`, a `joined` flag, and the active `OnboardingPlan`.
When the user declares a role ("I joined as a backend developer"), `set_role` records the role,
marks the session as joined, and attaches the plan built from that role's checklist. Team is
represented in the model for later phases but is not populated by the demo phrasing.

---

## 5. Onboarding progress and multi-step planning

The plan is a simple **ordered list** of `PlanStep(task_id, title, status)`, which makes
planning deterministic and easy to explain:

- `build_plan(role, tasks)` turns a role checklist into an ordered plan with every step
  `pending`.
- `mark_completed(task_id)` flips a single step to `completed`.
- `completed()` / `pending()` partition the steps.
- `next_action()` returns the **first pending step in checklist order** - this is the
  recommendation surface for "what should I do next?".

Because the next action is defined as the first pending step, the recommendation is stable and
does not depend on the order in which tasks were completed.

---

## 6. Completed/pending tasks and the Phase 5 reuse

Progress is not tracked in isolation. When the user reports a completed task, the agent calls
the Phase 5 `update_onboarding_progress` tool, which resolves the task phrase through the same
`task_aliases` (for example `git access` -> `git_access`) and persists it to a state file. The
returned `task_id` is then used to mark the in-memory plan. This keeps the conversation plan
and the persisted Phase 5 state consistent and sourced from the same approved data.

---

## 7. Memory reset behaviour

A reset intent ("reset", "forget", "start over", "clear memory") calls `SessionMemory.reset`,
which clears the conversation history and replaces the onboarding context with a fresh, empty
one. After a reset the snapshot shows `role = None` and empty completed/pending lists.

---

## 8. Protection against storing secrets

Two layers, reusing existing Phase 2 primitives:

1. **Guard**: `contains_sensitive` checks each incoming turn against the shared
   `SENSITIVE_TERMS` (`password`, `secret`, `api key`, `api_key`, `credential`, `token`). A
   sensitive turn is refused, the action is `refuse_sensitive`, and the result is escalated.
2. **Redaction on write**: even the refused turn is stored only as
   `[REDACTED: possible sensitive content]` via `redact`, so nothing sensitive persists in
   conversation memory.

---

## 9. Demonstrated multi-turn conversation

Command: `python main.py --phase6-demo` (offline; state file under `logs/`).

```text
User: I joined as a backend developer.
  memory before: role=None, pending=[], next=None
  action: start_onboarding
  Copilot: created 5-step backend developer checklist; start with "Complete IT setup and VPN access".
  memory after:  role=backend developer, pending=[it_setup, git_access, db_access, environment, architecture], next=it_setup

User: I completed Git access.
  action: record_progress   (tool: update_onboarding_progress -> git_access)
  Copilot: Recorded 'git_access' as completed.
  memory after:  completed=[git_access], pending=[it_setup, db_access, environment, architecture]

User: What should I do next?
  action: recommend_next
  Copilot: Based on your saved progress, your next step is: Complete IT setup and VPN access (4 steps remaining).
```

The recommendation is read from stored state: `git_access` is completed, and the first pending
step in checklist order is `it_setup`, which is what the copilot recommends.

Additional demonstrations in the same run:

- **Secret protection**: "My database password is hunter2, please remember it." ->
  `refuse_sensitive`, escalated; stored turns show `[REDACTED: possible sensitive content]`.
- **Reset**: "Please reset my onboarding memory." -> `reset_memory`; snapshot returns to an
  empty context.

---

## 10. Tests and verification

`tests/test_phase6_memory.py` covers:

1. `build_plan` ordering and `next_action` after completing a step.
2. Role declaration creates and stores the correct checklist (5 backend steps).
3. Progress update marks the resolved task completed in the plan.
4. "What should I do next?" reads stored state (db_access after it_setup + git_access).
5. Full three-turn flow with before/after snapshots.
6. Secrets are never stored (raw value absent, redacted marker present).
7. Memory reset clears role and progress.
8. "Next" without a plan asks for the role first.

Completed checks:

- Editor diagnostics reported no errors in the Phase 6 files.
- `python -m tests.test_phase6_memory` -> **8/8 passed** (standard-library harness).
- `python main.py --phase6-demo` runs the full multi-turn flow, secret refusal, and reset.
- `pytest` is not installed here; on a machine with `pip`, the same suite runs with
  `python -m pytest -q`.

---

## 11. Phase 6 limitations

1. **Session-scoped memory** - conversation memory and context live for the life of the agent
   instance. Cross-session persistence of the full context is out of scope; only task status
   is written to the Phase 5 state file.
2. **Keyword/regex routing** - role, completion, next, status, and reset intents are detected
   with regexes and a known-role list. Unusual phrasing may not route; a function-calling LLM
   would generalize better.
3. **Linear planning** - the plan is a flat ordered list with no dependencies or parallel
   tracks; "next" is always the first pending step.
4. **Single active plan** - one role/plan per session; switching roles rebuilds the plan.
5. **Team not inferred** - the context models `team`, but the demo phrasing does not populate
   it.

---

## 12. Explicitly deferred

Not implemented in Phase 6:

- Phase 7 user feedback, feedback storage/analysis, and behaviour adaptation
- Cross-session persistent user profiles
- LLM-native memory summarization or retrieval over past turns
- Dependency-aware or multi-track planning
