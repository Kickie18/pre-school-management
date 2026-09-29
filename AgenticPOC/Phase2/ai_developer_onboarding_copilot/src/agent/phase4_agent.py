"""Phase 4 retrieval-augmented onboarding agent.

Pipeline: safety guard -> semantic retrieval -> grounded LLM answer with source
references, or explicit missing-information handling when the knowledge base has
no relevant content. It does not implement Phase 5 tools.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import List

from src.config import config
from src.agent.core_agent import BaselineOnboardingAgent
from src.agent.phase3_agent import LLMClient
from src.rag.retriever import KnowledgeRetriever, RetrievedChunk

RAG_SYSTEM_PROMPT = (
    "You are an AI developer onboarding copilot. Answer ONLY using the provided "
    "approved context. If the context does not contain the answer, say that no "
    "approved source was found and recommend escalation. Never invent policies, "
    "contacts, credentials, permissions, procedures, or technical details. Cite the "
    "source file(s) you used."
)

NO_ANSWER_MESSAGE = (
    "I could not find this in the approved knowledge base, so I cannot answer it "
    "reliably. Please refine the question or escalate to a human SME."
)


@dataclass
class RAGResult:
    """Structured result of a grounded retrieval answer."""

    query: str
    answer: str
    grounded: bool
    escalated: bool
    sources: List[str] = field(default_factory=list)
    retrieved: List[RetrievedChunk] = field(default_factory=list)


class Phase4RAGAgent:
    """Answer onboarding questions grounded in retrieved approved documents."""

    def __init__(
        self,
        retriever: KnowledgeRetriever,
        llm_client: LLMClient,
        baseline: BaselineOnboardingAgent | None = None,
        top_k: int | None = None,
        min_score: float | None = None,
    ) -> None:
        self.retriever = retriever
        self.llm_client = llm_client
        self.baseline = baseline or BaselineOnboardingAgent()
        self.top_k = top_k or config.retrieval_top_k
        self.min_score = config.retrieval_min_score if min_score is None else min_score

    def answer(self, query: str) -> RAGResult:
        baseline_result = self.baseline.handle(query)
        if baseline_result.escalated and baseline_result.intent == "human_escalation":
            return RAGResult(
                query=query,
                answer=baseline_result.response,
                grounded=False,
                escalated=True,
            )

        retrieved = self.retriever.retrieve(query, self.top_k)
        relevant = [chunk for chunk in retrieved if chunk.score >= self.min_score]

        if not relevant:
            return RAGResult(
                query=query,
                answer=NO_ANSWER_MESSAGE,
                grounded=False,
                escalated=True,
                retrieved=retrieved,
            )

        context = "\n\n".join(
            f"[Source: {chunk.source_reference}]\n{chunk.text}" for chunk in relevant
        )
        user_prompt = (
            f"Question: {query}\n\nApproved context:\n{context}\n\n"
            "Answer using only this context and cite the source file(s)."
        )
        answer = self.llm_client.complete(RAG_SYSTEM_PROMPT, user_prompt)

        sources: List[str] = []
        for chunk in relevant:
            reference = chunk.source_reference
            if reference not in sources:
                sources.append(reference)

        return RAGResult(
            query=query,
            answer=answer,
            grounded=True,
            escalated=False,
            sources=sources,
            retrieved=relevant,
        )
