"""Phase 8 tests: health, latency, structured logging, and failure handling.

Run with pytest if available, otherwise the inline harness at the bottom runs
the same assertions with only the standard library.
"""

from __future__ import annotations

import json
import logging
import time

from src.runtime.health import healthcheck
from src.runtime.latency import measure
from src.runtime.offline_llm import FailingLLM
from src.runtime.service import CopilotService
from src.runtime.structured_logging import JsonFormatter


class _BrokenRetriever:
    def retrieve(self, query: str, top_k: int):
        raise RuntimeError("simulated retrieval outage")


def test_latency_measure_records_time() -> None:
    with measure() as timed:
        time.sleep(0.01)
    assert timed.elapsed_ms >= 5.0


def test_healthcheck_reports_healthy() -> None:
    report = healthcheck()
    assert report["healthy"] is True
    assert report["checks"]["data_files"] is True
    assert report["checks"]["knowledge_dir"] is True


def test_json_formatter_redacts_secrets() -> None:
    formatter = JsonFormatter()
    record = logging.LogRecord(
        name="t", level=logging.INFO, pathname=__file__, lineno=1,
        msg="my password is hunter2", args=(), exc_info=None,
    )
    payload = json.loads(formatter.format(record))
    assert "hunter2" not in payload["message"]
    assert "REDACTED" in payload["message"]


def test_service_normal_answer_has_latency() -> None:
    service = CopilotService()
    response = service.ask("How do I request Git repository access?")
    assert response.latency_ms >= 0.0
    assert response.answer
    assert response.degraded is False


def test_service_handles_rag_failure_gracefully() -> None:
    service = CopilotService(retriever=_BrokenRetriever())
    response = service.ask("How do I request Git repository access?")
    assert response.degraded is True
    assert response.error is not None
    assert "went wrong" in response.answer.lower()


def test_service_handles_llm_failure_gracefully() -> None:
    service = CopilotService(llm_client=FailingLLM())
    response = service.ask("How do I request Git repository access?")
    assert response.degraded is True
    assert response.error is not None


def test_service_handles_tool_failure_gracefully() -> None:
    service = CopilotService()
    response = service.run_tool("find_department_contact", department="Legal")
    assert response.degraded is True
    assert response.error is not None


if __name__ == "__main__":
    tests = [
        test_latency_measure_records_time,
        test_healthcheck_reports_healthy,
        test_json_formatter_redacts_secrets,
        test_service_normal_answer_has_latency,
        test_service_handles_rag_failure_gracefully,
        test_service_handles_llm_failure_gracefully,
        test_service_handles_tool_failure_gracefully,
    ]
    passed = 0
    for test in tests:
        try:
            test()
            passed += 1
            print(f"PASS {test.__name__}")
        except AssertionError as exc:
            print(f"FAIL {test.__name__}: {exc}")
    print(f"\n{passed}/{len(tests)} Phase 8 tests passed")
