"""Audit completed or partial schedules without relying on either scheduler."""

from collections import Counter
from collections.abc import Iterable

from .model import Problem, Schedule


def validate(
    problem: Problem,
    schedule: Schedule,
    *,
    absences: Iterable[tuple[str, int]] = (),
    frozen: Schedule | None = None,
    expected_wages: int | None = None,
) -> dict:
    """Report shortages separately. Only complete, legal rosters get objective values.

    Slot 0 is Monday morning. Frozen rows are a prefix of the original schedule.
    Crew order within a shift is irrelevant, but duplicate assignments are invalid.
    """
    people = {person.id: person for person in problem.staff}
    errors = []
    shortages = []
    absent = set(absences)
    frozen = [] if frozen is None else frozen
    n = len(problem.demand)

    if len(people) != len(problem.staff):
        errors.append("Duplicate staff ID in input")
    if type(problem.hours) is not int or problem.hours <= 0:
        raise ValueError("Shift hours must be positive integers")
    if len(schedule) != n:
        errors.append(f"Expected {n} shifts, received {len(schedule)}")
    if len(frozen) > n:
        errors.append("Frozen prefix exceeds the roster length")
    for person_id, slot in sorted(absent):
        if person_id not in people or not 0 <= slot < n:
            errors.append(f"Invalid absence for {person_id} at slot {slot}")

    worked = {person_id: set() for person_id in people}
    for slot, demand in enumerate(problem.demand):
        crew = schedule[slot] if slot < len(schedule) else []
        unique = set(crew)
        if len(unique) != len(crew):
            errors.append(f"Slot {slot} contains a duplicate assignment")
        if slot < len(frozen) and Counter(crew) != Counter(frozen[slot]):
            errors.append(f"Frozen slot {slot} changed")
        if len(crew) > demand:
            errors.append(f"Slot {slot} has {len(crew)} staff, expected {demand}")

        # Missing seats and missing skills can overlap. One barista can fix both.
        known = unique.intersection(people)
        baristas = sum("barista" in people[pid].skills for pid in known)
        if len(known) < demand or baristas == 0:
            shortages.append({
                "slot": slot,
                "missingStaff": max(0, demand - len(known)),
                "missingBaristas": int(baristas == 0),
            })

        for pid in sorted(unique):
            if pid not in people:
                errors.append(f"Unknown staff ID {pid} at slot {slot}")
                continue
            if slot not in people[pid].available:
                errors.append(f"{pid} unavailable at slot {slot}")
            if (pid, slot) in absent:
                errors.append(f"{pid} absent at slot {slot}")
            worked[pid].add(slot)

    counts = {pid: len(slots) for pid, slots in worked.items()}
    wages = 0
    deviation = 0
    for pid, person in people.items():
        mornings = {s // 2 for s in worked[pid] if s % 2 == 0}
        evenings = {s // 2 for s in worked[pid] if s % 2 == 1}
        for day in sorted(mornings & evenings):
            errors.append(f"{pid} has a double booking on day {day + 1}")
        for day in sorted(mornings & {d + 1 for d in evenings}):
            errors.append(f"{pid} works a morning after evening on day {day + 1}")
        if counts[pid] > min(person.cap, 5):
            errors.append(f"{pid} exceeds weekly cap of {min(person.cap, 5)}")
        if type(person.rate) is not int or person.rate < 0:
            errors.append(f"{pid} needs a non-negative integer rate in cents")
        else:
            wages += counts[pid] * problem.hours * person.rate
        deviation += abs(counts[pid] - person.target)

    if expected_wages is not None and (
        type(expected_wages) is not int or wages != expected_wages
    ):
        errors.append(f"Expected {expected_wages} cents, computed {wages}")
    valid = not errors and not shortages
    assignments = sum(counts.values())
    return {
        "valid": valid,
        "errors": errors,
        "uncovered": [row["slot"] for row in shortages],
        "shortages": shortages,
        "counts": counts,
        "assignments": assignments,
        "hours": assignments * problem.hours,
        "wages": wages if valid else None,
        "deviation": deviation if valid else None,
    }


def changes(before: Schedule, after: Schedule) -> dict:
    """Compare validated rosters using assignment identity (slot, staff ID)."""
    if len(before) != len(after):
        raise ValueError("Cannot compare rosters with different horizons")

    def assignments(schedule):
        return {(slot, pid) for slot, crew in enumerate(schedule) for pid in crew}

    def rows(items):
        return [{"slot": slot, "id": pid} for slot, pid in sorted(items)]

    old, new = assignments(before), assignments(after)
    changed = old ^ new
    return {
        "additions": rows(new - old),
        "removals": rows(old - new),
        "changedShifts": sorted({slot for slot, _ in changed}),
        "affectedPeople": sorted({pid for _, pid in changed}),
    }
