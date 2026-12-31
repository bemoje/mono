import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { originNamed } from '../../src/works/workOrigins'
import { originOf } from '../../src/works/workOrigins'
import { storedEvent } from '../helpers/fixtures'
import { worksLedToBy } from '../../src/works/workOrigins'
import { WRITTEN_AT } from '../helpers/fixtures'

const opened = (id: string, work: string, from?: string) => {
  const title = work.slice(work.indexOf('-', 2) + 1)
  return storedEvent(id, WRITTEN_AT, { type: 'work-opened', work, title, ...(from ? { from } : {}) })
}

const events = [
  opened('e-1', 'w-1-site-front'),
  opened('e-2', 'w-2-site-search'),
  storedEvent('e-3', WRITTEN_AT, { type: 'task-opened', task: 't-3-fix', title: 'fix' }),
  storedEvent('e-4', WRITTEN_AT, {
    type: 'awaiting-owner',
    work: 'w-1-site-front',
    q: 7,
    question: 'Build it?',
    options: ['Yes'],
    pick: 'Yes',
  }),
  storedEvent('e-5', WRITTEN_AT, { type: 'queued', queued: 'b-4-docs', title: 'docs', start: '/work docs' }),
]

describe(originNamed.name, () => {
  it('should name a work or a task by any of its names, a question by its number and an event by its id', () => {
    for (const word of ['w-1', 'w-1-site-front', 'front', ' w-1 ']) {
      expect(originNamed(events, word), word).toBe('w-1-site-front')
    }
    expect(originNamed(events, 't-3')).toBe('t-3-fix')
    expect(originNamed(events, 'Q7')).toBe('e-4')
    expect(originNamed(events, 'e-2')).toBe('e-2')
  })

  it('should refuse a name that fits nothing or several things, and a queued item with the command that ties it', () => {
    const named = (word: string) => {
      return () => {
        return originNamed(events, word)
      }
    }

    expect(named('nothing')).toThrow('--from "nothing" names no work, task, question or event')
    expect(named('')).toThrow('names no work')
    expect(named('Q9')).toThrow('no question has that number')
    expect(named('site')).toThrow('names 2: w-1-site-front, w-2-site-search')
    expect(named('b-4')).toThrow('yarn work start b-4-docs --as <work>')
  })

  it('should give what a work came from, by a work, an event and a queued item, and what it led to', () => {
    const all = [
      ...events,
      opened('e-6', 'w-5-of-work', 'w-1-site-front'),
      opened('e-7', 'w-6-of-question', 'e-4'),
      opened('e-8', 'w-7-of-item'),
      storedEvent('e-9', WRITTEN_AT, { type: 'started', queued: 'b-4-docs', work: 'w-7-of-item' }),
    ]

    const cameFrom = ['w-5-of-work', 'w-6-of-question', 'w-7-of-item', 'w-1-site-front'].map((handle) => {
      return originOf(all, handle)
    })

    expect(cameFrom).toEqual(['w-1-site-front', 'e-4', 'b-4-docs', undefined])
    const ledTo = worksLedToBy(all, 'w-1-site-front').map(({ handle }) => {
      return handle
    })
    expect(ledTo).toEqual(['w-5-of-work', 'w-6-of-question'])
  })
})
