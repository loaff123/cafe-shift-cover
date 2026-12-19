"""Fictional roster inputs. All money is in Australian cents."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Staff:
    id: str
    name: str
    skills: tuple[str, ...]
    rate: int
    target: int
    cap: int
    available: tuple[int, ...]

    @property
    def barista(self) -> bool:
        return "barista" in self.skills


@dataclass(frozen=True)
class Problem:
    staff: tuple[Staff, ...]
    demand: tuple[int, ...]  # slot = 2 * day + period, Mon morning = 0
    hours: int = 4


Schedule = list[list[str]]
Absences = set[tuple[str, int]]


def _person(name: str, skill: str, rate: int, target: int, cap: int, *slots: int) -> Staff:
    return Staff(name.lower(), name, (skill,), rate, target, cap, slots)


# Melbourne, 13–19 July 2026. Mornings 07–11 and evenings 16–20.
# The kitchen and floor tags describe primary roles. Only espresso service
# requires a specific qualification in this simplified exercise.
CAFE = Problem(
    staff=(
        #       Name     Skill      Rate  Aim Cap  Available slots
        _person("Mia",   "barista", 3000, 3,  3,   0, 3, 4, 10),
        _person("Leo",   "barista", 3400, 2,  4,   2, 4, 7, 8, 10, 13),
        _person("Amara", "barista", 3200, 3,  3,   0, 1, 5, 9, 10, 12),
        _person("Kenji", "barista", 3300, 3,  3,   3, 5, 6, 11),
        _person("Noah",  "barista", 3100, 3,  3,   1, 2, 6, 8, 11, 12),
        _person("Isla",  "floor",   2600, 3,  4,   0, 4, 6, 9, 11),
        _person("Nico",  "floor",   2700, 3,  4,   1, 5, 7, 10, 11, 13),
        _person("Jia",   "floor",   2800, 3,  4,   0, 2, 5, 8, 10, 12),
        _person("Sam",   "floor",   2800, 3,  4,   1, 3, 4, 7, 9, 12),
        _person("Zara",  "floor",   2800, 3,  3,   2, 4, 8, 10, 13),
        _person("Luis",  "floor",   2800, 3,  4,   0, 3, 5, 7, 10, 13),
        _person("Ravi",  "kitchen", 2800, 4,  5,   0, 2, 4, 8, 11, 12),
        _person("Cleo",  "kitchen", 2800, 4,  4,   1, 3, 5, 9, 11, 13),
        _person("Finn",  "kitchen", 2800, 3,  4,   2, 5, 6, 8, 10, 12),
        _person("Tess",  "kitchen", 2800, 3,  4,   0, 3, 6, 7, 11, 13),
    ),
    demand=(3, 3) * 5 + (4, 4) * 2,
)
SICK_ID = "mia"
SATURDAY_AM = 10
SICK = {(SICK_ID, SATURDAY_AM)}
NO_COVER = {(p.id, SATURDAY_AM) for p in CAFE.staff if p.barista}
