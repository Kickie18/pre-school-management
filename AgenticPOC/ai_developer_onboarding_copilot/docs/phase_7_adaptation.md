# Phase 7 - Adaptive Behaviour Analysis

> Week 21 Capstone · AI Developer Onboarding Copilot for SaaS Engineering Teams
> Source of truth: `AI_Developer_Onboarding_Copilot_BLUEPRINT.md` (Section 9) + Phase 6 memory.
> Scope: **Phase 7 only.** No Phase 8 deployment, no Phase 9 evaluation harness.

This document records the Phase 7 implementation, evidence, design decisions, and
verification results. Phases 2 through 6 remain unchanged and available for comparison.

---

## 1. Objective

Let the copilot learn from user feedback and adjust how it answers. Phase 7 captures free-text
feedback ("the answer is too technical"), stores it, analyzes it into style preferences, and
re-renders answers accordingly. All before/after evidence is real program output produced by
deterministic transforms - nothing is fabricated.

---

## 2. Phase 7 architecture

```text
user feedback ("too technical")
   -> classify_feedback           # map free text to a fixed signal (e.g. "simplify")
   -> FeedbackStore.add           # persist normalized feedback to a JSON log
   -> analyze(feedback log)       # derive StylePreferences (latest wins per dimension)
   -> AdaptiveResponder.render    # re-render the base answer under the new preferences
   -> before/after comparison     # same question, standard vs adapted output
```

The learning loop is deterministic and auditable: a known feedback phrase maps to a known
signal, which changes exactly one preference dimension, which triggers a specific text
transform. This is what makes the before/after evidence trustworthy.

### Components

| Component | File | Responsibility |
|---|---|---|
| Feedback model | `src/adaptation/feedback.py` | `Feedback` + `classify_feedback` (text -> signal) |
| Feedback store | `src/adaptation/feedback_store.py` | Append-only JSON persistence; ignores unknown text |
| Preferences | `src/adaptation/preferences.py` | `StylePreferences` + `analyze` (latest wins per dimension) |
| Responder | `src/adaptation/responder.py` | Deterministic simplify/shorten/expand/tone transforms |
| Adaptive agent | `src/agent/phase7_agent.py` | Answer, record feedback, produce before/after `compare` |
| CLI | `main.py` | `--phase7-demo` (two feedback scenarios, offline) |
| Tests | `tests/test_phase7_adaptation.py` | Classification, storage, analysis, real adaptation |

---

## 3. User feedback and classification

Feedback is free text. `classify_feedback` maps it to one of a fixed, auditable set of signals
using ordered phrase rules; unrecognized feedback returns `None` and is ignored (so noise never
changes behaviour):

| Signal | Example feedback | Effect |
|---|---|---|
| `simplify` | "too technical", "jargon", "confusing" | technical_level -> beginner |
| `shorten` | "too long", "too verbose", "tl;dr" | verbosity -> concise |
| `expand` | "too brief", "more detail", "too vague" | verbosity -> detailed |
| `formalize` | "too casual", "unprofessional" | tone -> formal |
| `casual` | "too formal", "too stiff" | tone -> casual |

---

## 4. Feedback storage

`FeedbackStore` is an append-only JSON log. `add(text)` classifies the text first: only
recognized feedback is stored (with a UTC timestamp, the optional query, the raw text, and the
signal). Unknown text is not stored and returns `None`. `reset()` clears the log for a clean,
reproducible demo. The store records only normalized feedback - never response content or
secrets.

---

## 5. Feedback analysis and preferences

`StylePreferences` has three independent dimensions with neutral defaults:

```text
technical_level: standard | beginner | expert
verbosity:       standard | concise  | detailed
tone:            neutral  | formal   | casual
```

`analyze` replays the stored feedback in order; for each dimension the **most recent** relevant
signal wins. Because the dimensions are independent, "too technical" then "too long" yields
`technical_level=beginner` AND `verbosity=concise` at the same time, and any dimension can be
re-adjusted later by newer feedback.

---

## 6. Behaviour adjustment (deterministic transforms)

`AdaptiveResponder.render(base_text, prefs)` applies real, inspectable transforms:

- **beginner** (`_simplify`): annotate the first occurrence of each known jargon term with a
  plain-language gloss (VPN, SSO, authenticate, certificate, provision, repository) and prepend
  "In plain language:".
- **concise** (`_shorten`): drop parenthetical glosses and keep the first sentence only.
- **detailed** (`_expand`): append an extra practical detail.
- **formal / casual**: adjust the lead-in phrasing.

The transforms operate on a small, stable content bank so the same question always yields the
same base answer, which makes the before/after difference attributable purely to the feedback.

---

## 7. Demonstrated before/after evidence

Command: `python main.py --phase7-demo` (offline; starts from a cleared feedback log). This is
actual captured output, not a description.

**Scenario 1 - "The answer is too technical." (`simplify`)**

Preferences: `technical_level=standard` -> `technical_level=beginner`

```text
BEFORE: To request VPN access, open an access request in the IT portal and authenticate with
        SSO. IT will provision a certificate for the VPN client, which you install to reach
        the internal network. Approval involves your manager and the IT helpdesk.

AFTER:  In plain language: To request VPN (a secure connection to the company network) access,
        open an access request in the IT portal and authenticate (prove who you are when
        signing in) with SSO (one login that works across tools). IT will provision (set up
        for you) a certificate (a digital ID file) for the VPN client, ...
```

**Scenario 2 - additional "That was too long." (`shorten`)**

Preferences: `technical_level=beginner, verbosity=standard` -> `technical_level=beginner, verbosity=concise`

```text
BEFORE: In plain language: To request VPN (a secure connection ...) access, ... [3 sentences]

AFTER:  In plain language: To request VPN access, open an access request in the IT portal and
        authenticate with SSO.
```

Scenario 2 shows the two dimensions composing: the answer stays beginner-oriented (plain
lead-in kept) while becoming concise (glosses dropped, later sentences removed). After the run,
the feedback log contains 2 stored entries.

---

## 8. Tests and verification

`tests/test_phase7_adaptation.py` covers:

1. `classify_feedback` maps known phrases and returns `None` for unrelated text.
2. The store persists recognized feedback and ignores unknown text.
3. `analyze` applies the latest signal per dimension.
4. "Too technical" makes the answer beginner-friendly - asserts the actual added lead-in and a
   specific jargon gloss appear in the AFTER text.
5. "Too long" makes the answer concise - asserts the AFTER text is strictly shorter with at
   most one sentence.
6. Unknown feedback does not change behaviour (before == after).

Completed checks:

- Editor diagnostics reported no errors in the Phase 7 files.
- `python -m tests.test_phase7_adaptation` -> **6/6 passed** (standard-library harness).
- `python main.py --phase7-demo` runs both scenarios and prints real before/after output.
- `pytest` is not installed here; on a machine with `pip`, the same suite runs with
  `python -m pytest -q`.

---

## 9. Phase 7 limitations

1. **Fixed signal vocabulary** - only the listed feedback phrases are recognized; other
   phrasings are ignored rather than interpreted. This is deliberate so behaviour changes stay
   auditable and are never fabricated.
2. **Rule-based rewriting** - transforms are deterministic string operations over a small
   glossary and content bank, not an LLM rewrite. They demonstrate adaptation clearly but are
   not general-purpose paraphrasers.
3. **Global preferences** - preferences are derived from the whole feedback log, not per user
   or per topic; multi-user personalization is out of scope.
4. **Latest-wins analysis** - conflicting feedback is resolved by recency, not by weighting or
   counting frequency.
5. **Small content bank** - the demo answers a couple of onboarding topics; broader coverage
   would come from wiring the responder over Phase 4 RAG answers.

---

## 10. Explicitly deferred

Not implemented in Phase 7:

- Phase 8 deployment readiness (Dockerfile, config separation, latency, failure handling)
- Phase 9 evaluation harness and metrics
- LLM-based response rewriting or paraphrasing
- Per-user or per-topic preference profiles
- Applying learned preferences automatically inside the Phase 4/5/6 agents
