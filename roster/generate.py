"""Build the static scenarios from solver results, refusing unproved fixtures."""

import argparse
import json
from dataclasses import asdict
from pathlib import Path

import ortools

from .greedy import greedy
from .model import CAFE, NO_COVER, SATURDAY_AM, SICK, SICK_ID, Absences, Schedule
from .solve import Solution, solve
from .validate import changes, validate

OUTPUT = Path(__file__).resolve().parents[1] / "src" / "scenarios.json"


def _audit(
    schedule: Schedule,
    absences: Absences,
    frozen: Schedule,
    stages: list[dict] | None = None,
    original: Schedule | None = None,
) -> dict:
    objectives = {stage["name"]: stage["value"] for stage in (stages or [])}
    audit = validate(CAFE, schedule, absences=absences, frozen=frozen,
                     expected_wages=objectives.get("wages"))
    if audit["errors"]:
        raise ValueError(audit["errors"])
    if audit["valid"] and (audit["assignments"], audit["hours"]) != (46, 184):
        raise ValueError("Unexpected weekly staffing")
    if "deviation" in objectives and audit["deviation"] != objectives["deviation"]:
        raise ValueError("Objective mismatch for target deviations")
    if original is not None and audit["valid"]:
        diff = changes(original, schedule)
        if "changes" in objectives and (
            len(diff["removals"]) + len(diff["additions"]) != objectives["changes"]
        ):
            raise ValueError("Objective mismatch for assignment changes")
        audit["changes"] = diff
    return {
        "status": "COMPLETE" if audit["valid"] else "INCOMPLETE",
        "roster": schedule,
        "absences": [{"id": pid, "slot": s} for pid, s in sorted(absences)],
        "stages": stages or [],
        **audit,
    }


def _optimal(solution: Solution, absences: Absences, frozen: Schedule,
             original: Schedule | None = None) -> dict:
    if solution.status != "OPTIMAL" or solution.roster is None:
        raise ValueError(f"Expected a proven optimum, got {solution.status}")
    result = _audit(solution.roster, absences, frozen, solution.stages, original)
    if not result["valid"]:
        raise ValueError(f"Invalid optimum: {result['shortages']}")
    return {**result, "status": solution.status}


def generate() -> dict:
    normal = _optimal(solve(CAFE), set(), [])
    original = normal["roster"]
    frozen = original[:SATURDAY_AM]
    partial = [[pid for pid in crew if (pid, s) not in SICK]
               for s, crew in enumerate(original)]
    gap = _audit(partial, SICK, frozen)
    if gap["shortages"] != [{"slot": SATURDAY_AM, "missingStaff": 1, "missingBaristas": 1}]:
        raise ValueError("The simulated absence must leave one barista vacancy")

    def repair(absences):
        return solve(CAFE, absences=absences, original=original, frozen=frozen)

    cover = _optimal(repair(SICK), SICK, frozen, original)
    impossible = repair(NO_COVER)
    if impossible.status != "INFEASIBLE" or impossible.roster is not None:
        raise ValueError(f"Expected a proven shortage, got {impossible.status}")
    # Audit the *gap* for an explanation. Never publish it as a solution.
    shortage = _audit(partial, NO_COVER, frozen)
    no_cover = {
        "status": impossible.status, "roster": None, "valid": False,
        "wages": None, "deviation": None, "assignments": None, "hours": None,
        "stages": impossible.stages,
        **{k: shortage[k] for k in ("absences", "shortages", "uncovered")},
    }

    def baseline(absences):
        schedule = greedy(CAFE, absences=absences, frozen=frozen, original=original)
        return _audit(schedule, absences, frozen, original=original)

    return {
        "weekStart": "2026-07-13",
        "periods": [{"start": "07:00", "end": "11:00"}, {"start": "16:00", "end": "20:00"}],
        "hoursPerShift": CAFE.hours, "demand": CAFE.demand,
        "staff": [asdict(p) for p in CAFE.staff],
        "sickId": SICK_ID, "sickSlot": SATURDAY_AM, "frozen": list(range(SATURDAY_AM)),
        "ortoolsVersion": ortools.__version__,
        "normal": normal, "gap": gap, "cover": cover, "noCover": no_cover,
        "greedy": _audit(greedy(CAFE), set(), []),
        "greedyCover": baseline(SICK), "greedyNoCover": baseline(NO_COVER),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if the bundled JSON differs")
    args = parser.parse_args()
    data = generate()
    output = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    if args.check:
        if OUTPUT.read_text(encoding="utf-8") != output:
            raise SystemExit("Stale scenario data. Run python -m roster.generate")
    else:
        OUTPUT.parent.mkdir(exist_ok=True)
        OUTPUT.write_text(output, encoding="utf-8")
    for key in ("normal", "gap", "cover", "noCover", "greedy", "greedyCover", "greedyNoCover"):
        row = data[key]
        print(key, row["status"], "cents", row["wages"], "uncovered", row["uncovered"])


if __name__ == "__main__":
    main()
