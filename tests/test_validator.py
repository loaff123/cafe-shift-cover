"""Independent adversarial checks. No solver or generated output needed."""

import unittest
from dataclasses import replace

from roster.model import CAFE, Problem, Staff
from roster.validate import changes, validate


def member(pid, rate, *, barista=False, target=2):
    skills = ("barista", "floor") if barista else ("floor",)
    return Staff(pid, pid, skills, rate, target, 5, tuple(range(4)))


class RosterAuditTests(unittest.TestCase):
    def setUp(self):
        self.problem = Problem(
            (
                member("M", 3000, barista=True),
                member("E", 2900, barista=True),
                member("X", 2400),
                member("Y", 2600),
                member("B", 3200, barista=True, target=0),
                member("Z", 2400, target=0),
            ),
            (2, 2, 2, 2),
        )
        self.week = [["M", "X"], ["E", "Y"], ["M", "X"], ["E", "Y"]]

    def assertRejected(self, error, **kwargs):
        report = validate(self.problem, self.week, **kwargs)
        self.assertFalse(report["valid"])
        self.assertIn(error, "\n".join(report["errors"]))
        self.assertIsNone(report["wages"])

    def test_cafe_demand(self):
        self.assertEqual(len(CAFE.staff), 15)
        self.assertEqual(tuple(CAFE.demand), (3,) * 10 + (4,) * 4)
        self.assertEqual(sum(CAFE.demand), 46)
        self.assertEqual(CAFE.hours * sum(CAFE.demand), 184)

    def test_wages_hours_and_targets(self):
        report = validate(self.problem, self.week, expected_wages=87200)
        self.assertTrue(report["valid"], report)
        self.assertEqual(report["hours"], 32)
        self.assertEqual(report["assignments"], 8)
        self.assertEqual(report["deviation"], 0)
        self.assertEqual(report["wages"], 87200)
        self.assertRejected("computed 87200", expected_wages=87199)

    def test_one_substitution(self):
        updated = self.week[:2] + [["B", "X"], self.week[3]]
        report = validate(
            self.problem, updated, absences={("M", 2)}, frozen=self.week[:2]
        )
        self.assertTrue(report["valid"])
        self.assertEqual(report["wages"] - 87200, 800)
        self.assertEqual(report["deviation"], 2)
        self.assertEqual(changes(self.week, updated), {
            "removals": [{"slot": 2, "id": "M"}],
            "additions": [{"slot": 2, "id": "B"}],
            "changedShifts": [2],
            "affectedPeople": ["B", "M"],
        })

    def test_integer_money_and_hours(self):
        with self.assertRaisesRegex(ValueError, "integer"):
            validate(replace(self.problem, hours=4.5), self.week)
        m, *others = self.problem.staff
        self.problem = replace(self.problem, staff=(replace(m, rate=3000.5), *others))
        self.assertRejected("integer rate")

    def test_swap_counts_two_people_only_once_each(self):
        diff = changes([["A"], ["B"]], [["B"], ["A"]])
        self.assertEqual(len(diff["additions"]) + len(diff["removals"]), 4)
        self.assertEqual(diff["changedShifts"], [0, 1])
        self.assertEqual(diff["affectedPeople"], ["A", "B"])

    def test_missing_barista_at_full_headcount(self):
        self.week[0][0] = "Z"
        report = validate(self.problem, self.week)
        self.assertFalse(report["valid"])
        self.assertEqual(report["uncovered"], [0])
        self.assertEqual(report["shortages"], [
            {"slot": 0, "missingStaff": 0, "missingBaristas": 1}
        ])
        self.assertIsNone(report["wages"])

    def test_partial_roster_cannot_claim_wage_savings(self):
        self.week[2].remove("M")
        report = validate(self.problem, self.week)
        self.assertFalse(report["valid"])
        self.assertEqual(report["shortages"], [
            {"slot": 2, "missingStaff": 1, "missingBaristas": 1}
        ])
        self.assertEqual(report["assignments"], 7)
        self.assertIsNone(report["wages"])
        self.assertIsNone(report["deviation"])

    def test_double_booking(self):
        self.week[1][1] = "X"
        self.assertRejected("double booking")

    def test_evening_then_next_morning(self):
        self.week[1][1] = "Z"
        self.week[2][1] = "Z"
        self.assertRejected("morning after evening")

    def test_absence_and_unavailability(self):
        self.assertRejected("Invalid absence", absences={("M", 4)})
        self.assertRejected("Invalid absence", absences={("?", 2)})
        self.assertRejected("M absent", absences={("M", 2)})
        m, *others = self.problem.staff
        self.problem = replace(self.problem, staff=(replace(m, available=(0,)), *others))
        self.assertRejected("M unavailable")

    def test_individual_cap(self):
        m, *others = self.problem.staff
        self.problem = replace(self.problem, staff=(replace(m, cap=1), *others))
        self.assertRejected("weekly cap of 1")

    def test_weekly_five_even_when_personal_cap_is_higher(self):
        self.problem = Problem(
            tuple(replace(p, available=tuple(range(12)), cap=6)
                  for p in self.problem.staff),
            (2,) * 12,
        )
        self.week *= 3
        self.assertRejected("weekly cap of 5")

    def test_frozen_shift_with_unchanged_wages_and_headcount(self):
        # Swapping X for the equally paid Z meets every other hard constraint.
        original = [self.week[0].copy()]
        self.week[0][1] = "Z"
        self.assertTrue(validate(self.problem, self.week, expected_wages=87200)["valid"])
        self.assertRejected("Frozen slot 0 changed", frozen=original)

    def test_reordering_is_not_a_change(self):
        reordered = [crew[::-1] for crew in self.week]
        self.assertTrue(validate(self.problem, reordered, frozen=self.week)["valid"])
        self.assertEqual(changes(self.week, reordered)["affectedPeople"], [])

    def test_bad_crew_rows(self):
        for crew, error in [
            (["M", "M"], "duplicate assignment"),
            (["M", "?"], "Unknown staff ID"),
            (["M", "X", "Z"], "expected 2"),
        ]:
            with self.subTest(crew=crew):
                self.week[0] = crew
                self.assertRejected(error)

    def test_missing_row(self):
        with self.assertRaisesRegex(ValueError, "horizons"):
            changes(self.week, self.week[:-1])
        self.week.pop()
        self.assertRejected("Expected 4 shifts")
