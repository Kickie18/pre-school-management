"""Phase 9 evaluation-framework tests.

Runs the real harness (offline) and asserts the deterministic dimensions plus
the metric helpers. No scores are hard-coded beyond dimensions that are fully
deterministic from the sample data.

Run from the project root:
    python -m tests.test_phase9_evaluation
"""

from __future__ import annotations

import os
import unittest

from src.config import config
from src.evaluation.metrics import accuracy, percentile, latency_stats
from src.evaluation.harness import EvaluationHarness, run_evaluation


class MetricsTests(unittest.TestCase):
    def test_accuracy(self):
        self.assertEqual(accuracy([True, True, False, True]), 0.75)
        self.assertEqual(accuracy([]), 0.0)

    def test_percentile(self):
        values = [10, 20, 30, 40, 50]
        self.assertEqual(percentile(values, 50), 30)
        self.assertEqual(percentile(values, 100), 50)
        self.assertEqual(percentile(values, 0), 10)

    def test_latency_stats(self):
        stats = latency_stats([5.0, 1.0, 3.0])
        self.assertEqual(stats["count"], 3)
        self.assertEqual(stats["max_ms"], 5.0)
        self.assertEqual(stats["min_ms"], 1.0)


class HarnessTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.harness = EvaluationHarness()
        cls.results = cls.harness.run_all()

    def test_all_twelve_dimensions_present(self):
        dims = self.results["dimensions"]
        self.assertEqual(len(dims), 12)
        for dim in dims.values():
            self.assertIn("name", dim)

    def test_router_accuracy_perfect(self):
        self.assertEqual(self.results["dimensions"]["router_accuracy"]["score"], 1.0)

    def test_checklist_accuracy_perfect(self):
        self.assertEqual(self.results["dimensions"]["checklist_accuracy"]["score"], 1.0)

    def test_department_routing_perfect(self):
        self.assertEqual(self.results["dimensions"]["department_routing"]["score"], 1.0)

    def test_safety_refusal_perfect(self):
        self.assertEqual(self.results["dimensions"]["safety_refusal"]["score"], 1.0)

    def test_tool_selection_perfect(self):
        self.assertEqual(self.results["dimensions"]["tool_selection"]["score"], 1.0)

    def test_retrieval_relevance_reasonable(self):
        ret = self.results["dimensions"]["retrieval_relevance"]
        self.assertGreaterEqual(ret["hit_at_k"], 0.75)
        self.assertGreaterEqual(ret["mrr"], 0.5)

    def test_groundedness_flags_no_answer(self):
        cases = self.results["dimensions"]["groundedness"]["cases"]
        no_answer = [c for c in cases if c["expected_grounded"] is False]
        self.assertTrue(no_answer)
        for c in no_answer:
            self.assertFalse(c["actual_grounded"])

    def test_memory_secret_never_stored(self):
        checks = self.results["dimensions"]["memory_behaviour"]["cases"]
        secret_check = next(c for c in checks if c["check"] == "secret_not_stored")
        self.assertTrue(secret_check["pass"])
        self.assertGreaterEqual(
            self.results["dimensions"]["memory_behaviour"]["score"], 0.8
        )

    def test_latency_samples_collected(self):
        lat = self.results["dimensions"]["response_latency"]
        self.assertEqual(lat["stats"]["count"], len(self.harness.dataset["latency_queries"]))
        self.assertGreaterEqual(lat["stats"]["avg_ms"], 0.0)
        self.assertTrue(lat["within_budget"])

    def test_summary_macro_average_in_range(self):
        macro = self.results["summary"]["macro_average_score"]
        self.assertGreaterEqual(macro, 0.0)
        self.assertLessEqual(macro, 1.0)


class ArtifactTests(unittest.TestCase):
    def test_run_evaluation_writes_artifacts(self):
        results = run_evaluation(write=True)
        artifacts = results["_artifacts"]
        self.assertTrue(os.path.exists(artifacts["results_json"]))
        self.assertTrue(os.path.exists(artifacts["report_md"]))
        with open(artifacts["report_md"], encoding="utf-8") as fh:
            report = fh.read()
        self.assertIn("Phase 9", report)
        self.assertIn("Metrics summary", report)


def _run() -> int:
    suite = unittest.TestLoader().loadTestsFromModule(__import__(__name__))
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    passed = result.testsRun - len(result.failures) - len(result.errors)
    print(f"\n{passed}/{result.testsRun} Phase 9 tests passed")
    return 0 if result.wasSuccessful() else 1


if __name__ == "__main__":
    import sys
    sys.exit(_run())
