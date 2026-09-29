Phase 2 is completed and working.

Now implement ONLY PHASE 3 of my Week 21 Capstone:
"Make the Agent Smarter."

Use the existing Phase 2 code as the starting point.

Do NOT rewrite the entire project.

Requirements:

1. Integrate the configured LLM.
2. Improve the baseline agent's responses.
3. Create 2–3 prompt variants.
4. Use the SAME test set for every prompt variant.
5. Compare the outputs.
6. Record:
   - correctness
   - relevance
   - groundedness
   - clarity
   - limitations
7. Select the prompt strategy based on documented evidence.
8. Preserve the Phase 2 baseline so the improvement can be demonstrated.
9. Add tests.
10. Do not implement full RAG yet.
11. Do not implement the complete tool system yet.
12. Do not implement advanced memory/planning yet.

Generate the implementation, tests, sample outputs and comparison report.

Do not proceed to Phase 4 until I explicitly ask.

Phase 4:
Phase 3 is completed and tested.

Now implement ONLY PHASE 4:
"Add Knowledge & Retrieval."

Use the existing project and blueprint.

Implement:

1. Knowledge documents under knowledge/raw/
2. Document loading
3. Chunking
4. Embeddings
5. FAISS vector store
6. Semantic retrieval
7. Metadata
8. Top-k retrieval
9. RAG response generation
10. Source references
11. Missing-information handling
12. Retrieval evaluation

Create realistic SAMPLE documents for the capstone, including:

- HR onboarding
- IT setup
- Security policies
- Finance/payroll
- Facilities
- Engineering onboarding
- Access-request SOPs
- API documentation
- Environment setup
- Architecture documentation
- Domain glossary
- FAQ

These are DEMO documents only.

Do not invent real company contacts or policies.

Demonstrate:

User question
→ retrieval
→ relevant chunks
→ LLM
→ grounded answer
→ source

Also demonstrate a question for which the knowledge base has no answer.

Do not implement Phase 5 tools yet.

Phase 5:
Phase 4 is completed and tested.

Now implement ONLY PHASE 5:
"Enable Tool Usage."

Use the existing architecture.

Implement these tools:

1. get_onboarding_checklist
2. get_request_checklist
3. find_department_contact
4. update_onboarding_progress

The tools should support examples such as:

- "What access should I request as a new backend developer?"
- "What should I complete during my first week?"
- "Who handles security access?"
- "What information is required for a database access request?"
- "Mark Git access as completed."

Departments should include:

- HR
- IT
- Security
- Finance/Payroll
- Facilities
- Engineering/DevOps

IMPORTANT:

Contacts and procedures must come from sample knowledge/data files.

Never invent real email addresses or company contacts.

Demonstrate:

User request
→ router
→ tool selection
→ tool execution
→ result
→ final response

Also demonstrate a failed tool call and graceful recovery.

Do not implement Phase 6 yet.

Phase 6:

lalitha S <lalitha.s2393@gmail.com>
1:38 PM (8 hours ago)
to me

Phase 5 is completed and tested.

Now implement ONLY PHASE 6:
"Planning, Memory & Context."

Add:

1. Conversation memory
2. User onboarding context
3. Role/team context
4. Onboarding progress
5. Multi-step onboarding planning
6. Completed/pending tasks
7. Memory reset behaviour
8. Protection against storing passwords, API keys or secrets

Demonstrate a multi-turn conversation:

User:
I joined as a backend developer.

Copilot:
Creates backend developer onboarding checklist.

User:
I completed Git access.

Copilot:
Updates progress.

User:
What should I do next?

Copilot:
Uses the stored onboarding state and recommends the next appropriate task.

Show the memory/state before and after.

Do not implement Phase 7 yet.

Phase 7:
Phase 6 is completed and tested.

Now implement ONLY PHASE 7:
"Adaptive Behaviour."

Add:

1. User feedback
2. Feedback storage
3. Feedback analysis
4. Behaviour adjustment
5. Before/after comparison

Demonstrate at least two feedback scenarios.

For example:

User:
The answer is too technical.

The system should record the feedback and demonstrate how future responses
can be adjusted toward a more beginner-friendly explanation.

Do not fabricate evaluation results.

Show actual before/after evidence.

Do not implement Phase 8 yet.

Phase 8:

lalitha S <lalitha.s2393@gmail.com>
1:38 PM (8 hours ago)
to me

Now implement ONLY PHASE 8:
"Deployment Readiness."

Add:

1. Dockerfile
2. Environment configuration
3. Production-style configuration separation
4. Structured logging
5. Error handling
6. Latency measurement
7. Tool failure handling
8. RAG failure handling
9. LLM failure handling
10. Graceful UI error messages
11. Reproducible setup

Verify the project can be started from a clean environment.

Do not move to Phase 9 yet.

Phase 9:
Now implement ONLY PHASE 9:
"Evaluation & Engineering Review."

Create a complete evaluation framework for the AI Developer Onboarding Copilot.

Evaluate:

1. Router accuracy
2. Retrieval relevance
3. Answer correctness
4. Groundedness
5. Source correctness
6. Tool selection
7. Checklist accuracy
8. Department routing
9. Safety/refusal behaviour
10. Human escalation
11. Memory behaviour
12. Response latency

Create:

- evaluation dataset
- evaluation harness
- metrics
- logs
- evaluation report
- failure analysis
- root-cause analysis
- improvement recommendations

Do not fabricate scores.

All reported scores must come from actually running the evaluation.

Prepare the final capstone demo scenarios.

Final prompt:
The complete Week 21 Capstone is now implemented.

Using the original blueprint and all implemented phases, perform a
CAPSTONE AUDIT.

Do not modify the project yet.

Check:

1. Does every Phase 1 requirement exist?
2. Does Phase 2 demonstrate a baseline?
3. Does Phase 3 demonstrate prompt improvement?
4. Does Phase 4 demonstrate real retrieval/RAG?
5. Does Phase 5 demonstrate actual tool usage?
6. Does Phase 6 demonstrate memory and planning?
7. Does Phase 7 demonstrate adaptation?
8. Does Phase 8 demonstrate deployment readiness?
9. Does Phase 9 contain actual evaluation evidence?
10. Are safety controls implemented?
11. Is RBAC represented?
12. Are HR/IT/Security/Finance/Facilities/Engineering workflows represented?
13. Are onboarding and access-request checklists working?
14. Are contacts retrieved from approved data rather than invented?
15. Are logs generated?
16. Are tests passing?
17. Is the Streamlit UI functional?
18. Can the project be run from a clean environment?
19. Is the README complete?
20. Are there any features claimed in documentation that are not actually implemented?

Create a table:

Requirement | Implemented? | Evidence/File | Test | Missing/Issue

Do not change anything yet.
