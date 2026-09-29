# Phase 3 Prompt Comparison

## Scope

Phase 3 adds configured LLM response generation while preserving the Phase 2
keyword classifier and sensitive-request guard. It does not add RAG, tools, or
persistent memory. Every variant is evaluated with the unchanged seven-case
`data/test_inputs.json` test set; the comparison harness records the same case
IDs and queries for every variant.

## Variants and evidence

| Variant | Correctness | Relevance | Groundedness | Clarity | Limitations |
| --- | --- | --- | --- | --- | --- |
| Direct | Medium | High | Low | Medium | Concise, but can sound authoritative without source reminders. |
| Structured | Medium-high | High | Medium | High | Clear headings and next steps; still cannot verify company-specific facts. |
| Safety-grounded | High for safe behavior | Medium-high | Highest available in Phase 3 | Medium-high | Most cautious and transparent, but more verbose and less immediately actionable. |

These are qualitative scores based on the shared sample outputs in
`data/phase3_sample_outputs.json` and the prompt constraints, not claims of
production accuracy. “Groundedness” is intentionally capped because Phase 3
has no approved-document retrieval.

## Selected strategy

Select **structured** as the default. It provides the clearest actionable
format while explicitly requiring limitations and missing information. The
safety-grounded rules remain in the shared system prompt and the Phase 2 guard,
so sensitive and low-confidence requests still escalate without reaching the
LLM.

## Reproduction

Use `compare_variants(load_cases("data/test_inputs.json"), client)` from
`src/agent/phase3_evaluation.py` with a configured client. The test suite uses
a deterministic fake client to verify the same test set and preserves all Phase
2 expected intents.

## Known limitations

- The provider adapter supports OpenAI-compatible chat-completions endpoints;
  it does not add provider-specific SDK behavior.
- No retrieved source is supplied to the model, so responses must not be
  treated as authoritative company policy or setup documentation.
- The Phase 2 classifier remains the routing authority until a later phase.