"""End-to-end fixture checks, an exhaustive oracle and a solver-status test."""

import unittest
from dataclasses import replace
from itertools import product
from unittest.mock import patch

from ortools.sat.python import cp_model

from roster.generate import generate
from roster.greedy import greedy
from roster.model import CAFE, NO_COVER, SATURDAY_AM, SICK, Problem, Staff
from roster.solve import solve
from roster.validate import changes, validate


# One person per shift. A and B have two possible slots, C cannot work both
# adjacent shifts, D costs extra and E is cheap but not qualified.
TINY = Problem(
    (
        Staff("a", "A", ("barista",), 3000, 2, 2, (0, 2)),
        Staff("b", "B", ("barista",), 3100, 1, 2, (1, 3)),
        Staff("c", "C", ("barista",), 3100, 1, 1, (2, 3)),
        Staff("d", "D", ("barista",), 3500, 0, 1, (2,)),
        Staff("e", "E", ("floor",), 2600, 0, 2, (0, 1, 2, 3)),
    ),
    (1, 1, 1, 1),
)


def enumerate_tiny(original=None, absences=()):
    """Score all 5**4 rosters without using the CP model or its objectives."""
    frozen = original[:2] if original is not None else []
    for crew in product((p.id for p in TINY.staff), repeat=4):
        roster = [[pid] for pid in crew]
        report = validate(TINY, roster, absences=absences, frozen=frozen)
        if not report["valid"]:
            continue
        score = (report["wages"], report["deviation"])
        if original is not None:
            diff = changes(original, roster)
            score = (len(diff["additions"]) + len(diff["removals"]), *score)
        yield score, roster


class OptimisationTests(unittest.TestCase):
    def test_exhaustive_initial_and_repair(self):
        score, original = min(enumerate_tiny())
        initial = solve(TINY)
        self.assertEqual(initial.status, "OPTIMAL")
        self.assertEqual(tuple(s["value"] for s in initial.stages), score)
        self.assertEqual(initial.roster, original)
        self.assertEqual(original, [["a"], ["b"], ["a"], ["c"]])

        absent = {("a", 2)}
        candidates = list(enumerate_tiny(original, absent))
        best, picked = min(candidates)
        repaired = solve(TINY, original=original, absences=absent, frozen=original[:2])
        self.assertEqual(repaired.status, "OPTIMAL")
        self.assertEqual(tuple(s["value"] for s in repaired.stages), best)
        self.assertEqual(repaired.roster, picked)
        # Cheaper reallocation also disturbs a second shift, so it must lose.
        cheapest = min(score[1] for score, _ in candidates)
        self.assertLess(cheapest, best[1])
        self.assertEqual(picked, [["a"], ["b"], ["d"], ["c"]])

    def test_no_barista_proof_and_timeout_are_distinct(self):
        self.assertEqual(solve(CAFE, absences=NO_COVER).status, "INFEASIBLE")
        timeout = solve(CAFE, limit=0)
        self.assertEqual(timeout.status, "UNKNOWN")
        self.assertIsNone(timeout.roster)
        self.assertEqual(len(timeout.stages), 1)
        self.assertIsNone(timeout.stages[0]["value"])

    def test_feasible_incumbent_does_not_unlock_next_objective(self):
        # Simulate an unproved incumbent without relying on machine speed.
        real_solve = cp_model.CpSolver.solve

        def unproved(solver, model):
            self.assertEqual(real_solve(solver, model), cp_model.OPTIMAL)
            return cp_model.FEASIBLE

        with patch.object(cp_model.CpSolver, "solve", unproved):
            result = solve(TINY)
        self.assertEqual(result.status, "FEASIBLE")
        self.assertTrue(validate(TINY, result.roster)["valid"])
        self.assertEqual([s["name"] for s in result.stages], ["wages"])

    def test_frozen_absence_conflict_is_infeasible(self):
        original = solve(TINY).roster
        result = solve(TINY, original=original, absences={("a", 0)}, frozen=original[:2])
        self.assertEqual(result.status, "INFEASIBLE")

    def test_both_global_and_individual_shift_caps_apply(self):
        for days, cap in [(6, 6), (3, 2)]:
            with self.subTest(days=days, cap=cap):
                pair = tuple(replace(p, available=tuple(range(days * 2)), cap=cap)
                             for p in TINY.staff[:2])
                self.assertEqual(solve(Problem(pair, (1, 1) * days)).status, "INFEASIBLE")


class GreedyTests(unittest.TestCase):
    def test_preserves_baristas_then_ranks_by_availability_cost_and_id(self):
        def hire(pid, rate, slots=(0,), skill="floor"):
            return Staff(pid, pid, (skill,), rate, 1, 2, slots)

        employees = (
            hire("x", 2600, skill="barista"),
            hire("y", 2600, (0, 1), "barista"),
            hire("z", 2600, skill="barista"),
            hire("flex", 2700, (0, 1)),
            hire("costly", 3300),
            hire("b", 3200),
            hire("a", 3200),
        )
        for pool in (employees, employees[::-1]):
            self.assertEqual(greedy(Problem(pool, (2, 1))), [["x", "a"], ["y"]])

    def test_plausible_greedy_gap_is_not_an_infeasibility_proof(self):
        week = greedy(CAFE)
        report = validate(CAFE, week)
        self.assertEqual(report["errors"], [])
        self.assertEqual(report["uncovered"], [12])
        self.assertIsNone(report["wages"])
        self.assertEqual(solve(CAFE).status, "OPTIMAL")


class BundleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = generate()

    def test_verified_week_and_single_replacement(self):
        normal, cover = self.data["normal"], self.data["cover"]
        for result in (normal, cover):
            self.assertTrue(result["valid"])
            self.assertEqual((result["assignments"], result["hours"]), (46, 184))
            for stage in result["stages"]:
                self.assertEqual(stage["status"], "OPTIMAL")
                self.assertEqual(stage["value"], stage["bound"])
                self.assertGreater(stage["limit"], 0)
        self.assertEqual(normal["roster"][:SATURDAY_AM], cover["roster"][:SATURDAY_AM])
        self.assertEqual(cover["changes"], {
            "affectedPeople": ["leo", "mia"], "changedShifts": [10],
            "additions": [{"id": "leo", "slot": 10}], "removals": [{"id": "mia", "slot": 10}],
        })
        rates = {p.id: p.rate for p in CAFE.staff}
        delta = (rates["leo"] - rates["mia"]) * CAFE.hours
        self.assertEqual(cover["wages"] - normal["wages"], delta)
        self.assertEqual(delta, 1600)

    def test_no_cover_has_no_solution_and_no_savings(self):
        impossible = self.data["noCover"]
        self.assertIsNone(impossible["roster"])
        self.assertEqual(impossible["status"], "INFEASIBLE")
        self.assertEqual({(a["id"], a["slot"]) for a in impossible["absences"]}, NO_COVER)
        for key in ("gap", "noCover", "greedyNoCover"):
            row = self.data[key]
            self.assertIsNone(row["wages"])
            self.assertEqual(row["shortages"],
                             [{"slot": 10, "missingStaff": 1, "missingBaristas": 1}])

    def test_comparable_greedy_repair(self):
        baseline = self.data["greedyCover"]
        original = self.data["normal"]["roster"]
        audit = validate(CAFE, baseline["roster"], absences=SICK,
                         frozen=original[:SATURDAY_AM], expected_wages=baseline["wages"])
        self.assertTrue(audit["valid"])
        self.assertEqual(baseline["changes"], self.data["cover"]["changes"])


if __name__ == "__main__":
    unittest.main()
