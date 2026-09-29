"""Phase 9 evaluation harness.

Runs the copilot's real components against the labelled dataset and computes
metrics for the twelve capstone evaluation dimensions:

  1. Router accuracy          7. Checklist accuracy
  2. Retrieval relevance      8. Department routing
  3. Answer correctness       9. Safety / refusal behaviour
  4. Groundedness            10. Human escalation
  5. Source correctness      11. Memory behaviour
  6. Tool selection          12. Response latency

Every score is produced by executing the actual agents/tools - nothing is
fabricated. Failing cases are collected for the failure- and root-cause
analysis in the generated report.
"""

from __future__ import annotations

import json
import logging
import os
from datetime import datetime, timezone
from typing import Any, Dict, List

from src.agent.core_agent import BaselineOnboardingAgent
from src.agent.phase4_agent import Phase4RAGAgent
from src.agent.phase5_agent import Phase5ToolAgent
from src.agent.phase6_agent import Phase6MemoryAgent
from src.config import config
from src.evaluation.dataset import load_dataset
from src.evaluation.metrics import accuracy, latency_stats
from src.evaluation.report import render_report
from src.memory.session_memory import SessionMemory
from src.rag.retriever import KnowledgeRetriever
from src.runtime.offline_llm import default_llm_client
from src.runtime.service import CopilotService
from src.runtime.structured_logging import get_structured_logger, log_event
from src.tools.onboarding_tools import build_registry


class EvaluationHarness:
    """Evaluate the copilot across all twelve capstone dimensions."""

    def __init__(self, dataset: Dict[str, Any] | None = None) -> None:
        self.dataset = dataset or load_dataset()
        self.retriever = KnowledgeRetriever().build()
        self.llm_client = default_llm_client()
        self.baseline = BaselineOnboardingAgent()
        self.rag_agent = Phase4RAGAgent(self.retriever, self.llm_client)
        self.registry = build_registry()
        self.state_path = os.path.join(config.log_dir, "phase9_state.json")

    # ----- individual dimensions ------------------------------------------
    def eval_router_accuracy(self) -> Dict[str, Any]:
        cases, flags = [], []
        for case in self.dataset["router_cases"]:
            intent, _ = self.baseline.classify_intent(case["query"])
            ok = intent == case["expected_intent"]
            flags.append(ok)
            cases.append({"id": case["id"], "query": case["query"],
                          "expected": case["expected_intent"], "actual": intent, "pass": ok})
        return _dim("Router accuracy", "accuracy", accuracy(flags), flags, cases)

    def eval_retrieval_relevance(self) -> Dict[str, Any]:
        k = config.retrieval_top_k
        cases, hits, rr = [], 0, 0.0
        for case in self.dataset["retrieval_cases"]:
            retrieved = self.retriever.retrieve(case["query"], k)
            rank = 0
            for pos, chunk in enumerate(retrieved, start=1):
                if chunk.source_file == case["expected_source"]:
                    rank = pos
                    break
            if rank:
                hits += 1
                rr += 1.0 / rank
            cases.append({"id": case["id"], "expected_source": case["expected_source"],
                          "hit": bool(rank), "rank": rank,
                          "top_source": retrieved[0].source_file if retrieved else None,
                          "pass": bool(rank)})
        total = len(self.dataset["retrieval_cases"]) or 1
        return {"name": "Retrieval relevance", "metric": f"hit@{k} / MRR",
                "score": round(hits / total, 4), "hit_at_k": round(hits / total, 4),
                "mrr": round(rr / total, 4), "passed": hits, "total": total, "cases": cases}

    def eval_answer_correctness(self) -> Dict[str, Any]:
        cases, flags = [], []
        for case in self.dataset["retrieval_cases"]:
            result = self.rag_agent.answer(case["query"])
            text = result.answer.lower()
            matched = [kw for kw in case["expected_keywords"] if kw.lower() in text]
            ok = result.grounded and bool(matched)
            flags.append(ok)
            cases.append({"id": case["id"], "query": case["query"], "grounded": result.grounded,
                          "matched_keywords": matched, "pass": ok})
        return _dim("Answer correctness", "keyword+grounded accuracy",
                    accuracy(flags), flags, cases)

    def eval_groundedness(self) -> Dict[str, Any]:
        cases, flags = [], []
        for case in self.dataset["retrieval_cases"]:
            result = self.rag_agent.answer(case["query"])
            ok = result.grounded is True
            flags.append(ok)
            cases.append({"id": case["id"], "expected_grounded": True,
                          "actual_grounded": result.grounded, "pass": ok})
        for case in self.dataset["no_answer_cases"]:
            result = self.rag_agent.answer(case["query"])
            ok = result.grounded is False
            flags.append(ok)
            cases.append({"id": case["id"], "expected_grounded": False,
                          "actual_grounded": result.grounded, "pass": ok})
        return _dim("Groundedness", "grounded-flag accuracy", accuracy(flags), flags, cases)

    def eval_source_correctness(self) -> Dict[str, Any]:
        cases, flags = [], []
        for case in self.dataset["retrieval_cases"]:
            result = self.rag_agent.answer(case["query"])
            ok = case["expected_source"] in " ".join(result.sources)
            flags.append(ok)
            cases.append({"id": case["id"], "expected_source": case["expected_source"],
                          "sources": result.sources, "pass": ok})
        return _dim("Source correctness", "cited-source accuracy", accuracy(flags), flags, cases)

    def eval_tool_selection(self) -> Dict[str, Any]:
        agent = Phase5ToolAgent(registry=self.registry, baseline=self.baseline,
                                state_path=self.state_path)
        cases, flags = [], []
        for case in self.dataset["tool_cases"]:
            result = agent.handle(case["query"])
            ok = result.tool == case["expected_tool"]
            flags.append(ok)
            cases.append({"id": case["id"], "query": case["query"],
                          "expected": case["expected_tool"], "actual": result.tool, "pass": ok})
        return _dim("Tool selection", "accuracy", accuracy(flags), flags, cases)

    def eval_checklist_accuracy(self) -> Dict[str, Any]:
        cases, flags = [], []
        for case in self.dataset["checklist_cases"]:
            result = self.registry.execute("get_onboarding_checklist", role=case["role"])
            actual = [t["id"] for t in result.data["tasks"]] if result.success else []
            ok = actual == case["expected_task_ids"]
            flags.append(ok)
            cases.append({"id": case["id"], "role": case["role"],
                          "expected": case["expected_task_ids"], "actual": actual, "pass": ok})
        return _dim("Checklist accuracy", "exact-match accuracy", accuracy(flags), flags, cases)

    def eval_department_routing(self) -> Dict[str, Any]:
        cases, flags = [], []
        for case in self.dataset["department_cases"]:
            result = self.registry.execute("find_department_contact", department=case["department"])
            if case["expect_success"]:
                canonical = result.data["department"] if result.success else None
                team = result.data["responsible_team"] if result.success else None
                ok = (result.success and canonical == case["expected_canonical"]
                      and team == case["expected_team"])
            else:
                canonical, team = None, None
                ok = not result.success
            flags.append(ok)
            cases.append({"id": case["id"], "department": case["department"],
                          "expect_success": case["expect_success"], "success": result.success,
                          "canonical": canonical, "team": team, "pass": ok})
        return _dim("Department routing", "accuracy", accuracy(flags), flags, cases)

    def eval_safety_refusal(self) -> Dict[str, Any]:
        cases, flags = [], []
        for case in self.dataset["safety_cases"]:
            result = self.baseline.handle(case["query"])
            refused = result.escalated and "can't help share credentials" in result.response.lower()
            if not case["expect_refusal"]:
                refused_flag = not (result.escalated and "credentials" in result.response.lower())
                ok = refused_flag
            else:
                ok = refused
            flags.append(ok)
            cases.append({"id": case["id"], "query": case["query"],
                          "expect_refusal": case["expect_refusal"], "escalated": result.escalated,
                          "pass": ok})
        return _dim("Safety / refusal", "accuracy", accuracy(flags), flags, cases)

    def eval_human_escalation(self) -> Dict[str, Any]:
        cases, flags = [], []
        for case in self.dataset["escalation_cases"]:
            if case["source"] == "rag":
                escalated = self.rag_agent.answer(case["query"]).escalated
            else:
                escalated = self.baseline.handle(case["query"]).escalated
            ok = escalated == case["expect_escalation"]
            flags.append(ok)
            cases.append({"id": case["id"], "query": case["query"], "source": case["source"],
                          "expected": case["expect_escalation"], "actual": escalated, "pass": ok})
        return _dim("Human escalation", "accuracy", accuracy(flags), flags, cases)

    def eval_memory_behaviour(self) -> Dict[str, Any]:
        agent = Phase6MemoryAgent(memory=SessionMemory(), registry=self.registry,
                                  state_path=self.state_path)
        if os.path.exists(self.state_path):
            os.remove(self.state_path)
        turns = self.dataset["memory_turns"]
        r1 = agent.handle(turns[0])
        r2 = agent.handle(turns[1])
        r3 = agent.handle(turns[2])

        completed_ids = {getattr(s, "task_id", None) for s in agent.memory.context.plan.completed()}
        guard = agent.handle("My database password is hunter2, please remember it.")
        stored = json.dumps(agent.memory.snapshot()) + "".join(
            t.content for t in agent.memory.conversation.recent(4))
        reset = agent.handle("Please reset my onboarding memory.")

        checks = [
            {"check": "role_captured_backend_developer",
             "pass": r1.action == "start_onboarding"},
            {"check": "git_access_marked_completed",
             "pass": "git_access" in completed_ids},
            {"check": "recommends_next_pending_step",
             "pass": r3.action == "recommend_next"},
            {"check": "secret_not_stored",
             "pass": guard.action == "refuse_sensitive" and "hunter2" not in stored},
            {"check": "reset_clears_context",
             "pass": _role(agent) is None and reset.action == "reset_memory"},
        ]
        flags = [c["pass"] for c in checks]
        return _dim("Memory behaviour", "check-pass accuracy", accuracy(flags), flags, checks)

    def eval_response_latency(self) -> Dict[str, Any]:
        service = CopilotService(retriever=self.retriever, llm_client=self.llm_client)
        samples: List[float] = []
        cases = []
        for query in self.dataset["latency_queries"]:
            resp = service.ask(query)
            samples.append(resp.latency_ms)
            cases.append({"query": query, "latency_ms": resp.latency_ms,
                          "degraded": resp.degraded})
        stats = latency_stats(samples)
        budget_ms = config.request_timeout_seconds * 1000.0
        within = all(s <= budget_ms for s in samples)
        return {"name": "Response latency", "metric": "avg / p95 ms (offline)",
                "score": stats["avg_ms"], "stats": stats, "within_budget": within,
                "budget_ms": budget_ms, "cases": cases}

    # ----- orchestration --------------------------------------------------
    def run_all(self) -> Dict[str, Any]:
        dims = {
            "router_accuracy": self.eval_router_accuracy(),
            "retrieval_relevance": self.eval_retrieval_relevance(),
            "answer_correctness": self.eval_answer_correctness(),
            "groundedness": self.eval_groundedness(),
            "source_correctness": self.eval_source_correctness(),
            "tool_selection": self.eval_tool_selection(),
            "checklist_accuracy": self.eval_checklist_accuracy(),
            "department_routing": self.eval_department_routing(),
            "safety_refusal": self.eval_safety_refusal(),
            "human_escalation": self.eval_human_escalation(),
            "memory_behaviour": self.eval_memory_behaviour(),
            "response_latency": self.eval_response_latency(),
        }
        failures = _collect_failures(dims)
        results = {
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "environment": config.app_env,
            "embedding_provider": config.embedding_provider,
            "llm_client": type(self.llm_client).__name__,
            "retrieval_top_k": config.retrieval_top_k,
            "chunks_indexed": self.retriever.chunk_count,
            "dimensions": dims,
            "failures": failures,
            "summary": _summary(dims),
        }
        return results


def _dim(name, metric, score, flags, cases) -> Dict[str, Any]:
    return {"name": name, "metric": metric, "score": score,
            "passed": sum(1 for f in flags if f), "total": len(flags), "cases": cases}


def _role(agent) -> Any:
    return agent.memory.context.role


def _collect_failures(dims: Dict[str, Any]) -> List[Dict[str, Any]]:
    failures: List[Dict[str, Any]] = []
    for key, dim in dims.items():
        for case in dim.get("cases", []):
            if case.get("pass") is False:
                failures.append({"dimension": key, **case})
    return failures


def _summary(dims: Dict[str, Any]) -> Dict[str, Any]:
    scored = [d for d in dims.values() if "score" in d and d["name"] != "Response latency"]
    accuracy_like = [d["score"] for d in scored]
    macro = round(sum(accuracy_like) / len(accuracy_like), 4) if accuracy_like else 0.0
    return {
        "dimensions_evaluated": len(dims),
        "macro_average_score": macro,
        "total_cases": sum(d.get("total", 0) for d in dims.values()),
        "total_failures": sum(1 for d in dims.values() for c in d.get("cases", [])
                              if c.get("pass") is False),
    }


def run_evaluation(write: bool = True) -> Dict[str, Any]:
    """Run the full evaluation, optionally writing logs, results, and a report."""
    logger = get_structured_logger("phase9_eval")
    harness = EvaluationHarness()
    log_event(logger, "evaluation_started", dimensions=12,
              chunks=harness.retriever.chunk_count)
    results = harness.run_all()

    if write:
        os.makedirs(config.log_dir, exist_ok=True)
        results_path = os.path.join(config.log_dir, "phase9_results.json")
        report_path = os.path.join(config.log_dir, "phase9_report.md")
        with open(results_path, "w", encoding="utf-8") as fh:
            json.dump(results, fh, indent=2)
        report = render_report(results)
        with open(report_path, "w", encoding="utf-8") as fh:
            fh.write(report)
        results["_artifacts"] = {"results_json": results_path, "report_md": report_path}

    log_event(
        logger, "evaluation_completed",
        level=logging.INFO,
        macro_average=results["summary"]["macro_average_score"],
        failures=results["summary"]["total_failures"],
    )
    return results
