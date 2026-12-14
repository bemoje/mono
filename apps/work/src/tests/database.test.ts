import type { AgentActivity } from '../agents/agentActivity'
import { WRITTEN_AT } from './helpers/fixtures'
import { appendEvents } from '../database/eventsTable'
import { describe } from 'vitest'
import { deleteEventsClosedLongAgo } from '../database/eventsTable'
import { expect } from 'vitest'
import { it } from 'vitest'
import { markSessionToldUntilNow } from '../database/toldTable'
import { newEvent } from './helpers/fixtures'
import { peekPieceNumber } from '../database/pieceNumbers'
import { saveAgentDid } from '../database/agentDidsTable'
import { readAllAgentActivity } from '../database/liveTable'
import { readEvents } from '../database/eventsTable'
import { saveAgentActivityAndPrune } from '../database/liveTable'
import { takeOwnerEventsUntold } from '../database/toldTable'
import { takePieceNumber } from '../database/pieceNumbers'
import { useTempRepo } from './helpers/tempRepo'
import { valuesOf } from './helpers/assertions'
import { writeEvents } from './helpers/tempRepo'

const repo = useTempRepo()
const NOW_MS = Date.parse('2026-12-13T12:00:00Z')
const note = (text: string, by: 'lead' | 'owner' = 'lead') => {
  return newEvent('note', { by, text })
}
const ask = (question: string, q?: number) => {
  return newEvent('awaiting-owner', { question, options: ['a'], q })
}

describe(appendEvents.name, () => {
  const throws = () => {
    throw new Error('no')
  }

  it('writes each event with its time and an id of its own, in order, and reads them back', () => {
    const written = writeEvents(repo.path, WRITTEN_AT, note('a'), note('b'))
    expect(valuesOf(written, 'at')).toEqual(Array(2).fill('2026-12-01T10:00:00.000Z'))
    expect(new Set(valuesOf(written, 'id')).size).toBe(2)
    expect(readEvents(repo.path)).toEqual(written)
  })

  it('gives a question the next number, above every number the events hold', () => {
    const first = writeEvents(repo.path, WRITTEN_AT, ask('one'), ask('two'))
    const high = writeEvents(repo.path, WRITTEN_AT, ask('three', 40), ask('four'))
    expect(valuesOf([...first, ...high], 'q')).toEqual([1, 2, 40, 41])
  })

  it('writes none when one is of the wrong shape', () => {
    // A note with no text is wrong on purpose: the cast gets it past the compiler
    const bad = { type: 'note', by: 'lead' } as never
    expect(() => {
      return appendEvents(repo.path, [note('a'), bad])
    }).toThrow()
    expect(readEvents(repo.path)).toEqual([])
  })

  it('writes none when check throws', () => {
    expect(() => {
      return appendEvents(repo.path, [note('a')], { check: throws })
    }).toThrow('no')
    expect(readEvents(repo.path)).toEqual([])
  })

  it('writes none when whenWritten throws', () => {
    expect(() => {
      return appendEvents(repo.path, [note('a')], { whenWritten: throws })
    }).toThrow('no')
    expect(readEvents(repo.path)).toEqual([])
  })
})

describe(deleteEventsClosedLongAgo.name, () => {
  it('removes the events of a piece closed over a week ago, and keeps the rest', () => {
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-1-a', title: 'a' }))
    const closed = newEvent('work-closed', { work: 'w-1-a', outcome: 'done' })
    writeEvents(repo.path, WRITTEN_AT, closed, note('keep'))
    expect(deleteEventsClosedLongAgo(repo.path, Date.parse('2026-12-10T00:00:00Z'))).toBe(2)
    expect(valuesOf(readEvents(repo.path), 'text')).toEqual(['keep'])
  })
})

describe(takeOwnerEventsUntold.name, () => {
  it('gives the owner events after the mark of a session once, and nothing to a session with no mark', () => {
    writeEvents(repo.path, WRITTEN_AT, note('before', 'owner'))
    markSessionToldUntilNow(repo.path, 's1')
    writeEvents(repo.path, WRITTEN_AT, note('lead does'), note('owner does', 'owner'))
    expect(takeOwnerEventsUntold(repo.path, 'none')).toEqual([])
    expect(valuesOf(takeOwnerEventsUntold(repo.path, 's1'), 'text')).toEqual(['owner does'])
    expect(takeOwnerEventsUntold(repo.path, 's1')).toEqual([])
  })
})

describe(takePieceNumber.name, () => {
  it('counts up from one, never gives a number twice, and goes on from the highest the events hold', () => {
    expect([peekPieceNumber(repo.path), takePieceNumber(repo.path), takePieceNumber(repo.path)]).toEqual([1, 1, 2])
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-9-x', title: 'x' }))
    expect([peekPieceNumber(repo.path), takePieceNumber(repo.path)]).toEqual([10, 10])
  })
})

describe(saveAgentActivityAndPrune.name, () => {
  const entry = (at: string, more: Partial<AgentActivity> = {}): AgentActivity => {
    return { at, worktree: '', start: 'abc', commits: 0, files: [], ...more }
  }
  const save = (agent: string, activity: AgentActivity) => {
    saveAgentActivityAndPrune(repo.path, { agent, activity }, NOW_MS)
  }

  it('keeps the newer entry, with the files either says were written', () => {
    save('a1', entry('2026-12-13T10:00:05.000Z', { written: ['b.ts'] }))
    save('a1', entry('2026-12-13T10:00:01.000Z', { written: ['a.ts'] }))
    expect(readAllAgentActivity(repo.path).a1).toMatchObject({
      at: '2026-12-13T10:00:05.000Z',
      written: ['a.ts', 'b.ts'],
    })
  })

  it('keeps a worktree over a newer entry of the main checkout', () => {
    save('a2', entry('2026-12-13T10:00:00.000Z', { worktree: '.claude/w' }))
    save('a2', entry('2026-12-13T10:00:09.000Z'))
    expect(readAllAgentActivity(repo.path).a2?.worktree).toBe('.claude/w')
  })
})

describe(saveAgentDid.name, () => {
  it.todo('should keep the newest hundred of an agent and delete the older, of that agent only')
  it.todo('should give the newest first, by agent, and nothing when there is no database')
  it.todo('should delete the doings of an agent whose row of live went, a week after they were kept')
})
