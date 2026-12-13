import { appendEvents } from '../database/eventsTable'
import { describe } from 'vitest'
import { deleteEventsClosedLongAgo } from '../database/eventsTable'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { markSessionToldUntilNow } from '../database/toldTable'
import path from 'node:path'
import { valuesOf } from './helpers/workRepo'
import { readEvents } from '../database/eventsTable'
import { settlementsOfAnswers } from '../events/ownerAnswers'
import { takeOwnerEventsUntold } from '../database/toldTable'
import { useTempRepo } from './helpers/workRepo'
import { writeEvents } from './helpers/workRepo'

const repo = useTempRepo()
const WRITTEN_AT = '2026-12-01T10:00:00Z'
const note = (text: string, by: 'lead' | 'owner' = 'lead') => {
  return { type: 'note', by, text } as const
}
const ask = (question: string, q?: number) => {
  return { type: 'awaiting-owner', by: 'lead', question, options: ['a'], q } as const
}

describe(appendEvents.name, () => {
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

  it('writes none when one is of the wrong shape, or check or whenWritten throws', () => {
    const throws = () => {
      throw new Error('no')
    }
    // A note with no text is wrong on purpose: the cast gets it past the compiler
    const bad = { type: 'note', by: 'lead' } as never
    expect(() => {
      return appendEvents(repo.path, [note('a'), bad])
    }).toThrow()
    expect(() => {
      return appendEvents(repo.path, [note('a')], { check: throws })
    }).toThrow('no')
    expect(() => {
      return appendEvents(repo.path, [note('a')], { whenWritten: throws })
    }).toThrow('no')
    expect(readEvents(repo.path)).toEqual([])
  })
})

describe(deleteEventsClosedLongAgo.name, () => {
  it('removes the events of a piece closed over a week ago, and keeps the rest', () => {
    writeEvents(repo.path, WRITTEN_AT, { type: 'work-opened', by: 'lead', work: 'w-1-a', title: 'a' })
    const closed = { type: 'work-closed', by: 'lead', work: 'w-1-a', outcome: 'done' } as const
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

describe(settlementsOfAnswers.name, () => {
  const writeQuestionAndProposal = () => {
    const asked = { type: 'awaiting-owner', by: 'lead', question: 'Build it?', options: ['yes'] } as const
    const law = { type: 'law-proposal', by: 'lead', change: 'new', text: 'No sleeping', reason: 'r' } as const
    const [question, proposal] = writeEvents(repo.path, '2026-12-01T10:00:00Z', asked, law)
    // there are both: writeEvents gives each event it writes
    return [question!, proposal!] as const
  }

  it('settles an open question and a proposal with the answer, as the owner writes it', () => {
    const [asked, law] = writeQuestionAndProposal()
    const { events, say } = settlementsOfAnswers('Q1: build\n  q2 yes', [asked, law])
    expect(events).toEqual([
      { type: 'settled', by: 'hook', event: asked.id, how: 'answered', answer: 'build' },
      { type: 'settled', by: 'hook', event: law.id, how: 'answered', answer: 'yes' },
    ])
    expect(say).toContain('(the question: Build it?)')
  })

  it('records nothing for a number nobody asked, a settled one, a second answer, or a question back', () => {
    const [asked, law] = writeQuestionAndProposal()
    const done = { id: 's', at: '2026-12-02T10:00:00Z', by: 'owner', type: 'settled' } as const
    const settled = { ...done, event: law.id, how: 'answered', answer: 'ok' } as const
    const { events, say } = settlementsOfAnswers('Q9: x\nQ2: again\nQ1: why?\nQ1: a', [asked, law, settled])
    expect(events).toEqual([])
    for (const said of ['Q9: no question has that number', 'Q2 was settled before (2026-12-02: ok)']) {
      expect(say).toContain(said)
    }
    expect(say).toContain('Q1: the owner asks back')
    expect(settlementsOfAnswers('Q1: a\nQ1: b', [asked]).say).toContain('answered twice')
  })
})
