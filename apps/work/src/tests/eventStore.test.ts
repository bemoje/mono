import type { NewWorkEvent } from '../events/workEvents'
import { WORK_DB } from '../events/workDb'
import { appendEvents } from '../events/eventStore'
import { describe } from 'vitest'
import { dropClosedLongAgo } from '../events/eventStore'
import { expect } from 'vitest'
import fs from 'node:fs'
import { hasWorkDb } from '../events/workDb'
import { inWriteTransaction } from '../events/workDb'
import { it } from 'vitest'
import path from 'node:path'
import { questionNumber } from '../events/workEvents'
import { readEvents } from '../events/eventStore'
import { takeNumbers } from '../events/workDb'
import { useTempDir } from './helpers/useTempDir'
import { withWorkDb } from '../events/workDb'

const note = (text: string): NewWorkEvent => {
  return { type: 'note', by: 'lead', text }
}
const question = (text: string): NewWorkEvent => {
  return { type: 'awaiting-owner', by: 'lead', question: text, options: ['Yes, now', 'Later'] }
}
const proposal = (text: string): NewWorkEvent => {
  return { type: 'law-proposal', by: 'lead', change: 'new', text, reason: 'it came up three times' }
}

describe('the event store', () => {
  const main = useTempDir()
  const numbers = (events: readonly ReturnType<typeof readEvents>[number][]) => {
    return events.map(questionNumber)
  }

  describe(appendEvents.name, () => {
    it('should write each event with its time and an id of its own, in order, and read them back', () => {
      const written = appendEvents(main.path, [note('a'), note('b')], { now: 1_795_109_614_310 })
      expect(written).toHaveLength(2)
      for (const event of written) {
        expect(event.id).toMatch(/^1795109614310-[0-9a-f]{8}$/)
        expect(event.at).toBe('2026-11-19T17:33:34.310Z')
      }
      expect(written[0]!.id < written[1]!.id).toBe(true)
      expect(readEvents(main.path)).toEqual(written)
      expect(appendEvents(main.path, [note('c')])).toHaveLength(1)
      expect(readEvents(main.path)).toHaveLength(3)
    })

    it('should give a question the next number, never one used before', () => {
      expect(numbers(appendEvents(main.path, [question('a'), note('x'), proposal('b')]))).toEqual([
        1,
        undefined,
        2,
      ])
      expect(numbers(appendEvents(main.path, [question('c')]))).toEqual([3])
      // The events of the questions are dropped: the counter still knows which numbers were given
      withWorkDb(main.path, (db) => {
        db.exec('DELETE FROM events')
      })
      expect(numbers(appendEvents(main.path, [question('d')]))).toEqual([4])
    })

    it('should number above every number the events hold, when the counter is behind them', () => {
      appendEvents(main.path, [{ ...question('asked by hand'), q: 20 } as NewWorkEvent])
      expect(numbers(appendEvents(main.path, [question('e'), question('f')]))).toEqual([21, 22])
    })

    it('should write none of the events when one is of the wrong shape', () => {
      expect(() => {
        return appendEvents(main.path, [note('a'), { type: 'note', by: 'lead' } as unknown as NewWorkEvent])
      }).toThrow(/note: text is missing/)
      expect(readEvents(main.path)).toEqual([])
    })

    it('should take the owner as a writer, and no other name', () => {
      expect(appendEvents(main.path, [{ type: 'note', by: 'owner', text: 'from the site' }])[0]?.by).toBe('owner')
      expect(() => {
        return appendEvents(main.path, [{ type: 'note', by: 'someone', text: 'x' } as unknown as NewWorkEvent])
      }).toThrow(/by is "someone"/)
    })
  })

  describe(readEvents.name, () => {
    it('should hold no event in a checkout with no database, and make none by reading', () => {
      expect(readEvents(main.path)).toEqual([])
      expect(hasWorkDb(main.path)).toBe(false)
    })
  })

  describe(dropClosedLongAgo.name, () => {
    const longAgo = Date.parse('2026-11-20T12:00:00.000Z')
    const now = Date.parse('2026-12-12T12:00:00.000Z')

    it('should remove the events of a piece closed over a week ago, and keep the rest', () => {
      appendEvents(
        main.path,
        [
          { type: 'work-opened', by: 'lead', work: 'w-1-old', title: 'Old' },
          { type: 'work-closed', by: 'lead', work: 'w-1-old', outcome: 'done' },
        ],
        { now: longAgo }
      )
      appendEvents(main.path, [note('kept')], { now })
      expect(dropClosedLongAgo(main.path, now)).toBe(2)
      expect(dropClosedLongAgo(main.path, now)).toBe(0)
      expect(
        readEvents(main.path).map((event) => {
          return event.type
        })
      ).toEqual(['note'])
    })

    it('should remove nothing of a checkout with no database', () => {
      expect(dropClosedLongAgo(main.path, now)).toBe(0)
      expect(hasWorkDb(main.path)).toBe(false)
    })
  })

  describe('the database', () => {
    it('should undo a transaction whose work throws', () => {
      appendEvents(main.path, [note('before')])
      expect(() => {
        withWorkDb(main.path, (db) => {
          inWriteTransaction(db, () => {
            db.exec('DELETE FROM events')
            throw new Error('halfway')
          })
        })
      }).toThrow('halfway')
      expect(readEvents(main.path)).toHaveLength(1)
    })

    it('should count a counter up from one, or from what is asked when that is higher', () => {
      const taken = withWorkDb(main.path, (db) => {
        return inWriteTransaction(db, () => {
          return [
            takeNumbers(db, 'thing', { count: 1, atLeast: 1 }),
            takeNumbers(db, 'thing', { count: 3, atLeast: 1 }),
            takeNumbers(db, 'thing', { count: 1, atLeast: 1 }),
            takeNumbers(db, 'thing', { count: 1, atLeast: 40 }),
            takeNumbers(db, 'other', { count: 1, atLeast: 1 }),
          ]
        })
      })
      expect(taken).toEqual([1, 2, 5, 40, 1])
    })

    it('should let a second writer in while the first has the database open', () => {
      withWorkDb(main.path, () => {
        expect(appendEvents(main.path, [note('from another connection')])).toHaveLength(1)
      })
    })

    it('should leave one file that can be removed when it is closed', () => {
      appendEvents(main.path, [note('a')])
      fs.rmSync(path.join(main.path, WORK_DB))
      expect(hasWorkDb(main.path)).toBe(false)
    })
  })
})
