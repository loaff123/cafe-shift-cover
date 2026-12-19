"""Chronological baseline. No look-ahead search or backtracking."""

from collections import Counter

from .model import Absences, Problem, Schedule, Staff


def greedy(
    problem: Problem,
    *,
    absences: Absences | None = None,
    original: Schedule | None = None,
    frozen: Schedule | None = None,
) -> Schedule:
    """Fill the barista seat first and preserve other baristas for later slots.

    A repair retains all unaffected assignments. Among otherwise equivalent
    choices, schedule the least flexible first, then the least expensive, then
    the lowest staff ID. Leave a seat open if a required skill is missing.
    """
    absent = absences or set()
    slots = range(len(problem.demand))
    prefix = frozen or []
    roster = [crew.copy() for crew in prefix]
    for s in slots[len(prefix):]:
        crew = original[s] if original is not None else []
        roster.append([pid for pid in crew if (pid, s) not in absent])
    counts = Counter(pid for crew in roster for pid in crew)
    skilled = {p.id for p in problem.staff if p.barista}

    def eligible(p: Staff, s: int) -> bool:
        return (
            s in p.available and (p.id, s) not in absent
            and counts[p.id] < min(5, p.cap)
            and p.id not in roster[s]
            and (s == 0 or p.id not in roster[s - 1])
            and (s + 1 == len(roster) or p.id not in roster[s + 1])
        )

    for s in slots[len(prefix):]:
        crew = roster[s]

        def rank(p: Staff) -> tuple:
            alternatives = sum(eligible(p, t) for t in slots[s + 1:])
            return p.barista, alternatives, p.rate, p.id

        candidates = sorted((p for p in problem.staff if eligible(p, s)), key=rank)
        required = problem.demand[s]
        if not skilled.intersection(crew):
            barista = next((p for p in candidates if p.barista), None)
            if barista is None:
                required -= 1
            else:
                candidates.remove(barista)
                candidates.insert(0, barista)
        for p in candidates[:max(0, required - len(crew))]:
            crew.append(p.id)
            counts[p.id] += 1
    return roster
