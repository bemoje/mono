import { activityRows } from '../../site/src/utils/activityRows'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitSaying } from './helpers/workRepo'
import { it } from 'vitest'
import { lawRows } from '../../site/src/utils/lawRows'
import { lead } from './helpers/workRepo'
import { pick } from './helpers/workRepo'
import { pieceState } from '../../site/src/utils/pieceState'
import { rowsOf } from '../../site/src/utils/inboxRows'
import { siteFacts } from '../server/siteFacts'
import { useTempRepo } from './helpers/workRepo'
import { writeEvents } from './helpers/workRepo'
import { writeScenario } from './helpers/workRepo'

const repo = useTempRepo()
const NOW_MS = Date.parse('2026-12-13T08:30:00')
const HOURS_LATER = NOW_MS + 2 * 60 * 60 * 1000
const factsAt = (now = NOW_MS) => {
  return siteFacts(repo.path, { run: gitSaying(), now: new Date(now) })
}

describe(rowsOf.name, () => {
  it('lists Needs you by what holds work up first, then At work, Pieces, Up next numbered by place in the order', () => {
    writeScenario(repo.path)
    const rows = rowsOf(factsAt(), NOW_MS)
    const described = rows.map((row) => {
      return `${row.group}:${row.name}:${row.pill}`.replace(/:[^:]*-[0-9a-f]{8}:/, ':id:')
    })
    expect(described.join()).toBe(
      'needs:Q1:holds up,needs:Q2:you do,needs:Q3:new law?,needs:id:until,work:a1:at work,pieces:w-1:running,next:order-2:not begun'
    )
    expect(pick(rows, 'needsYou')).toEqual([true, true, true, false, false, false, false])
    expect(
      rows.find((row) => {
        return row.group === 'pieces'
      })!.progress
    ).toEqual({ done: 0, all: 2 })
  })

  it('lists an agent that has not reported quiet when its last sign is older than quietMs', () => {
    writeScenario(repo.path)
    const facts = factsAt(HOURS_LATER)
    expect(
      rowsOf(facts, HOURS_LATER).find((row) => {
        return row.name === 'a1'
      })!.pill
    ).toBe('quiet 2h')
    expect(pieceState(facts.pieces[0]!, facts, NOW_MS)).toBe('run')
    expect(pieceState(facts.pieces[0]!, facts, HOURS_LATER)).toBe('quiet')
    expect(pieceState({ ...facts.pieces[0]!, agents: [] }, facts, NOW_MS)).toBe('idle')
  })
})

describe(activityRows.name, () => {
  it('loses no event: each is behind exactly one line, and each commit is a line', () => {
    writeScenario(repo.path)
    writeEvents(
      repo.path,
      '2026-12-13T08:40:00',
      lead('question-reworded', { of: 'Q1', question: 'Build it now?' })
    )
    const commit = { subject: 'first', body: 'Work: w-1-site\nTask: 1' }
    const facts = siteFacts(repo.path, { run: gitSaying([commit]), now: new Date(NOW_MS) })
    const rows = activityRows(facts)
    const behind = rows.flatMap((row) => {
      return pick(row.events, 'id') as string[]
    })
    expect(behind.toSorted()).toEqual((pick(facts.events, 'id') as string[]).toSorted())
    expect(
      rows.filter((row) => {
        return row.kind === 'commit'
      })
    ).toHaveLength(1)
    expect(
      rows.find((row) => {
        return row.lead === 'Q1'
      })!.text
    ).toBe('Build it now?')
  })
})

describe(lawRows.name, () => {})
