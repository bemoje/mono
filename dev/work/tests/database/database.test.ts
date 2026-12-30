import { WRITTEN_AT } from '../helpers/fixtures'
import { appendEvents } from '../../src/database/eventsTable'
import { backUpDatabase } from '../../src/database/backUpDatabase'
import { describe } from 'vitest'
import { deleteEventsClosedLongAgo } from '../../src/database/eventsTable'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { gitSaying } from '../helpers/fixtures'
import { newEvent } from '../helpers/fixtures'
import { refreshStatus } from '../../src/status/statusFile'
import { withDatabase } from '../../src/database/database'
import { readEvents } from '../../src/database/eventsTable'
import { takeNumber } from '../../src/database/handleNumbers'
import { useTempRepo } from '../helpers/tempRepo'
import { writeFileIn } from '../helpers/tempRepo'
import { valuesOf } from '../helpers/assertions'
import { writeEvents } from '../helpers/tempRepo'

const repo = useTempRepo()
const note = (text: string, by: 'lead' | 'owner' = 'lead') => {
  return newEvent('note', { by, text })
}
const ask = (question: string, q?: number) => {
  return newEvent('awaiting-owner', { question, options: ['a'], pick: 'a', q })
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
  it('removes the events of a work closed over a week ago, and keeps the rest', () => {
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-1-a', title: 'a' }))
    const closed = newEvent('work-closed', { work: 'w-1-a', outcome: 'done' })
    writeEvents(repo.path, WRITTEN_AT, closed, note('keep'))
    expect(deleteEventsClosedLongAgo(repo.path, Date.parse('2026-12-10T00:00:00Z'))).toBe(2)
    expect(valuesOf(readEvents(repo.path), 'text')).toEqual(['keep'])
  })

  it('should skip a row of a type the code does not know when reading, and leave it in the database when the status is written', () => {
    const body = JSON.stringify({
      id: 'old-1',
      at: '2020-01-01T00:00:00Z',
      by: 'lead',
      type: 'order-set',
      list: ['a'],
    })
    withDatabase(repo.path, (db) => {
      db.prepare('INSERT INTO events (id, body) VALUES (?, ?)').run('old-1', body)
    })
    writeEvents(repo.path, WRITTEN_AT, note('keep'))
    const rowBodies = () => {
      return withDatabase(repo.path, (db) => {
        return db
          .prepare('SELECT body FROM events ORDER BY seq')
          .all()
          .map((row) => {
            return String(row.body)
          })
      })
    }
    expect(valuesOf(readEvents(repo.path), 'text')).toEqual(['keep'])
    expect(deleteEventsClosedLongAgo(repo.path, Date.parse('2030-01-01T00:00:00Z'))).toBe(0)
    refreshStatus(repo.path, gitSaying())
    expect(rowBodies()).toHaveLength(2)
    expect(rowBodies()[0]).toBe(body)
    expect(valuesOf(readEvents(repo.path), 'text')).toEqual(['keep'])
  })
})

describe(takeNumber.name, () => {
  it('counts up from one, never gives a number twice, and goes on from the highest the events hold', () => {
    expect([takeNumber(repo.path, 'work'), takeNumber(repo.path, 'work')]).toEqual([1, 2])
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-9-x', title: 'x' }))
    expect(takeNumber(repo.path, 'work')).toBe(10)
  })

  it('should count the queued items apart from the works, above the numbers of their queued', () => {
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-4-x', title: 'x' }))
    expect(takeNumber(repo.path, 'queued')).toBe(1)
    writeEvents(repo.path, WRITTEN_AT, newEvent('queued', { queued: 'b-7-y', title: 'y', start: 'x' }))
    expect(takeNumber(repo.path, 'queued')).toBe(8)
    expect(takeNumber(repo.path, 'work')).toBe(5)
  })
})

describe(backUpDatabase.name, () => {
  const copiedEventCount = () => {
    const db = new DatabaseSync(path.join(repo.path, '.work/work.backup.db'), { readOnly: true })
    try {
      return db.prepare('SELECT count(*) AS count FROM events').get()?.count
    } finally {
      db.close()
    }
  }

  it('copies the database over the last copy, a leftover unfinished one in the way', () => {
    writeEvents(repo.path, WRITTEN_AT, note('a'))
    backUpDatabase(repo.path)
    writeEvents(repo.path, WRITTEN_AT, note('b'))
    writeFileIn(repo.path, '.work/work.backup.db.tmp', 'half')
    backUpDatabase(repo.path)
    expect(copiedEventCount()).toBe(2)
    expect(fs.existsSync(path.join(repo.path, '.work/work.backup.db.tmp'))).toBe(false)
  })

  it('makes no database and no copy where there is none', () => {
    backUpDatabase(repo.path)
    expect(fs.readdirSync(repo.path)).toEqual([])
  })
})
