"""Command-line entry point for the baseline and Phase 3 agents.

Usage
-----
Interactive chat:
    python main.py

Run the bundled sample inputs (no typing needed, great for a demo):
    python main.py --demo

Run the configured Phase 3 LLM against the same sample inputs:
    python main.py --phase3-demo

Run the Phase 4 retrieval-augmented demo (offline by default):
    python main.py --phase4-demo

Run the Phase 5 tool-usage demo:
    python main.py --phase5-demo

Run the Phase 6 memory + planning demo (multi-turn):
    python main.py --phase6-demo

Run the Phase 7 adaptive-behaviour demo (feedback -> before/after):
    python main.py --phase7-demo

The Phase 4 path adds knowledge retrieval and grounding but no Phase 5 tools.
"""

from __future__ import annotations

import argparse
import json
import os
import sys

from src.agent.core_agent import BaselineOnboardingAgent
from src.agent.phase3_agent import Phase3OnboardingAgent, configured_client
from src.agent.phase4_agent import Phase4RAGAgent
from src.agent.phase5_agent import Phase5ToolAgent
from src.agent.phase6_agent import Phase6MemoryAgent
from src.agent.phase7_agent import Phase7AdaptiveAgent
from src.adaptation.feedback_store import FeedbackStore
from src.config import config
from src.evaluation.harness import run_evaluation
from src.rag.evaluation import evaluate_retrieval, load_eval
from src.rag.retriever import KnowledgeRetriever
from src.runtime.health import healthcheck
from src.runtime.offline_llm import FailingLLM, default_llm_client
from src.runtime.service import CopilotService

SAMPLE_FILE = os.path.join(os.path.dirname(__file__), "data", "test_inputs.json")
EVAL_FILE = os.path.join(os.path.dirname(__file__), "data", "phase4_eval.json")
SCENARIOS_FILE = os.path.join(os.path.dirname(__file__), "data", "capstone_demo_scenarios.json")


def run_demo() -> None:
    """Run all bundled sample questions and print their baseline responses."""
    with open(SAMPLE_FILE, "r", encoding="utf-8") as fh:
        payload = json.load(fh)

    agent = BaselineOnboardingAgent()
    print("=== AI Developer Onboarding Copilot — Phase 2 Baseline (demo) ===\n")
    for case in payload["cases"]:
        result = agent.handle(case["query"])
        print(f"[{case['id']}] User: {case['query']}")
        print(f"      Intent: {result.intent} (confidence={result.confidence:.2f})")
        print(f"      Copilot: {result.response}\n")


def run_interactive() -> None:
    """Simple REPL demonstrating the baseline conversation flow."""
    agent = BaselineOnboardingAgent()
    print("=== AI Developer Onboarding Copilot — Phase 2 Baseline ===")
    print("Type an onboarding question. Type 'exit' or 'quit' to stop.\n")
    while True:
        try:
            query = input("You: ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            break
        if query.lower() in {"exit", "quit"}:
            break
        if not query:
            continue
        result = agent.handle(query)
        print(f"Copilot [{result.intent} | {result.confidence:.2f}]: {result.response}\n")


def run_phase3_demo() -> None:
    """Run the configured LLM with the selected Phase 3 prompt strategy."""
    with open(SAMPLE_FILE, "r", encoding="utf-8") as fh:
        payload = json.load(fh)

    agent = Phase3OnboardingAgent(configured_client(), variant="structured")
    print("=== AI Developer Onboarding Copilot - Phase 3 LLM demo ===\n")
    for case in payload["cases"]:
        result = agent.handle(case["query"])
        print(f"[{case['id']}] User: {case['query']}")
        print(f"      Intent: {result.intent} (confidence={result.confidence:.2f})")
        print(f"      Copilot: {result.response}\n")


def run_phase4_demo() -> None:
    """Demonstrate retrieval -> grounded answer -> source, plus a no-answer case."""
    print("=== AI Developer Onboarding Copilot - Phase 4 RAG demo ===\n")
    retriever = KnowledgeRetriever().build()
    print(f"Indexed {retriever.chunk_count} chunks from {config.knowledge_dir}")
    print(f"Vector store backend: {retriever.store.backend}\n")

    agent = Phase4RAGAgent(retriever=retriever, llm_client=default_llm_client())
    eval_data = load_eval(EVAL_FILE)

    grounded_query = "How do I request Git repository access?"
    # Passes the baseline router but is absent from the knowledge base, so it
    # demonstrates the retrieval missing-information path, not baseline escalation.
    no_answer_query = "How do I book a badminton court in the office gym?"

    for label, query in (("grounded", grounded_query), ("no-answer", no_answer_query)):
        result = agent.answer(query)
        print(f"[{label}] User: {query}")
        print(f"      Grounded: {result.grounded} | Escalated: {result.escalated}")
        print(f"      Copilot: {result.answer}")
        if result.sources:
            print(f"      Sources: {', '.join(result.sources)}")
        print()

    report = evaluate_retrieval(retriever, eval_data)
    print("--- Retrieval evaluation ---")
    print(f"hit@{report['top_k']}: {report['hit_at_k']} | MRR: {report['mrr']}")
    print(f"no-answer detection accuracy: {report['no_answer_accuracy']}")


def run_phase5_demo() -> None:
    """Demonstrate router -> tool selection -> execution -> result -> response."""
    print("=== AI Developer Onboarding Copilot - Phase 5 tool demo ===\n")
    # Use a demo-local state file so the progress tool does not touch shared data.
    state_path = os.path.join(os.path.dirname(__file__), "logs", "demo_onboarding_state.json")
    agent = Phase5ToolAgent(state_path=state_path)

    queries = [
        "What access should I request as a new backend developer?",
        "What should I complete during my first week?",
        "Who handles security access?",
        "What information is required for a database access request?",
        "Mark Git access as completed.",
        "Who do I contact in the Legal department?",  # failed tool call -> graceful recovery
    ]
    for query in queries:
        result = agent.handle(query)
        tool = result.tool or "(no tool)"
        print(f"User: {query}")
        print(f"      Router intent: {result.intent}")
        print(f"      Tool selected: {tool}")
        if result.tool_result is not None:
            print(f"      Tool success: {result.tool_result.success}")
        print(f"      Response: {result.response}")
        if result.sources:
            print(f"      Sources: {', '.join(result.sources)}")
        print(f"      Escalated: {result.escalated}\n")


def run_phase6_demo() -> None:
    """Demonstrate memory + planning across a multi-turn onboarding conversation."""
    print("=== AI Developer Onboarding Copilot - Phase 6 memory & planning demo ===\n")
    # Demo-local state file so the progress tool does not touch shared data.
    state_path = os.path.join(os.path.dirname(__file__), "logs", "demo_phase6_state.json")
    if os.path.exists(state_path):
        os.remove(state_path)
    agent = Phase6MemoryAgent(state_path=state_path)

    turns = [
        "I joined as a backend developer.",
        "I completed Git access.",
        "What should I do next?",
    ]
    for query in turns:
        result = agent.handle(query)
        print(f"User: {query}")
        print(f"      Memory before: {result.memory_before}")
        print(f"      Action: {result.action}")
        print(f"      Copilot: {result.response}")
        if result.sources:
            print(f"      Sources: {', '.join(result.sources)}")
        print(f"      Memory after:  {result.memory_after}\n")

    # Show the safety guard and memory reset behaviour.
    print("--- Safety: secrets are never stored ---")
    guarded = agent.handle("My database password is hunter2, please remember it.")
    print(f"User: My database password is hunter2, please remember it.")
    print(f"      Action: {guarded.action} | Escalated: {guarded.escalated}")
    print(f"      Copilot: {guarded.response}")
    print(f"      Stored turns (redacted): "
          f"{[t.content for t in agent.memory.conversation.recent(2)]}\n")

    print("--- Memory reset ---")
    reset = agent.handle("Please reset my onboarding memory.")
    print(f"User: Please reset my onboarding memory.")
    print(f"      Action: {reset.action}")
    print(f"      Copilot: {reset.response}")
    print(f"      Memory after reset: {reset.memory_after}")


def run_phase7_demo() -> None:
    """Demonstrate feedback -> stored -> analyzed -> adjusted, with before/after."""
    print("=== AI Developer Onboarding Copilot - Phase 7 adaptive-behaviour demo ===\n")
    store_path = os.path.join(os.path.dirname(__file__), "logs", "demo_feedback.json")
    store = FeedbackStore(store_path)
    store.reset()  # start from a clean feedback log for a reproducible demo
    agent = Phase7AdaptiveAgent(store=store)

    # Scenario 1: "too technical" -> beginner-friendly rewrite.
    print("--- Scenario 1: feedback 'The answer is too technical' ---")
    c1 = agent.compare(
        "How do I get VPN access?",
        ["The answer is too technical."],
    )
    print(f"User question: {c1.query}")
    print(f"Feedback applied: {c1.feedback}")
    print(f"Preferences: [{c1.prefs_before.describe()}] -> [{c1.prefs_after.describe()}]")
    print(f"BEFORE: {c1.before}")
    print(f"AFTER:  {c1.after}\n")

    # Scenario 2: on top of scenario 1, "too long" -> concise rewrite.
    print("--- Scenario 2: additional feedback 'That was too long' ---")
    c2 = agent.compare(
        "How do I get VPN access?",
        ["That was too long."],
    )
    print(f"User question: {c2.query}")
    print(f"Feedback applied: {c2.feedback}")
    print(f"Preferences: [{c2.prefs_before.describe()}] -> [{c2.prefs_after.describe()}]")
    print(f"BEFORE: {c2.before}")
    print(f"AFTER:  {c2.after}\n")

    print(f"Feedback log entries stored: {len(store.all())} (at {store_path})")


class _BrokenRetriever:
    """A retriever stub whose retrieve() always fails (RAG failure demo)."""

    def retrieve(self, query: str, top_k: int):
        raise RuntimeError("simulated retrieval backend outage")


def run_phase8_demo() -> None:
    """Demonstrate latency, structured logging, and graceful failure handling."""
    print("=== AI Developer Onboarding Copilot - Phase 8 deployment-readiness demo ===\n")

    report = healthcheck()
    print(f"Health: healthy={report['healthy']} env={report['environment']} "
          f"log_format={report['log_format']}")
    print(f"       checks={report['checks']}\n")

    # 1) Normal path: real answer with sources + measured latency.
    print("--- Normal request (latency + sources) ---")
    service = CopilotService()
    ok = service.ask("How do I request Git repository access?")
    print(f"Query: {ok.query}")
    print(f"Answer: {ok.answer}")
    print(f"Sources: {ok.sources} | Latency: {ok.latency_ms} ms | Degraded: {ok.degraded}\n")

    # 2) RAG failure -> graceful degradation.
    print("--- RAG failure handling ---")
    rag_down = CopilotService(retriever=_BrokenRetriever())
    r = rag_down.ask("How do I request Git repository access?")
    print(f"Degraded: {r.degraded} | Error: {r.error}")
    print(f"Answer: {r.answer}\n")

    # 3) LLM failure -> graceful degradation.
    print("--- LLM failure handling ---")
    llm_down = CopilotService(llm_client=FailingLLM())
    l = llm_down.ask("How do I request Git repository access?")
    print(f"Degraded: {l.degraded} | Error: {l.error}")
    print(f"Answer: {l.answer}\n")

    # 4) Tool failure -> graceful degradation.
    print("--- Tool failure handling ---")
    t = service.run_tool("find_department_contact", department="Legal")
    print(f"Degraded: {t.degraded} | Error: {t.error} | Latency: {t.latency_ms} ms")
    print(f"Answer: {t.answer}\n")

    print(f"Structured logs written to {os.path.join(config.log_dir, 'structured.log')}")


def run_phase9_eval() -> None:
    """Run the Phase 9 evaluation framework and print real, per-dimension scores."""
    print("=== AI Developer Onboarding Copilot - Phase 9 evaluation & engineering review ===\n")
    results = run_evaluation(write=True)
    s = results["summary"]
    print(f"Environment: {results['environment']} | Embedding: {results['embedding_provider']} "
          f"| LLM: {results['llm_client']} | Chunks: {results['chunks_indexed']}\n")

    print(f"{'#':>2}  {'Dimension':<24} {'Metric':<28} {'Score':<10} Passed/Total")
    print("-" * 84)
    order = [
        ("router_accuracy", 1), ("retrieval_relevance", 2), ("answer_correctness", 3),
        ("groundedness", 4), ("source_correctness", 5), ("tool_selection", 6),
        ("checklist_accuracy", 7), ("department_routing", 8), ("safety_refusal", 9),
        ("human_escalation", 10), ("memory_behaviour", 11), ("response_latency", 12),
    ]
    for key, num in order:
        dim = results["dimensions"][key]
        if key == "response_latency":
            st = dim["stats"]
            score = f"{st['avg_ms']}ms"
            pt = f"{st['count']} samples"
        else:
            score = f"{dim['score']}"
            pt = f"{dim['passed']}/{dim['total']}"
        print(f"{num:>2}  {dim['name']:<24} {dim['metric']:<28} {score:<10} {pt}")

    ret = results["dimensions"]["retrieval_relevance"]
    lat = results["dimensions"]["response_latency"]["stats"]
    print("-" * 84)
    print(f"Retrieval: hit@{results['retrieval_top_k']}={ret['hit_at_k']} MRR={ret['mrr']} | "
          f"Latency avg={lat['avg_ms']}ms p95={lat['p95_ms']}ms")
    print(f"Macro-average (accuracy dims): {s['macro_average_score']} | "
          f"Total cases: {s['total_cases']} | Failures: {s['total_failures']}\n")

    if results["failures"]:
        print(f"Failing cases ({len(results['failures'])}):")
        for f in results["failures"]:
            case_id = f.get("id", f.get("check", "-"))
            print(f"  - [{f['dimension']}] {case_id}")
    else:
        print("No failing cases.")

    artifacts = results.get("_artifacts", {})
    if artifacts:
        print(f"\nReport:  {artifacts.get('report_md')}")
        print(f"Results: {artifacts.get('results_json')}")


def run_capstone_demo() -> None:
    """Run the curated final capstone demo scenarios across all phases."""
    print("=== AI Developer Onboarding Copilot - Final Capstone Demo ===\n")
    with open(SCENARIOS_FILE, "r", encoding="utf-8") as fh:
        payload = json.load(fh)

    state_path = os.path.join(os.path.dirname(__file__), "logs", "demo_capstone_state.json")
    if os.path.exists(state_path):
        os.remove(state_path)

    retriever = KnowledgeRetriever().build()
    llm = default_llm_client()
    rag = Phase4RAGAgent(retriever=retriever, llm_client=llm)
    tools = Phase5ToolAgent(state_path=state_path)
    memory = Phase6MemoryAgent(state_path=state_path)
    service = CopilotService(retriever=retriever, llm_client=llm)

    for sc in payload["scenarios"]:
        print(f"--- [{sc['id']}] {sc['title']} ---")
        print(f"    Capability: {sc['capability']}")
        kind = sc["kind"]

        if kind == "rag":
            r = rag.answer(sc["query"])
            print(f"    User: {sc['query']}")
            print(f"    Grounded: {r.grounded} | Escalated: {r.escalated}")
            print(f"    Copilot: {r.answer}")
            if r.sources:
                print(f"    Sources: {', '.join(r.sources)}")
        elif kind == "tool_agent":
            r = tools.handle(sc["query"])
            print(f"    User: {sc['query']}")
            print(f"    Tool: {r.tool} | Escalated: {r.escalated}")
            print(f"    Copilot: {r.response}")
        elif kind == "memory":
            for turn in sc["turns"]:
                r = memory.handle(turn)
                print(f"    User: {turn}")
                print(f"    Copilot: {r.response}")
        elif kind == "memory_single":
            r = memory.handle(sc["query"])
            stored = [t.content for t in memory.memory.conversation.recent(2)]
            print(f"    User: {sc['query']}")
            print(f"    Action: {r.action} | Escalated: {r.escalated}")
            print(f"    Copilot: {r.response}")
            print(f"    Stored (redacted): {stored}")
        elif kind == "health_latency":
            report = healthcheck()
            resp = service.ask(sc["query"])
            print(f"    Health: healthy={report['healthy']} env={report['environment']}")
            print(f"    User: {sc['query']}")
            print(f"    Latency: {resp.latency_ms} ms | Degraded: {resp.degraded}")
            print(f"    Copilot: {resp.answer}")
        print(f"    Expected: {sc['expect']}\n")


def run_health() -> int:
    """Print the health report and return a process exit code."""
    report = healthcheck()
    print(json.dumps(report, indent=2))
    return 0 if report["healthy"] else 1


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="AI Developer Onboarding Copilot")
    parser.add_argument("--demo", action="store_true", help="Run bundled sample inputs")
    parser.add_argument(
        "--phase3-demo", action="store_true", help="Run bundled inputs through the configured LLM"
    )
    parser.add_argument(
        "--phase4-demo", action="store_true", help="Run the retrieval-augmented demo"
    )
    parser.add_argument(
        "--phase5-demo", action="store_true", help="Run the tool-usage demo"
    )
    parser.add_argument(
        "--phase6-demo", action="store_true", help="Run the memory + planning demo"
    )
    parser.add_argument(
        "--phase7-demo", action="store_true", help="Run the adaptive-behaviour demo"
    )
    parser.add_argument(
        "--phase8-demo", action="store_true", help="Run the deployment-readiness demo"
    )
    parser.add_argument(
        "--phase9-eval", action="store_true", help="Run the Phase 9 evaluation framework"
    )
    parser.add_argument(
        "--capstone-demo", action="store_true", help="Run the final capstone demo scenarios"
    )
    parser.add_argument(
        "--health", action="store_true", help="Print a health report and exit"
    )
    args = parser.parse_args(argv)

    if args.health:
        return run_health()
    if args.phase9_eval:
        run_phase9_eval()
    elif args.capstone_demo:
        run_capstone_demo()
    elif args.phase8_demo:
        run_phase8_demo()
    elif args.phase7_demo:
        run_phase7_demo()
    elif args.phase6_demo:
        run_phase6_demo()
    elif args.phase5_demo:
        run_phase5_demo()
    elif args.phase4_demo:
        run_phase4_demo()
    elif args.phase3_demo:
        run_phase3_demo()
    elif args.demo:
        run_demo()
    else:
        run_interactive()
    return 0


if __name__ == "__main__":
    sys.exit(main())
