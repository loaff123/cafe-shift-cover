import scenarios from './scenarios.json' with { type: 'json' }

export type CsvKind = 'original' | 'updated' | 'changes'
const { normal, cover, staff, weekStart, periods, hoursPerShift } = scenarios
const columns = [
  'slot',
  'date',
  'shift',
  'start_local',
  'end_local',
  'staff_id',
  'name',
  'skill',
  'rate_cents_per_hour',
]

function assignment(slot: number, id: string, direction = 1) {
  const person = staff.find((p) => p.id === id)
  if (!person) throw new Error(`Unknown staff ID: ${id}`)
  // Treat weekStart as a calendar date, independent of the visitor's timezone.
  const date = new Date(weekStart)
  date.setUTCDate(date.getUTCDate() + Math.floor(slot / periods.length))
  const period = periods[slot % periods.length]
  const hours = direction * hoursPerShift
  const cents = hours * person.rate
  return [
    slot,
    date.toISOString().slice(0, 10),
    slot % 2 ? 'evening' : 'morning',
    period.start,
    period.end,
    id,
    person.name,
    person.skills.join('|'),
    person.rate,
    hours,
    cents,
    (cents / 100).toFixed(2),
  ]
}

function field(value: string | number) {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function makeCsv(kind: CsvKind): string {
  // Only these validated results can be exported. The gap and the shortage
  // shown during the simulation have no comparable full-week wage.
  const { removals, additions } = cover.changes
  const rows =
    kind === 'changes'
      ? [
          ['action', ...columns, 'hours_delta', 'wage_delta_cents', 'wage_delta_aud'],
          ...removals.map(({ slot, id }) => ['remove', ...assignment(slot, id, -1)]),
          ...additions.map(({ slot, id }) => ['add', ...assignment(slot, id)]),
        ]
      : [
          [...columns, 'hours', 'wage_cents', 'wage_aud'],
          ...(kind === 'original' ? normal : cover).roster.flatMap((crew, slot) =>
            crew.map((id) => assignment(slot, id)),
          ),
        ]
  return rows.map((row) => row.map(field).join(',')).join('\r\n') + '\r\n'
}

export function downloadCsv(kind: CsvKind): void {
  const file = new Blob([makeCsv(kind)], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = `cafe-shifts-${kind}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30_000)
}
