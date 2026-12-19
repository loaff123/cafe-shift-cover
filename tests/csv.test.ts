import assert from 'node:assert/strict'
import { test } from 'node:test'
import { makeCsv, type CsvKind } from '../src/csv.ts'
import data from '../src/scenarios.json' with { type: 'json' }

type Row = Record<string, string>

// All fields in this fixed fixture are unquoted ASCII. Fail if that changes
// rather than silently parsing a quoted name or a field containing a comma.
function read(kind: CsvKind): Row[] {
  const csv = makeCsv(kind)
  assert.match(csv, /\r\n$/)
  assert.doesNotMatch(csv, /"/)
  const [header, ...rows] = csv.trimEnd().split('\r\n')
  const columns = header.split(',')
  return rows.map((row) => {
    const values = row.split(',')
    assert.equal(values.length, columns.length)
    return Object.fromEntries(columns.map((column, i) => [column, values[i]]))
  })
}

const sum = (rows: Row[], key: string) => rows.reduce((total, row) => total + Number(row[key]), 0)
const identity = (row: Row) => `${row.slot}/${row.staff_id}`

for (const kind of ['original', 'updated'] as const) {
  test(`${kind} CSV matches every assignment, time, rate and weekly total`, () => {
    const rows = read(kind)
    const result = kind === 'original' ? data.normal : data.cover
    assert.deepEqual(result.uncovered, [])
    assert.equal(rows.length, 46)
    assert.equal(sum(rows, 'hours'), 184)
    assert.equal(sum(rows, 'wage_cents'), result.wages)
    assert.deepEqual(
      rows.map(identity).sort(),
      result.roster.flatMap((crew, slot) => crew.map((id) => `${slot}/${id}`)).sort(),
    )
    for (const row of rows) {
      const person = data.staff.find((staff) => staff.id === row.staff_id)
      assert.ok(person)
      assert.equal(row.name, person.name)
      assert.equal(row.skill, person.skills[0])
      assert.equal(Number(row.rate_cents_per_hour), person.rate)
      const slot = Number(row.slot)
      assert.equal(row.date, `2026-07-${13 + Math.floor(slot / 2)}`)
      assert.deepEqual(
        [row.shift, row.start_local, row.end_local],
        slot % 2 ? ['evening', '16:00', '20:00'] : ['morning', '07:00', '11:00'],
      )
      const hours = parseInt(row.end_local) - parseInt(row.start_local)
      assert.equal(Number(row.hours), hours)
      assert.equal(Number(row.wage_cents), person.rate * hours)
      assert.equal(Number(row.wage_aud) * 100, person.rate * hours)
    }
  })
}

test('the change log exactly reconciles both CSVs and the displayed impact', () => {
  const before = read('original')
  const after = read('updated')
  const log = read('changes')
  const oldIds = new Set(before.map(identity))
  const newIds = new Set(after.map(identity))
  assert.deepEqual(
    log.map((row) => `${row.action} ${identity(row)}`).sort(),
    [
      ...before.filter((row) => !newIds.has(identity(row))).map((row) => `remove ${identity(row)}`),
      ...after.filter((row) => !oldIds.has(identity(row))).map((row) => `add ${identity(row)}`),
    ].sort(),
  )
  const people = [...new Set(log.map((row) => row.staff_id))].sort()
  const shifts = [...new Set(log.map((row) => Number(row.slot)))].sort((a, b) => a - b)
  assert.deepEqual(people, data.cover.changes.affectedPeople)
  assert.deepEqual(shifts, data.cover.changes.changedShifts)
  assert.equal(sum(log, 'hours_delta'), 0)
  assert.equal(sum(log, 'wage_delta_cents'), sum(after, 'wage_cents') - sum(before, 'wage_cents'))

  // Independent check with the fixture's hourly rates and Saturday shift times.
  assert.deepEqual(
    log.map((row) => [row.date, row.name, row.action, row.wage_delta_aud]),
    [
      ['2026-07-18', 'Mia', 'remove', '-120.00'],
      ['2026-07-18', 'Leo', 'add', '136.00'],
    ],
  )
  assert.equal(data.cover.wages - data.normal.wages, (3400 - 3000) * (11 - 7))
})
