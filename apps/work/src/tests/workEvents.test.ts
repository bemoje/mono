import { LAW_BOOK } from './helpers/lawBook'
import type { NewWorkEvent } from '../events/workEvents'
import type { WorkEvent } from '../events/workEvents'
import { afterEach } from 'vitest'
import { answersIn } from '../events/workEvents'
import { appendEvents } from '../events/eventStore'
import { asksBack } from '../events/workEvents'
/**
 * The events of the work: one event of every type checked, what is still open, the owner's answers read, what is
 * long over, and a question as it reads after it was said anew.
 */
import assert from 'node:assert/strict'
import { beforeEach } from 'vitest'
import { checkedEvent } from '../events/workEvents'
import { describe } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { openMatters } from '../events/workEvents'
import os from 'node:os'
import path from 'node:path'
import { questionAsNow } from '../events/workEvents'
import { questionOf } from '../events/workEvents'
import { readEvents } from '../events/eventStore'
import { withoutLongClosed } from '../events/workEvents'

const note = (text: string): NewWorkEvent => {
  return { type: 'note', by: 'lead', text }
}
const question = (text: string): NewWorkEvent => {
  return {
    type: 'awaiting-owner',
    by: 'lead',
    question: text,
    options: ['Yes, now', 'Later'],
  }
}
const proposal = (text: string): NewWorkEvent => {
  return {
    type: 'law-proposal',
    by: 'lead',
    change: 'new',
    text,
    reason: 'it came up three times',
  }
}
const deferred = (what: string): NewWorkEvent => {
  return { type: 'deferred', by: 'lead', what, until: 'the next chunk' }
}

/** One whole example of every type. */
const EVERY_TYPE: NewWorkEvent[] = [
  { type: 'session-started', by: 'hook', session: 's1', how: 'resumed' },
  { type: 'work-opened', by: 'lead', work: 'w-31-laws', title: 'laws', plan: 'docs/plan.md', tasks: [1, 2] },
  {
    type: 'agent-dispatched',
    by: 'hook',
    work: 'w-31-laws',
    what: 'build chunk B',
    role: 'builder',
    kind: 'general-purpose',
    model: 'opus',
  },
  {
    type: 'agent-joined',
    by: 'hook',
    work: 'w-31-laws',
    agent: 'a54',
    role: 'builder',
    what: 'build chunk B',
  },
  { type: 'agent-reported', by: 'hook', agent: 'a54', did: 'built it', needs: 'a review' },
  {
    type: 'work-closed',
    by: 'lead',
    work: 'w-31-laws',
    outcome: 'done',
  },
  { ...question('Which one?'), q: 7, pick: 'Yes, now' } as NewWorkEvent,
  deferred('the page'),
  { type: 'law-proposal', by: 'lead', q: 8, change: 'change', law: 3, text: 'new text', reason: 'why' },
  { type: 'law-doubted', by: 'agent', law: 1, missing: 'the test run' },
  { type: 'law-broken', by: 'lead', law: 4, what: 'pushed with force', done: 'told the owner' },
  { type: 'blocked', by: 'agent', on: 'the gate of w-28' },
  { type: 'found', by: 'agent', where: 'docs/how-to/x.md', what: 'stale' },
  { type: 'settled', by: 'lead', event: '1795109614310-0000abcd', how: 'answered', answer: 'yes' },
  { type: 'decision', by: 'lead', what: 'one file', who: 'owner', why: 'one place' },
  { type: 'order-set', by: 'lead', list: ['w-31-laws', 'w-28-rule-end-over'] },
  note('a fact'),
]

let main: string
beforeEach(() => {
  main = fs.mkdtempSync(path.join(os.tmpdir(), 'wev-'))
})
afterEach(() => {
  fs.rmSync(main, { recursive: true, force: true })
})

/** A question's number, or none (only a question has one). */
const qOf = (event: WorkEvent | undefined) => {
  return event && 'q' in event ? event.q : undefined
}

describe('checkedEvent', () => {
  it('checkedEvent takes one event of every type', () => {
    assert.equal(
      new Set(
        EVERY_TYPE.map((one) => {
          return one.type
        })
      ).size,
      17
    )
    for (const one of EVERY_TYPE) {
      assert.deepEqual(checkedEvent(one), one, one.type)
    }
  })

  it('checkedEvent names what is wrong', () => {
    assert.throws(() => {
      return checkedEvent({ type: 'nonsense', by: 'lead' })
    }, /nonsense/)
    assert.throws(() => {
      return checkedEvent({ type: 'decision', by: 'lead', what: 'x', who: 'owner' })
    }, /decision.*why/)
    assert.throws(() => {
      return checkedEvent({ type: 'note', by: 'lead', text: 'x', extra: 1 })
    }, /note.*extra/)
    assert.throws(() => {
      return checkedEvent({ type: 'settled', by: 'lead', event: 'e', how: 'maybe' })
    }, /settled.*how/)
    assert.throws(() => {
      return checkedEvent({ type: 'note', by: 'someone', text: 'x' })
    }, /by/)
    assert.throws(() => {
      return checkedEvent({ type: 'awaiting-owner', by: 'lead', question: 'x', options: [1] })
    }, /options/)
    assert.throws(() => {
      return checkedEvent('note')
    }, /object/)
  })
})

describe('what the events say', () => {
  it('openMatters leaves out what a settled event names', () => {
    const [asked, put] = appendEvents(main, [question('a'), deferred('b'), note('c')])
    appendEvents(main, [{ type: 'settled', by: 'hook', event: asked!.id, how: 'answered', answer: 'yes' }])
    const events = readEvents(main)
    assert.deepEqual(
      openMatters(events, LAW_BOOK.laws).map((one) => {
        return one.id
      }),
      [put!.id]
    )
    assert.equal(questionOf(events, 1)?.settled?.type, 'settled')
    assert.equal(questionOf(events, 1)?.event.id, asked!.id)
    assert.equal(questionOf(events, 99), undefined)
  })

  it('openMatters leaves out a doubt or a breach of a repealed law, and keeps one of a standing law', () => {
    const repealed = { ...LAW_BOOK.laws[1]!, repealed: { on: '2026-11-28', why: 'an example' } }
    const laws = LAW_BOOK.laws.map((law) => {
      return law.number === repealed.number ? repealed : law
    })
    const [, standing] = appendEvents(main, [
      { type: 'law-broken', by: 'lead', law: repealed.number, what: 'a version published by hand', done: 'told' },
      { type: 'law-broken', by: 'lead', law: 3, what: 'a token printed', done: 'told the owner' },
      { type: 'law-doubted', by: 'lead', law: repealed.number, missing: 'the check' },
    ])
    assert.deepEqual(
      openMatters(readEvents(main), laws).map((one) => {
        return one.id
      }),
      [standing!.id]
    )
    // A proposal that names a repealed law still asks the owner something
    const [proposed] = appendEvents(main, [
      { type: 'law-proposal', by: 'lead', change: 'new', law: repealed.number, text: 'again', reason: 'needed' },
    ])
    assert.ok(
      openMatters(readEvents(main), laws).some((one) => {
        return one.id === proposed!.id
      })
    )
  })

  it('answersIn reads a line that begins with a question number, with a colon or a space', () => {
    assert.deepEqual(answersIn('Q12: yes, the second\nfine\n q13 both\nsee Q14: no\nQ15'), [
      { q: 12, answer: 'yes, the second' },
      { q: 13, answer: 'both' },
    ])
  })

  it('withoutLongClosed drops the events of a piece closed over a week ago, and no others', () => {
    const now = Date.parse('2026-11-20T12:00:00.000Z')
    const day = 24 * 60 * 60 * 1000
    const at = (ms: number) => {
      return new Date(ms).toISOString()
    }
    const event = (n: number, ms: number, rest: Record<string, unknown>) => {
      return { id: `${ms}-0000000${n}`, at: at(ms), by: 'lead', ...rest } as unknown as WorkEvent
    }
    const events: WorkEvent[] = [
      event(1, now - 20 * day, { type: 'work-opened', work: 'w-1-a', title: 'a' }),
      event(2, now - 8 * day, { type: 'work-closed', work: 'w-1-a', outcome: 'done' }),
      event(3, now - 2 * day, { type: 'work-closed', work: 'w-2-b', outcome: 'given-up' }),
      event(4, now - day, { type: 'note', text: 'no piece' }),
    ]
    assert.deepEqual(
      withoutLongClosed(events, now).map((one) => {
        return one.id
      }),
      [events[2]!.id, events[3]!.id]
    )
  })

  it('withoutLongClosed drops, of what names no piece, old session and agent records and what was settled long ago', () => {
    const now = Date.parse('2026-11-20T12:00:00.000Z')
    const day = 24 * 60 * 60 * 1000
    const event = (n: number, ms: number, rest: Record<string, unknown>) => {
      return { id: `e${n}`, at: new Date(ms).toISOString(), by: 'hook', ...rest } as unknown as WorkEvent
    }
    const events: WorkEvent[] = [
      event(1, now - 9 * day, { type: 'session-started', how: 'startup' }),
      event(2, now - 9 * day, { type: 'agent-dispatched', what: 'a search' }),
      event(3, now - 2 * day, { type: 'session-started', how: 'compact' }),
      // Asked and answered long ago: both go
      event(4, now - 12 * day, { type: 'awaiting-owner', q: 7, question: 'a', options: [] }),
      event(5, now - 9 * day, { type: 'settled', event: 'e4', how: 'answered', answer: 'yes' }),
      // Asked long ago, answered yesterday: both stay
      event(6, now - 12 * day, { type: 'awaiting-owner', q: 8, question: 'b', options: [] }),
      event(7, now - day, { type: 'settled', event: 'e6', how: 'answered', answer: 'no' }),
      // Old and still open: stays
      event(8, now - 30 * day, { type: 'found', where: 'x.ts', what: 'a bug' }),
      // An old settling of a thing that names an open piece: both stay, the piece's closing takes them
      event(9, now - 12 * day, { type: 'blocked', work: 'w-3-c', on: 'a run' }),
      event(10, now - 9 * day, { type: 'settled', event: 'e9', how: 'done' }),
      event(11, now - 40 * day, { type: 'note', text: 'a fact no file holds' }),
    ]
    assert.deepEqual(
      withoutLongClosed(events, now).map((one) => {
        return one.id
      }),
      ['e3', 'e6', 'e7', 'e8', 'e9', 'e10', 'e11']
    )
  })
})

describe('a question said anew', () => {
  const at = '2026-11-20T09:00:00.000Z'
  const asked = {
    id: 'e1',
    at,
    type: 'awaiting-owner',
    by: 'lead',
    q: 15,
    question: 'The copy is to be run once. Done?',
    options: ['Done', 'Not needed'],
  } as const satisfies WorkEvent

  it('questionAsNow lays what each question-reworded says over the question, the newest last', () => {
    const events: WorkEvent[] = [
      asked,
      {
        id: 'e2',
        at,
        type: 'question-reworded',
        by: 'lead',
        of: 'Q15',
        question: 'Run the copy (once)',
        kind: 'action',
      },
      {
        id: 'e3',
        at,
        type: 'question-reworded',
        by: 'lead',
        of: 'q15',
        holdsUp: 'the old files do not show',
        says: ['done', 'no'],
      },
      { id: 'e4', at, type: 'question-reworded', by: 'lead', of: 'Q16', question: 'Another question' },
    ]
    assert.deepEqual(questionAsNow(events, asked), {
      ...asked,
      question: 'Run the copy (once)',
      kind: 'action',
      holdsUp: 'the old files do not show',
      says: ['done', 'no'],
    })
    assert.deepEqual(questionAsNow([asked], asked), asked)
    // New options without their words: the old words go, as they belong to the old options
    const withSays = { ...asked, says: ['done', 'no'] }
    const newOptions: WorkEvent = {
      id: 'e5',
      at,
      type: 'question-reworded',
      by: 'lead',
      of: 'Q15',
      options: ['You ran it', 'Not needed', 'Later'],
    }
    assert.equal(questionAsNow([withSays, newOptions], withSays).says, undefined)
    assert.deepEqual(questionAsNow([withSays, { ...newOptions, says: ['ran', 'no', 'later'] }], withSays).says, [
      'ran',
      'no',
      'later',
    ])
  })

  it('checkedEvent takes the new fields of a question and refuses a kind that is none', () => {
    const event = checkedEvent({
      type: 'awaiting-owner',
      by: 'lead',
      question: 'Run the copy (once)',
      options: ['You ran it.', 'Not needed.'],
      says: ['done', 'not needed'],
      kind: 'action',
      why: 'Since pull request 26 a logo is a file we keep.',
      how: 'task db:copy',
      holdsUp: 'the old files do not show',
    })
    assert.equal(event.type, 'awaiting-owner')
    assert.throws(() => {
      return checkedEvent({ type: 'awaiting-owner', by: 'lead', question: 'x', options: ['a'], kind: 'chore' })
    }, /kind/)
    assert.throws(() => {
      return checkedEvent({ type: 'question-reworded', by: 'lead', question: 'x' })
    }, /of/)
  })

  it('asksBack knows an answer that is itself a question', () => {
    assert.deepEqual(['how do they check it?', 'which one? ', 'yes', 'fix', 'is it? no: fix it'].map(asksBack), [
      true,
      true,
      false,
      false,
      false,
    ])
  })
})
