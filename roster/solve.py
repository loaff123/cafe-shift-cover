"""Solve lexicographically, with a proof before each objective lock."""

from dataclasses import dataclass

from ortools.sat.python import cp_model

from .model import Absences, Problem, Schedule

LIMIT_SECONDS = 10


@dataclass
class Solution:
    status: str
    roster: Schedule | None
    stages: list[dict]


def solve(
    problem: Problem,
    *,
    absences: Absences | None = None,
    original: Schedule | None = None,
    frozen: Schedule | None = None,
    limit: float = LIMIT_SECONDS,
) -> Solution:
    """The optional frozen prefix fixes both presence and absence in each slot."""
    model = cp_model.CpModel()
    staff = problem.staff
    slots = range(len(problem.demand))
    x = {
        (p.id, s): model.new_bool_var(f"{p.id}_{s // 2}_{s % 2}")
        for p in staff for s in slots
    }
    for s, required in enumerate(problem.demand):
        model.add(sum(x[p.id, s] for p in staff) == required)
        model.add(sum(x[p.id, s] for p in staff if p.barista) >= 1)

    deviations = []
    for p in staff:
        for s in slots:
            if s not in p.available or (p.id, s) in (absences or ()):
                model.add(x[p.id, s] == 0)
            if frozen and s < len(frozen):
                model.add(x[p.id, s] == int(p.id in frozen[s]))
            # Adjacent slots alternate between same-day pairs and PM → AM.
            if s > 0:
                model.add(x[p.id, s - 1] + x[p.id, s] <= 1)
        count = sum(x[p.id, s] for s in slots)
        model.add(count <= min(p.cap, 5))
        deviation = model.new_int_var(0, max(p.target, 5), f"deviation_{p.id}")
        model.add_abs_equality(deviation, count - p.target)
        deviations.append(deviation)

    objectives = []
    if original is not None:
        # A swap has two Boolean flips (one removal and one addition).
        changes = sum(
            1 - x[p.id, s] if p.id in original[s] else x[p.id, s]
            for p in staff for s in slots
        )
        objectives.append(("changes", changes))
    wages = sum(x[p.id, s] * p.rate * problem.hours for p in staff for s in slots)
    objectives.extend([("wages", wages), ("deviation", sum(deviations))])

    solver = cp_model.CpSolver()
    solver.parameters.num_search_workers = 1
    solver.parameters.random_seed = 0
    solver.parameters.max_time_in_seconds = limit
    stages = []
    roster = None
    for name, objective in objectives:
        model.minimize(objective)
        status = solver.solve(model)
        if status == cp_model.MODEL_INVALID:
            raise ValueError(model.validate())
        found = status in (cp_model.FEASIBLE, cp_model.OPTIMAL)
        value = solver.value(objective) if found else None
        stages.append({
            "name": name, "status": solver.status_name(status),
            "value": value, "bound": solver.best_objective_bound if found else None,
            "limit": limit,
        })
        if found:
            roster = [[p.id for p in staff if solver.value(x[p.id, s])] for s in slots]
        if status != cp_model.OPTIMAL:
            # If a later stage times out before finding an incumbent, we can
            # still return the feasible schedule from the previous stage.
            if status == cp_model.INFEASIBLE and roster is not None:
                raise RuntimeError("A proven optimum lock removed its own witness")
            return Solution("FEASIBLE" if roster is not None else solver.status_name(status),
                            roster, stages)
        model.add(objective == value)
    return Solution("OPTIMAL", roster, stages)
