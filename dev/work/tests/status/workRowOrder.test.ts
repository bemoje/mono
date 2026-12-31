import type { RowPlacing } from '../../src/status/workRowOrder'
import { compareWorkRows } from '../../src/status/workRowOrder'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isDoneToday } from '../../src/status/workRowOrder'
import { it } from 'vitest'

const placing = (group: RowPlacing['group'], kind: RowPlacing['kind'], since: string): RowPlacing => {
  return { group, kind, since }
}

/** `rows` in the order of the front page, each by its kind and time. */
function ordered(...rows: RowPlacing[]): string[] {
  return rows.toSorted(compareWorkRows).map(({ kind, since }) => {
    return `${kind} ${since}`
  })
}

describe(compareWorkRows.name, () => {
  it('should put the running first, the newest opened first', () => {
    const rows = ordered(
      placing('done', 'work', '2026-12-20'),
      placing('next', 'work', '2026-12-19'),
      placing('running', 'work', '2026-12-10'),
      placing('running', 'task', '2026-12-12')
    )

    expect(rows).toEqual(['task 2026-12-12', 'work 2026-12-10', 'work 2026-12-19', 'work 2026-12-20'])
  })

  it('should order what is up next as held, queued and specs, each the oldest first', () => {
    const rows = ordered(
      placing('next', 'spec', '2026-12-01'),
      placing('next', 'queued', '2026-12-05'),
      placing('next', 'work', '2026-12-09'),
      placing('next', 'spec', '2026-11-30'),
      placing('next', 'queued', '2026-12-03'),
      placing('next', 'task', '2026-12-08')
    )

    expect(rows).toEqual([
      'task 2026-12-08',
      'work 2026-12-09',
      'queued 2026-12-03',
      'queued 2026-12-05',
      'spec 2026-11-30',
      'spec 2026-12-01',
    ])
  })

  it('should order what was done today the newest first, and take no other day for today', () => {
    const rows = ordered(
      placing('done', 'work', '2026-12-20T08:00:00.000Z'),
      placing('done', 'task', '2026-12-20T11:00:00.000Z')
    )
    // By the local day, so the times are made as local ones
    const now = new Date(2026, 11, 20, 0, 30).getTime()
    const isToday = (day: number, hour: number, minute: number) => {
      return isDoneToday(new Date(2026, 11, day, hour, minute).toISOString(), now)
    }

    expect(rows).toEqual(['task 2026-12-20T11:00:00.000Z', 'work 2026-12-20T08:00:00.000Z'])
    expect([isToday(20, 0, 0), isToday(20, 23, 59), isToday(19, 23, 59), isToday(21, 0, 0)]).toEqual([
      true,
      true,
      false,
      false,
    ])
  })
})
