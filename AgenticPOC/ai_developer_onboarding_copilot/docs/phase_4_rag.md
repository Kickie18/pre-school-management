# Phase 4 - Add Knowledge & Retrieval (RAG) Analysis

> Week 21 Capstone · AI Developer Onboarding Copilot for SaaS Engineering Teams
> Source of truth: `AI_Developer_Onboarding_Copilot_BLUEPRINT.md` (Section 6) + Phase 3 LLM.
> Scope: **Phase 4 only.** No Phase 5 tools, no persistent memory, no planning.

This document records the Phase 4 implementation, evidence, design decisions, and
verification results. Phases 2 and 3 remain unchanged and available for comparison.

---

## 1. Objective

Ground the copilot's answers in approved documentation instead of relying on the model's
prior knowledge. Phase 4 adds a knowledge base, semantic retrieval, and retrieval-augmented
generation (RAG) so answers are traceable to a source and the system can say "I don't know"
when the knowledge base has no relevant content.

---

## 2. Phase 4 architecture

```text
user question
   -> Phase 2 sensitive-term guard        # unchanged safety escalation
   -> semantic retrieval (top-k)          # embed query, search vector store
   -> relevance filter (min score)        # below threshold => missing information
   -> grounded LLM answer + sources       # answer ONLY from retrieved context
   -> RAGResult
        query, answer, grounded, escalated, sources, retrieved
```

Retrieval index build (one-time per run):

```text
knowledge/raw/*.md
   -> load documents + parse metadata
   -> chunk (size 512, overlap 50)
   -> embed each chunk
   -> add vectors + metadata to the vector store
```

### Components

| Component | File | Responsibility |
|---|---|---|
| Documents | `knowledge/raw/*.md` | 12 demo knowledge documents with metadata front matter |
| Loader | `src/rag/loader.py` | Load `.md`/`.txt`, parse `---` metadata block and body |
| Chunker | `src/rag/chunker.py` | Overlapping character windows carrying document metadata |
| Embeddings | `src/rag/embeddings.py` | Offline hashing embedder + OpenAI-compatible adapter |
| Vector store | `src/rag/vector_store.py` | FAISS when installed, cosine fallback otherwise |
| Retriever | `src/rag/retriever.py` | Build index; top-k semantic retrieval with source refs |
| RAG agent | `src/agent/phase4_agent.py` | Guard -> retrieve -> grounded answer / missing-info |
| Evaluation | `src/rag/evaluation.py` | hit@k, MRR, and no-answer detection accuracy |
| Eval data | `data/phase4_eval.json` | Labeled questions + expected sources + no-answer cases |
| CLI | `main.py` | `--phase4-demo` (offline by default) |
| Tests | `tests/test_phase4_rag.py` | Loading, chunking, retrieval, grounding, missing-info, eval |

---

## 3. Knowledge base (demo documents)

Twelve fictional demo documents under `knowledge/raw/`, one per blueprint category:

`hr_onboarding`, `it_setup`, `security_policies`, `finance_payroll`, `facilities`,
`engineering_onboarding`, `access_request_sops`, `api_documentation`, `environment_setup`,
`architecture_docs`, `domain_glossary`, `faq`.

Each document begins with a metadata block using the blueprint metadata keys:

```text
source_file, document_type, department, role, access_level, last_updated
```

All content is clearly labeled fictional demo content, and contacts are placeholder ticket
queues (for example `it-helpdesk`) rather than invented real people, emails, or policies.

---

## 4. Loading, chunking, and metadata

- The loader reads each file, splits the leading `---` metadata block from the body, and
  defaults `source_file` to the filename if missing. Only the standard library is used, so
  no YAML dependency is required.
- The chunker produces overlapping character windows using the blueprint defaults
  `chunk_size = 512` and `overlap = 50`. Each chunk inherits its document's metadata plus a
  `chunk_index`, and is given a stable `chunk_id` of `source_file#index`.
- Metadata travels with every chunk into the vector store so retrieved results can cite the
  source file, document type, department, and last-updated date.

The 12 demo documents produce 32 chunks in the current content.

---

## 5. Embeddings

Two providers are supported through a small seam, mirroring the Phase 3 LLM design:

- `hashing` (default): a deterministic, dependency-free bag-of-words embedder. Tokens are
  lowercased, stop words are removed, and each remaining token is hashed with `hashlib` into
  a fixed number of buckets, then the vector is L2-normalized. Using `hashlib` (not the
  salted built-in `hash`) makes embeddings reproducible across processes.
- `openai_compatible`: calls a real embeddings endpoint with the standard library.

The hashing default lets the entire retrieval pipeline run offline with no API key, which
keeps the capstone reproducible and testable.

---

## 6. Vector store and retrieval

- The vector store uses FAISS (`IndexFlatIP` over normalized vectors) when FAISS and NumPy
  are installed, and otherwise falls back to a pure-Python cosine-similarity search. Both
  paths return the same result shape, so the retriever is agnostic to the backend. In this
  environment the fallback backend is active.
- Retrieval embeds the query, searches for the top `k` (default 4) most similar chunks, and
  returns each hit with its similarity score and a source reference.

---

## 7. Grounded RAG generation and missing-information handling

- Sensitive or low-confidence requests are caught by the preserved Phase 2 guard before any
  retrieval, so credential requests still refuse and escalate without reaching the LLM.
- The agent retrieves top-k chunks and keeps only those at or above `retrieval_min_score`.
- If no chunk clears the threshold, the agent returns an explicit "not found in the approved
  knowledge base" message and escalates. It does not fabricate an answer.
- Otherwise it builds a context block of the relevant chunks (each tagged with its source),
  instructs the LLM to answer only from that context and cite sources, and returns the
  answer together with a de-duplicated list of source references.

---

## 8. Demonstrated flow

Command: `python main.py --phase4-demo` (offline by default).

**Grounded example**

```text
User: How do I request Git repository access?
-> retrieval -> relevant chunks from access_request_sops.md
-> grounded answer citing the source
Sources: access_request_sops.md (access_request_sops, updated 2026-03-05)
```

**No-answer example**

```text
User: How do I book a badminton court in the office gym?
-> passes the intent router but no chunk clears the threshold
-> "I could not find this in the approved knowledge base..." + escalation
```

The no-answer query is intentionally one that passes the Phase 2 router, so it demonstrates
the retrieval missing-information branch rather than baseline low-confidence escalation.

---

## 9. Retrieval evaluation

`data/phase4_eval.json` holds eight labeled questions (query -> expected source) plus two
no-answer questions. `evaluate_retrieval` reports:

- **hit@k**: whether the expected source appears in the top-k results.
- **MRR**: mean reciprocal rank of the expected source.
- **no-answer accuracy**: fraction of no-answer questions whose top score falls below the
  threshold.

Current offline results with the hashing embedder:

| Metric | Value |
|---|---|
| hit@4 | 0.875 |
| MRR | ~0.72 |
| no-answer detection accuracy | 1.0 |

Threshold calibration evidence: grounded queries scored roughly 0.22 to 0.66, while
clearly out-of-scope queries scored about 0.06 to 0.15. `retrieval_min_score` is set to
0.22, which separates the two groups for the offline embedder.

---

## 10. Configuration

New environment-driven settings (see `.env.example`):

```text
KNOWLEDGE_DIR=./knowledge/raw
CHUNK_SIZE=512
CHUNK_OVERLAP=50
RETRIEVAL_TOP_K=4
RETRIEVAL_MIN_SCORE=0.22
EMBEDDING_PROVIDER=hashing
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_ENDPOINT=https://api.openai.com/v1/embeddings
EMBEDDING_DIM=256
```

---

## 11. Tests and verification

`tests/test_phase4_rag.py` covers:

1. All 12 documents load with the required metadata keys.
2. Chunking respects size and overlap.
3. Chunk metadata is carried through.
4. Semantic retrieval returns the expected source.
5. Grounded answers include source references.
6. Missing information is flagged and escalated (using a query that passes the baseline).
7. Sensitive requests never reach the retriever or LLM.
8. Retrieval evaluation reports hits and correct no-answer detection.

Completed checks:

- Editor diagnostics reported no errors in the Phase 4 files.
- `python main.py --phase4-demo` runs end-to-end offline and shows both the grounded and
  no-answer paths plus the evaluation summary.
- The eight test assertions were executed with a standard-library harness (all pass).
- `pytest` is not installed in this environment; on a machine with `pip`, the same suite runs
  with `python -m pytest -q`.

---

## 12. Phase 4 limitations

1. **Lexical retrieval by default** - the offline hashing embedder matches on shared terms,
   so a query with overlapping generic words can retrieve partially related chunks. Real
   semantic embeddings (`openai_compatible`) improve this. `hit@4` is 0.875, not perfect.
2. **Threshold is embedder-specific** - `retrieval_min_score` is calibrated for the hashing
   embedder and should be re-tuned when switching to a real embedding provider.
3. **No access control yet** - retrieval does not enforce `access_level`/RBAC filtering; all
   demo documents are treated as retrievable. Enforcement is a later safety phase.
4. **Demo content only** - the knowledge base is fictional and must not be treated as real
   policy or contact information.
5. **Routing remains baseline routing** - the Phase 2 classifier still guards and gates
   requests before retrieval.

---

## 13. Explicitly deferred

Not implemented in Phase 4:

- Phase 5 tool registry and tools (checklist, department lookup, progress updates)
- Persistent conversation or onboarding memory
- Planning or multi-agent orchestration
- RBAC / access-level enforcement during retrieval
- Production document formats beyond `.md`/`.txt` (PDF/JSON ingestion)
